<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use App\Models\Configuration;
class BcvScraperService
{


    /**
     * Scrape euro and dollar rates from the main BCV reference rate page.
     *
     * @return array<string, mixed>
     */
    public function getExchangeRates()
    {
        try {
            $url = env('RATE_BCV_URL');
            $client = new \GuzzleHttp\Client([
                'verify' => false,
                'timeout' => 10,
                'headers' => [
                    'User-Agent' => 'Mozilla/5.0 (compatible; BCV Rate Scraper/1.0)'
                ]
            ]);
            $response = $client->get($url);
            $html = (string)$response->getBody();

            libxml_use_internal_errors(true);
            $dom = new \DOMDocument();
            $dom->loadHTML($html);
            libxml_clear_errors();

            $xpath = new \DOMXPath($dom);

            $parseValue = function($raw) {
                $raw = trim($raw);
                // Elimina puntos como separador de millares y usa punto decimal
                $raw = str_replace('.', '', $raw);
                $raw = str_replace(',', '.', $raw);
                if (preg_match('/[0-9]+(\.[0-9]+)?/', $raw, $matches)) {
                    return floatval($matches[0]);
                }
                return null;
            };

            $result = [
                'tableChange' => [
                    'bcv' => [
                        'usd' => null,
                        'eur' => null,
                    ],
                    'bdv' => [
                        'usd' => null,
                        'eur' => null,
                    ],
                ],
                'idi' => null,
                'dateCurrent' => now()->toDateTimeString(),
            ];

            // BCV
            $usdNode = $xpath->query("//div[@id='dolar']//div[contains(@class,'centrado')]/strong");
            if ($usdNode->length > 0) {
                $usd = $usdNode->item(0)->textContent;
                $result['tableChange']['bcv']['usd'] = $parseValue($usd);
            }
            $eurNode = $xpath->query("//div[@id='euro']//div[contains(@class,'centrado')]/strong");
            if ($eurNode->length > 0) {
                $eur = $eurNode->item(0)->textContent;
                $result['tableChange']['bcv']['eur'] = $parseValue($eur);
            }

            // BDV (opcional, si existe en la página)
            $usdNodeBDV = $xpath->query("//div[@id='dolarbdv']//div[contains(@class,'centrado')]/strong");
            if ($usdNodeBDV->length > 0) {
                $usdBdv = $usdNodeBDV->item(0)->textContent;
                $result['tableChange']['bdv']['usd'] = $parseValue($usdBdv);
            }
            $eurNodeBDV = $xpath->query("//div[@id='eurobdv']//div[contains(@class,'centrado')]/strong");
            if ($eurNodeBDV->length > 0) {
                $eurBdv = $eurNodeBDV->item(0)->textContent;
                $result['tableChange']['bdv']['eur'] = $parseValue($eurBdv);
            }

            // IDI - índice de inflación implícita (si hay)
            $idiNode = $xpath->query("//div[@id='idi']//div[contains(@class,'centrado')]/strong");
            if ($idiNode->length > 0) {
                $idi = $idiNode->item(0)->textContent;
                $result['idi'] = $parseValue($idi);
            }

            // Fecha valor BCV (si hay)
            $dateNode = $xpath->query("//div[contains(@class,'pull-right') and contains(.,'Fecha Valor')]//span[contains(@class,'date-display-single')]");
            if ($dateNode->length > 0) {
                $content = $dateNode->item(0)->getAttribute('content');
                if (!empty($content)) {
                    $result['dateCurrent'] = \Carbon\Carbon::parse($content)->toDateTimeString();
                }
            }

            // Determinar si el resultado es válido (debe tener valores numéricos en al menos uno de los campos principales)
            $hasValidRate = false;
            foreach (['tableChange', 'idi'] as $key) {
                if (is_array($result[$key] ?? null)) {
                    foreach (new \RecursiveIteratorIterator(new \RecursiveArrayIterator($result[$key])) as $val) {
                        if (is_numeric($val) && $val > 0) {
                            $hasValidRate = true;
                            break 2;
                        }
                    }
                } elseif (isset($result[$key]) && is_numeric($result[$key]) && $result[$key] > 0) {
                    $hasValidRate = true;
                    break;
                }
            }

            $existingConfig = Configuration::where('action', 'RATE_BCV')->first();
            $bcv = 'Banco Central de venezuela';
            if ($hasValidRate) {
                $rateBCV = $existingConfig ?: new Configuration;
                $rateBCV->action = 'RATE_BCV';
                $rateBCV->value_string = json_encode([$result]);
                $rateBCV->save();
                return [$result, 'mode' => 'online - BCV', 'source' => $bcv, 'url' => $url];
            } elseif ($existingConfig) {
                return [json_decode($existingConfig->value_string, true), 'mode' => 'db - BCV', 'source' => $bcv, 'url' => $url];
            } else {
                // return ['error' => 'A valid rate could not be obtained.'];
                return $this->getExchangeRatesBDV();
            }

        } catch (\Exception $e) {
            return $this->getExchangeRatesBDV();
            // return [
            //     'error' => 'Could not scrape the BCV reference rates.',
            //     'details' => $e->getMessage()
            // ];
        }
    }

