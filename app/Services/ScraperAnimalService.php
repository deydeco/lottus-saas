<?php

namespace App\Services;

use GuzzleHttp\Client;
use Symfony\Component\DomCrawler\Crawler;

class ScraperAnimalService
{
    protected $client;

    public function __construct()
    {
        $this->client = new Client([
            'headers' => [
                'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36',
                'Accept' => 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            ]
        ]);
    }

    public function scrapeAnimals($lottery, $search = null, $date = null)
    {
        // Construcción de la URL de destino
        if ($search === 'ayer' || $date === 'ayer') {
            $url = 'https://www.tuazar.com/loteria/animalitos/resultados/ayer/';
        } else if ($search && preg_match('/\d{2}\/\d{2}\/\d{4}/', $search)) {
            $url = 'https://www.tuazar.com/loteria/animalitos/resultados/anteriores/' . $search;
        } else if ($date && preg_match('/\d{2}\/\d{2}\/\d{4}/', $date)) {
            $url = 'https://www.tuazar.com/loteria/animalitos/resultados/anteriores/' . $date;
        } else {
            $url = 'https://www.tuazar.com/loteria/animalitos/resultados/';
        }

        $response = $this->client->get($url);
        $html = (string) $response->getBody();

        $crawler = new Crawler($html);
        $resultados = [];

        // Extraer la fecha global del sorteo
        $fechaSorteo = $date ?: null;
        if ($crawler->filter('h1.maintitle small b')->count() > 0) {
            $fechaRaw = trim($crawler->filter('h1.maintitle small b')->text());
            if (preg_match('/(\d{2}\/\d{2}\/\d{4})/', $fechaRaw, $matches)) {
                $fechaSorteo = $matches[1];
            }
        }

        $fechaEn = null;
        if ($fechaSorteo) {
            $fechaObj = \DateTime::createFromFormat('d/m/Y', $fechaSorteo);
            $fechaEn = $fechaObj ? $fechaObj->format('Y-m-d') : $fechaSorteo;
        }

        // Limpiar y estandarizar el parámetro del slug recibido
        $lotterySlug = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $lottery));

        // Recorrer las tarjetas de resultados (.lc-card)
        $crawler->filter('.lc-card')->each(function (Crawler $card) use (&$resultados, $lottery, $lotterySlug, $fechaEn) {

            // Extraer el nombre de la lotería de la tarjeta
            $tituloLoteria = '';
            if ($card->filter('.lc-title')->count() > 0) {
                $tituloLoteria = $card->filter('.lc-title')->text();
            } elseif ($card->filter('.lc-head img')->count() > 0) {
                $tituloLoteria = $card->filter('.lc-head img')->attr('alt');
            }

            $tituloClean = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $tituloLoteria));

            // Filtrar únicamente los bloques de la lotería deseada
            if (empty($lotterySlug) || strpos($tituloClean, $lotterySlug) !== false) {

                $card->filter('.lc-tile')->each(function (Crawler $tile) use (&$resultados, $lottery, $fechaEn) {

                    $hora = $tile->filter('.lc-tile-time')->count() > 0
                        ? trim($tile->filter('.lc-tile-time')->text())
                        : null;

                    $numero = $tile->filter('.lc-tile-num')->count() > 0
                        ? trim($tile->filter('.lc-tile-num')->text())
                        : null;

                    $animal = $tile->filter('.lc-tile-animal')->count() > 0
                        ? trim($tile->filter('.lc-tile-animal')->text())
                        : null;

                    if ($numero !== null && $animal !== null && $numero !== '') {
                        $resultados[] = [
                            'operadora' => $lottery,
                            'hora'      => $hora,
                            'numero'    => $numero,
                            'animal'    => $animal,
                            'fecha'     => $fechaEn,
                        ];
                    }
                });
            }
        });

        return $resultados;
    }
}
