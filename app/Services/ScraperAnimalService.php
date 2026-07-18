<?php

namespace App\Services;

use GuzzleHttp\Client;
use Symfony\Component\DomCrawler\Crawler;

class ScraperAnimalService
{
    protected $client;

    public function __construct()
    {
        // Simulamos un navegador real para evitar bloqueos
        $this->client = new Client([
            'headers' => [
                'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/91.0.4472.124 Safari/537.36'
            ]
        ]);
    }

    public function scrapeAnimals($lottery, $search, $date)
    {
        if($search == 'ayer' || $date == 'ayer') {
            $url = 'https://www.tuazar.com/loteria/animalitos/resultados/ayer/';
        } else if ($search && preg_match('/\d{2}\/\d{2}\/\d{4}/', $search) || $date && preg_match('/\d{2}\/\d{2}\/\d{4}/', $date)) {
            $url = 'https://www.tuazar.com/loteria/animalitos/resultados/anteriores/'. $search;
        }else {
            $url = 'https://www.tuazar.com/loteria/animalitos/resultados/';
        }

        $client = new Client();
        $response = $client->get($url);
        $html = $response->getBody()->getContents();

        $crawler = new Crawler($html);
        $resultados = [];

        // Extraer la fecha que aparece en la sección del <h1> principal
        $fechaSorteo = $date ? $date : null;
        $crawler->filter('h1.maintitle')->each(function (Crawler $node) use (&$fechaSorteo) {
            // Buscar el <b> que contiene la fecha dentro del <small>
            if ($node->filter('small b')->count() > 0) {
                $fechaRaw = trim($node->filter('small b')->text());
                if (preg_match('/(\d{2}\/\d{2}\/\d{4})/', $fechaRaw, $matches)) {
                    $fechaSorteo = $matches[1];
                } else {
                    $fechaSorteo = $fechaRaw;
                }
            }
        });
        // Convertimos la fecha de español (d/m/Y) a inglés (Y-m-d)
        $fechaEn = null;
        if ($fechaSorteo) {
            $fechaObj = \DateTime::createFromFormat('d/m/Y', $fechaSorteo);
            if ($fechaObj) {
                $fechaEn = $fechaObj->format('Y-m-d');
            } else {
                // Si no coincide el formato, usar el valor original
                $fechaEn = $fechaSorteo;
            }
        }

        // 1. Filtramos específicamente el contenedor que sigue al h2 de lagranjita
        // Usamos el ancestro común más cercano que contiene los resultados
        $crawler->filter('.resultados')->each(function (Crawler $parent) use (&$resultados, $lottery, $fechaEn) {

            // Verificamos si este bloque pertenece a La Granjita
            if ($parent->filter('h2.' . $lottery)->count() > 0) {

                // 2. Recorremos cada celda de resultado (col-sm-3 o col-xs-6)
                $parent->filter('.col-xs-6')->each(function (Crawler $node) use (&$resultados, $lottery, $fechaEn) {

                    // 3. Extraemos la hora
                    $hora = $node->filter('.horario span')->count() > 0
                            ? trim($node->filter('.horario span')->text())
                            : null;

                    // 4. Extraemos el texto del animalito (ej: "20 - COCHINO")
                    $textoCompleto = $node->filter('span')->count() > 0
                                     ? trim($node->filter('span')->text())
                                     : '- - -';

                    // 5. Limpiamos el texto (a veces vienen espacios extra o saltos de línea)
                    $textoLimpio = preg_replace('/\s+/', ' ', $textoCompleto);

                    // 6. Validamos si el sorteo ya ocurrió
                    // Si el texto es "-" o contiene "en espera", lo marcamos como pendiente
                    if ($textoLimpio !== '- - -' && $textoLimpio !== '-') {
                        $partes = explode(' - ', $textoLimpio);

                        $resultados[] = [
                            'operadora' => $lottery,
                            'hora'      => $hora,
                            'numero'    => trim($partes[0] ?? ''),
                            'animal'    => trim($partes[1] ?? ''),
                            'fecha'     => $fechaEn,
                        ];
                    }
                });
            }
        });

        return $resultados;
    }
}