    /**
     * Obtiene las tasas de cambio desde el archivo JSON de Banco de Venezuela.
     * @return array
     */
    public function getExchangeRatesBDV()
    {
        $jsonUrl = env('RATE_BCV_URL_BDV');
        $maxAttempts = 1;
        $response = null;
        $data = null;

        // Intentar hasta 3 veces obtener el JSON válido
        for ($attempt = 1; $attempt <= $maxAttempts; $attempt++) {
            try {
                $response = Http::withHeaders([
                    'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
                ])->get($jsonUrl);

                if ($response->successful()) {
                    $data = $response->json();
                    if (is_array($data) && !isset($data['error'])) {
                        break; // salimos del bucle si obtuvimos respuesta válida
                    }
                }
            } catch (\Exception $e) {
                // Puedes loggear el error aquí si deseas
            }
            // Pequeña espera entre intentos por si es útil
            usleep(200000);
        }

        // Si no se obtuvo $data válido...
        if (!is_array($data) || empty($data)) {
            $existingConfig = Configuration::where('action', 'RATE_BCV')->first();

            if ($existingConfig) {
                return [json_decode($existingConfig->value_string, true), 'mode' => 'db'];
            } else {
                return ['error' => 'No se pudo acceder al archivo de tasas del Banco de Venezuela ni recuperar valor en la base de datos.'];
            }
        }

        // Normaliza los valores a float si es posible, sino deja null
        $parseValue = function($val) {
            if (!is_string($val)) return null;
            $limpio = preg_replace('/[^\d,\.]/', '', $val); // deja dígitos, coma y punto
            $limpio = str_replace('.', '', $limpio); // remueve separadores de miles tipo 1.234,45
            $limpio = str_replace(',', '.', $limpio); // cambia coma decimal por punto
            return is_numeric($limpio) ? floatval($limpio) : null;
        };

        $result = [
            'tableChange' => [
                'bcv' => [
                    'usd' => isset($data['mesacambio']['bcv']['dolares']) ? $parseValue($data['mesacambio']['bcv']['dolares']) : null,
                    'eur' => isset($data['mesacambio']['bcv']['euros'])   ? $parseValue($data['mesacambio']['bcv']['euros'])   : null,
                ],
                'bdv' => [
                    'usd' => isset($data['mesacambio']['bdv']['dolares']) ? $parseValue($data['mesacambio']['bdv']['dolares']) : null,
                    'eur' => isset($data['mesacambio']['bdv']['euros'])   ? $parseValue($data['mesacambio']['bdv']['euros'])   : null,
                ],
            ],
            'idi' => isset($data['idi']) ? $parseValue($data['idi']) : null,
            'dateCurrent' => now()->toDateTimeString()
        ];

        // Determinar si el resultado es válido (debe tener valores numéricos en al menos uno de los campos principales)
        $hasValidRate = false;
        foreach (['tableChange', 'idi'] as $key) {
            if (is_array($result[$key] ?? null)) {
                foreach (new \RecursiveIteratorIterator(new \RecursiveArrayIterator($result[$key])) as $val) {
                    if (is_numeric($val) && $val > 0) {
                        $hasValidRate = true;
                        break 2;
                    }
                }
            } elseif (isset($result[$key]) && is_numeric($result[$key]) && $result[$key] > 0) {
                $hasValidRate = true;
                break;
            }
        }

        $existingConfig = Configuration::where('action', 'RATE_BCV')->first();
        $bcv = 'Banco de Venezuela';
        if ($hasValidRate) {

            $rateBCV = $existingConfig ?: new Configuration;
            $rateBCV->action = 'RATE_BCV';
            $rateBCV->value_string = json_encode($result);
            $rateBCV->save();
            return [$result, 'mode' => 'online - BDV', 'source' => $bcv, 'url' => $jsonUrl];
        } elseif ($existingConfig) {
            return [json_decode($existingConfig->value_string, true), 'mode' => 'db - BDV', 'source' => $bcv, 'url' => $jsonUrl];
        } else {
            return ['error' => 'A valid rate could not be obtained.'];
        }
    }
}
