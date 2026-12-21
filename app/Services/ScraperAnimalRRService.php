<?php

namespace App\Services;

use GuzzleHttp\Client;
use Symfony\Component\DomCrawler\Crawler;

class ScraperAnimalRRService
{
    protected $client;

    public function __construct()
    {
        $this->client = new Client([
            'timeout' => 10.0,
            'headers' => [
                'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36',
                'Accept' => 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            ]
        ]);
    }

    public function scrapeAnimals($lottery = null, $search = null, $date = null)
    {
        // Corrección del cálculo de la fecha de ayer en PHP
        if ($search === 'ayer' || $date === 'ayer') {
            $yesterday = date('Y-m-d', strtotime('-1 day'));
            $url = 'https://triples.bet/products-results/ruleta-royal-resultados?draw_id=78&date=' . $yesterday;
        } else if ($search && preg_match('/\d{2}\/\d{2}\/\d{4}/', $search)) {
            // Convertir formato d/m/Y a Y-m-d para la API/URL si es necesario
            $dateObj = \DateTime::createFromFormat('d/m/Y', $search);
            $formattedSearch = $dateObj ? $dateObj->format('Y-m-d') : $search;
            $url = 'https://triples.bet/products-results/ruleta-royal-resultados?draw_id=78&date=' . $formattedSearch;
        } else if ($date && preg_match('/\d{2}\/\d{2}\/\d{4}/', $date)) {
            $dateObj = \DateTime::createFromFormat('d/m/Y', $date);
            $formattedDate = $dateObj ? $dateObj->format('Y-m-d') : $date;
            $url = 'https://triples.bet/products-results/ruleta-royal-resultados?draw_id=78&date=' . $formattedDate;
        } else {
            $url = 'https://triples.bet/products-results/ruleta-royal-resultados?draw_id=78';
        }

        try {
            $response = $this->client->get($url);
            $html = (string) $response->getBody();
        } catch (\Exception $e) {
            return [];
        }

        $crawler = new Crawler($html);
        $resultados = [];

        // Extraer la operadora / título de la página (ej. "Ruleta Royal")
        $tituloOperadora = 'Ruleta Royal';
        if ($crawler->filter('.panel-results-header h4')->count() > 0) {
            $fullTitle = trim($crawler->filter('.panel-results-header h4')->text());
            // Limpiamos la palabra "Resultados" si viene incluida
            $tituloOperadora = trim(str_ireplace('Resultados', '', $fullTitle));
        }

        // Extraer fecha actual de la consulta
        $fechaEn = date('Y-m-d');
        if (preg_match('/date=(\d{4}-\d{2}-\d{2})/', $url, $matchDate)) {
            $fechaEn = $matchDate[1];
        }

        // Recorremos cada tarjeta de resultado (.results-content-item)
        $crawler->filter('.results-content-item')->each(function (Crawler $item) use (&$resultados, $tituloOperadora, $fechaEn) {

            // 1. Extraer la hora del sorteo
            $horaNode = $item->filter('.results-title-draw-hour');
            if ($horaNode->count() === 0) {
                return;
            }
            $hora = trim($horaNode->text());

            // 2. Extraer el texto del resultado (ej. "19 Chivo" o "Sorteo pendiente")
            $labelNode = $item->filter('.btn-bg-1-result');
            if ($labelNode->count() === 0) {
                return;
            }
            $textoResultado = trim($labelNode->text());

            // Si el sorteo aún está pendiente, lo saltamos
            if (stripos($textoResultado, 'pendiente') !== false) {
                return;
            }

            // 3. Separar el número del nombre del animal (Ej: "19 Chivo" -> Número: 19, Animal: Chivo)
            if (preg_match('/^(\d+)\s+(.+)$/', $textoResultado, $match)) {
                $numero = trim($match[1]);
                $animal = trim($match[2]);

                if ($numero !== '') {
                    $resultados[] = [
                        'operadora' => $tituloOperadora,
                        'hora'      => $hora,
                        'numero'    => $numero,
                        'animal'    => $animal,
                        'fecha'     => $fechaEn,
                    ];
                }
            }
        });

        return $resultados;
    }
}
