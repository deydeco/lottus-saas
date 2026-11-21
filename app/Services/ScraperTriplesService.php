<?php

namespace App\Services;

use App\Models\TripleResult;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Symfony\Component\DomCrawler\Crawler;
use Illuminate\Support\Facades\Log;
use App\Http\Controllers\NotificationsResultController;
use App\Traits\UtilsTrait;
use Carbon\Carbon;

class ScraperTriplesService
{
    use UtilsTrait;
    /**
     * Mapeo de abreviaturas de TuAzar a Nombres Completos de Signos
     */
    protected array $zodiacMap = [
        'ARI' => 'ARIES',
        'TAU' => 'TAURO',
        'GEM' => 'GEMINIS',
        'CAN' => 'CANCER',
        'LEO' => 'LEO',
        'VIR' => 'VIRGO',
        'LIB' => 'LIBRA',
        'ESC' => 'ESCORPIO',
        'SAG' => 'SAGITARIO',
        'CAP' => 'CAPRICORNIO',
        'ACU' => 'ACUARIO',
        'PIS' => 'PISCIS',
        'PIC' => 'PISCIS',
    ];

    /**
     * Obtiene dinámicamente las loterías de la base de datos
     */
    protected function getTargetLotteries(): array
    {
        return DB::table('triple_lotteries')->pluck('name')->toArray();
    }

    /**
     * Normaliza texto para comparaciones sin acentos ni espacios innecesarios
     */
    protected function normalize(string $str): string
    {
        $str = mb_strtoupper($str, 'UTF-8');
        $str = preg_replace('/\s+/', ' ', $str);
        $str = str_replace(['Á','É','Í','Ó','Ú','Ü','Ñ'], ['A','E','I','O','U','U','N'], $str);
        return trim($str);
    }

    /**
     * Convierte un valor tipo "10:00 AM" o "9:25 PM" a formato de hora (HH:MM:SS)
     */
    protected function convertToTimeFormat(string $timeAMPM): ?string
    {
        // Si ya está en formato HH:MM:SS simplemente retorna.
        if (preg_match('/^\d{2}:\d{2}:\d{2}$/', $timeAMPM)) return $timeAMPM;

        $dt = date_create_from_format('h:i A', $timeAMPM);
        if (!$dt) {
            // Prueba formato alternativo con solo H:MM AM/PM
            $dt = date_create_from_format('g:i A', $timeAMPM);
        }
        return $dt ? $dt->format('H:i:s') : null;
    }

