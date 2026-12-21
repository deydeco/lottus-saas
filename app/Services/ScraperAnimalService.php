<?php

namespace App\Services;

use GuzzleHttp\Client;
use Symfony\Component\DomCrawler\Crawler;

class ScraperAnimalService
{
    protected $client;

    // Lista blanca limpia y optimizada con slugs pre-calculados para velocidad
    protected $allowedLotteries = [
        'lotto activo' => 'lottoactivo',
        'la granjita' => 'lagranjita',
        'guacharo activo' => 'guacharoactivo',
        'selva plus' => 'selvaplus',
        'loto chaima' => 'lotochaima'
    ];

    public function __construct()
    {
        $this->client = new Client([
            'timeout' => 10.0, // Evita que se quede bloqueado si la web tarda
            'headers' => [
                'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36',
                'Accept' => 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            ]
        ]);
    }

    public function scrapeAnimals($lottery = null, $search = null, $date = null, $yesterday = null)
    {
        if ($search === 'ayer' || $yesterday === 'ayer') {
            $url = 'https://loteriadehoy.com/animalitos/resultados/ayer/';
        } else if ($search && preg_match('/\d{2}\/\d{2}\/\d{4}/', $search)) {
            $url = 'https://loteriadehoy.com/animalitos/resultados/' . $search;
        } else if ($date && preg_match('/\d{2}\/\d{2}\/\d{4}/', $date)) {
            $url = 'https://loteriadehoy.com/animalitos/resultados/' . $date;
        } else {
            $url = 'https://loteriadehoy.com/animalitos/resultados/';
        }

        try {
            $response = $this->client->get($url);
            $html = (string) $response->getBody();
        } catch (\Exception $e) {
            return []; // Retorna vacío si falla la conexión para no romper el proceso
        }

        $crawler = new Crawler($html);
        $resultados = [];

        $lotterySlug = $lottery ? strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $lottery)) : null;

        // Recorremos los títulos de forma eficiente
        $crawler->filter('.title-center')->each(function (Crawler $titleNode) use (&$resultados, $lotterySlug, $date) {

            $h3Node = $titleNode->filter('h3');
            if ($h3Node->count() === 0) {
                return;
            }

            $tituloLoteria = trim($h3Node->text());
            $tituloClean = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $tituloLoteria));

            // Validación rápida de Lista Blanca
            $isAllowed = false;
            foreach ($this->allowedLotteries as $allowedSlug) {
                if (strpos($tituloClean, $allowedSlug) !== false) {
                    $isAllowed = true;
                    break;
                }
            }

            if (!$isAllowed) {
                return;
            }

            if (!empty($lotterySlug) && strpos($tituloClean, $lotterySlug) === false) {
                return;
            }

            // Extraer fecha optimizada
            $fechaSorteo = $date ?: null;
            $pNode = $titleNode->filter('p strong');
            if ($pNode->count() > 0) {
                $fechaRaw = trim($pNode->text());
                if (preg_match('/(\d{2}\s+de\s+[a-zA-Z]+\s+de\s+\d{4})/', $fechaRaw, $matches)) {
                    $fechaSorteo = $this->parseSpanishDate($matches[1]);
                } elseif (preg_match('/(\d{2}\/\d{2}\/\d{4})/', $fechaRaw, $matches)) {
                    $fechaSorteo = $matches[1];
                }
            }

            $fechaEn = null;
            if ($fechaSorteo) {
                $fechaObj = \DateTime::createFromFormat('d/m/Y', $fechaSorteo);
                $fechaEn = $fechaObj ? $fechaObj->format('Y-m-d') : $fechaSorteo;
            }

            // Encontrar contenedor de resultados
            $nextContainer = $titleNode->nextAll()->filter('.js-con')->first();
            if ($nextContainer->count() === 0) {
                $nodeElement = $titleNode->getNode(0);
                if ($nodeElement && $nodeElement->parentNode) {
                    $parentCrawler = new Crawler($nodeElement->parentNode);
                    $nextContainer = $parentCrawler->filter('.js-con')->first();
                }
            }

            if ($nextContainer->count() > 0) {
                // Iteración rápida sobre las tarjetas de resultados
                $nextContainer->filterXPath('//div[parent::div[contains(@class, "js-con")]]')->each(function (Crawler $tile) use (&$resultados, $tituloLoteria, $fechaEn) {

                    $legend = $tile->filter('.circle-legend');
                    if ($legend->count() === 0) {
                        return;
                    }

                    $horaNode = $legend->filter('h5');
                    $h4Node = $legend->filter('h4');

                    if ($horaNode->count() === 0 || $h4Node->count() === 0) {
                        return;
                    }

                    $hora = trim($horaNode->text());
                    $textoH4 = trim($h4Node->text());

                    if (preg_match('/^(\d+)\s+(.+)$/', $textoH4, $match)) {
                        $numero = trim($match[1]);
                        $animal = trim($match[2]);

                        if ($numero !== '') {
                            $resultados[] = [
                                'operadora' => $tituloLoteria,
                                'hora'      => $hora,
                                'numero'    => $numero,
                                'animal'    => $animal,
                                'fecha'     => $fechaEn,
                            ];
                        }
                    }
                });
            }
        });

        return $resultados;
    }

    private function parseSpanishDate($spanishDateText)
    {
        static $meses = [
            'enero' => '01', 'febrero' => '02', 'marzo' => '03', 'abril' => '04',
            'mayo' => '05', 'junio' => '06', 'julio' => '07', 'agosto' => '08',
            'septiembre' => '09', 'octubre' => '10', 'noviembre' => '11', 'diciembre' => '12'
        ];

        $cleanText = strtolower(str_replace(' de ', ' ', $spanishDateText));
        $parts = explode(' ', preg_replace('/\s+/', ' ', trim($cleanText)));

        if (count($parts) >= 3 && isset($meses[$parts[1]])) {
            $dia = str_pad($parts[0], 2, '0', STR_PAD_LEFT);
            return "$dia/{$meses[$parts[1]]}/{$parts[2]}";
        }

        return date('d/m/Y');
    }
}