    public function scrapeAndStore(?string $date = null): int
    {
        $ayer = '';
        if ($date != 'ayer') {
            $today = $date
                ? Carbon::parse($date, 'America/Caracas')->format('Y-m-d')
                : Carbon::today('America/Caracas')->format('Y-m-d');
        } else {
            $today = Carbon::yesterday('America/Caracas')->format('Y-m-d');
            $ayer = 'ayer';
        }
        $url = "https://www.lottoresultados.com/resultados/loterias" . $ayer;

        try {
            $response = Http::withHeaders([
                'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            ])->get($url);

            if ($response->failed()) {
                Log::error("Scraper TuAzar: No se pudo acceder a la URL {$url}");
                return 0;
            }

            $crawler = new Crawler($response->body());
            $savedCount = 0;
            $dbLotteries = $this->getTargetLotteries();
            $datePage = $crawler->filter('.maintitle small b')->text();
            if (preg_match('/(\d{2}\/\d{2}\/\d{4})/', $datePage, $matches)) {
                $dateOnly = $matches[1]; // Resulta en: "22/09/2026"
            }
            $parts = explode(',', $datePage);
            $dateOnly = isset($parts[1]) ? trim($parts[1]) : trim($datePage);
            $dateOnly = Carbon::createFromFormat('d/m/Y', trim($dateOnly), 'America/Caracas')->format('Y-m-d');

            // Iterar por cada sección individual (.lc-section)
            $crawler->filter('.lc-section')->each(function (Crawler $sectionNode) use ($today, $dbLotteries, $dateOnly, &$savedCount) {
                $titleNode = $sectionNode->filter('.lc-title');
                if ($titleNode->count() === 0) {
                    return;
                }

                $sectionTitle = $this->normalize($titleNode->text());

                // 1. Mapear columnas de la tabla (Triple A, Triple B, Signo, etc.)
                $headers = $sectionNode->filter('.lc-row--head .lc-th');
                $columnsToProcess = []; // Guarda: ['col_index' => int, 'db_name' => string]
                $signIndex = null;

                $headers->each(function (Crawler $thNode, $idx) use ($sectionTitle, $dbLotteries, &$columnsToProcess, &$signIndex) {
                    $thText = $this->normalize($thNode->text());

                    if (str_contains($thText, 'SIGNO')) {
                        $signIndex = $idx;
                        return;
                    }

                    // Ignorar la columna de Horario (posición 0)
                    if ($idx === 0 || str_contains($thText, 'HORARIO')) {
                        return;
                    }

                    // Construir posibles nombres de lotería para hacer match en la BD
                    // Ejemplos: "EL ARREJUNTAO A", "CHANCE A", "CHANCE EN LINEA A", "EL ARREJUNTAO TRIPLE A"
                    $suffix = '';
                    if (str_contains($thText, 'TRIPLE A') || $thText === 'A') {
                        $suffix = ' A';
                    } elseif (str_contains($thText, 'TRIPLE B') || $thText === 'B') {
                        $suffix = ' B';
                    }

                    $possibleName1 = $sectionTitle . $suffix;
                    $possibleName2 = $sectionTitle; // Para juegos sin A/B como "TRIPLE FÁCIL" o "SUPER GANA"

                    // Buscar el mejor match en la lista de loterías registradas en BD
                    $matchedDbName = null;
                    foreach ($dbLotteries as $dbName) {
                        $normDb = $this->normalize($dbName);
                        if ($normDb === $this->normalize($possibleName1) || $normDb === $this->normalize($possibleName2)) {
                            $matchedDbName = $dbName;
                            break;
                        }
                    }

                    // Si no hubo match exacto con sufijo A/B, pero existe una lotería en BD que contiene el título base
                    if (!$matchedDbName) {
                        foreach ($dbLotteries as $dbName) {
                            $normDb = $this->normalize($dbName);
                            if (str_contains($normDb, $sectionTitle)) {
                                $matchedDbName = $dbName;
                                break;
                            }
                        }
                    }

                    if ($matchedDbName) {
                        $columnsToProcess[] = [
                            'index' => $idx,
                            'db_name' => $matchedDbName
                        ];
                    }
                });

                if (empty($columnsToProcess)) {
                    return;
                }

                // 2. Extraer signo zodiacal si la columna existe en la sección
                $sectionNode->filter('.lc-row:not(.lc-row--head)')->each(function (Crawler $rowNode) use (
                    $today, $dateOnly, $columnsToProcess, $signIndex, &$savedCount
                ) {
                    $timeNode = $rowNode->filter('.lc-cell--time');
                    $cells = $rowNode->filter('.lc-cell');

                    if ($timeNode->count() === 0) {
                        return;
                    }

                    $draw = trim($timeNode->text());
                    $draw_time = $this->convertToTimeFormat($draw);

                    // Capturar signo si la sección contiene columna Signo
                    $zodiacSign = null;
                    if ($signIndex !== null && $cells->count() > $signIndex) {
                        $signCell = $cells->eq($signIndex);
                        $abbrNode = $signCell->filter('abbr');
                        $rawSign = $abbrNode->count() > 0 ? trim($abbrNode->text()) : trim($signCell->text());
                        $rawSign = strtoupper($rawSign);

                        $zodiacSign = $this->zodiacMap[$rawSign] ?? ($rawSign !== '-' ? $rawSign : null);
                    }

                    // 3. Procesar cada columna de resultados encontrada (Triple A, Triple B, etc.)
                    foreach ($columnsToProcess as $col) {
                        $colIdx = $col['index'];
                        $dbLotteryName = $col['db_name'];

                        if ($cells->count() <= $colIdx) {
                            continue;
                        }

                        $targetCell = $cells->eq($colIdx);
                        $classAttr = $targetCell->attr('class') ?? '';
                        $cellText = trim($targetCell->text());

                        // Omitir si la celda está vacía (-)
                        if (str_contains($classAttr, 'lc-cell--empty') || $cellText === '-' || $cellText === '') {
                            continue;
                        }

                        // Extraer número ganador (3 a 5 dígitos)
                        preg_match('/\b\d{3,5}\b/', $cellText, $numMatch);
                        $winningNumber = $numMatch[0] ?? null;

                        if (!$winningNumber) {
                            continue;
                        }

                        $lottery_id = DB::table('triple_lotteries')->where('name', $dbLotteryName)->value('id');
                        $numberExits = \App\Models\TripleResult::where('lottery_id',  $lottery_id)
                            ->where('result_date', $dateOnly)
                            ->where('draw_time', $draw_time)
                            ->where('draw', $draw)
                            ->where('winning_number', $winningNumber)
                            ->first();

                        try {
                            TripleResult::updateOrCreate(
                                [
                                    'lottery_name' => $dbLotteryName,
                                    'lottery_id' => $lottery_id,
                                    'draw_time'    => $draw_time,
                                    'draw'    => $draw,
                                    'result_date'  => $dateOnly,
                                ],
                                [
                                    'winning_number' => $winningNumber,
                                    'zodiac_sign'    => $zodiacSign,
                                    'draw'           => $draw,
                                ]
                            );
                            $savedCount++;

                        if (!$numberExits) {
                            $lottery = $dbLotteryName ?? '';
                            $draw_new_format = $this->formatDate($today, 'es') ." / ".  $draw;
                            $message = [
                                'type' => 'result-triple',
                                'type_bets' => 'Loteria (Triples/terminales)',
                                'lottery' => $lottery,
                                'draw' => $draw_new_format,
                                'number' => $winningNumber,
                            ];
                            $notifyTelegram = new NotificationsResultController;
                            $notifyTelegram->sendAlertTelegram($message);
                        }

                            // Log::info("[ScraperOk] {$dbLotteryName} | Hora: {$draw_time} (draw: {$draw}) | Num: {$winningNumber} | Signo: " . ($zodiacSign ?? 'N/A'));
                        } catch (\Throwable $e) {
                            // Log::error("[ScraperError] " . $e->getMessage());
                        }
                    }
                });
            });

            return $savedCount;

        } catch (\Exception $e) {
            Log::error("Error extrayendo resultados de TuAzar: " . $e->getMessage());
            return 0;
        }
    }
}
