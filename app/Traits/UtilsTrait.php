<?php
namespace App\Traits;
use App\Models\Configuration;
use App\Models\Lottery;
use App\Models\LotteryConfigurationUser;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;

trait UtilsTrait {
    public function fixNumber($value): string {
        if ($value === '0' || $value === '00') {
            return $value;
        }
        $valueInt = (int) $value;
        return ($valueInt > 0 && $valueInt < 10 && strlen((string)$value) === 1)
            ? '0' . $value
            : (string)$value;
    }

    public function fixOnlyNumber($number)
    {
        $number = (string) $number;
        if (preg_match('/^0([1-9])$/', $number, $matches)) {
            return $matches[1];
        }
        return $number;
    }

    public function config($values = [], $single = false)
    {
        $result = [];
        if (empty($values)) {
            // Si $values es [] o null, obtener todos los registros
            $configRows = Configuration::all();
        } else {
            // Si $values contiene datos, obtener solo los registros seleccionados
            $configRows = Configuration::whereIn('action', $values)->get();
        }

        foreach ($configRows as $row) {
            $result[$row->action] = $row;
        }

        // Si solo se solicitó un valor, devolver solo ese valor (como string), NO array
        if (is_array($values) && count($values) === 1 && array_key_exists($values[0], $result)) {
            return $result[$values[0]];
        }

        // Si se va a mostrar en consola (por ejemplo, usando $this->info()), devolver json_encode para evitar "Array to string conversion"
        if (app()->runningInConsole() && !$single) {
            return json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        }

        return $result;
    }

    public function rateBcv() {
        $rateBcv = $this->config();
        $rateBcvArray = is_array($rateBcv) ? $rateBcv : (array)json_decode($rateBcv, true);

        $usdValue = null;
        if (
            isset($rateBcvArray['RATE_BCV']['value_string']) &&
            !empty($rateBcvArray['RATE_BCV']['value_string'])
        ) {
            $valueStringDecoded = json_decode($rateBcvArray['RATE_BCV']['value_string'], true);

            if (is_array($valueStringDecoded) && isset($valueStringDecoded[0]['tableChange']['bcv']['usd'])) {
                $usdValue = $valueStringDecoded[0]['tableChange']['bcv']['usd'];
            }
        }
        return $usdValue;
    }

    public function accumulatedPrize($lottoId) {
        $now = Carbon::now('America/Caracas');
        $currentDate = $now->format('Y-m-d');
        $awardArray = Configuration::whereIn('action', [
            'AMOUNT_AWARD_COMBINATION_BASE',
            'RATE_BCV'
        ])->get()->keyBy('action');

        $usdValue = null;
        $baseAwardCombination = (float)($awardArray['AMOUNT_AWARD_COMBINATION_BASE']->value_numeric ?? 0);

        if (
            isset($awardArray['RATE_BCV']->value_string) &&
            !empty($awardArray['RATE_BCV']->value_string)
        ) {
            $valueStringDecoded = json_decode($awardArray['RATE_BCV']->value_string, true);

            if (is_array($valueStringDecoded) && isset($valueStringDecoded[0]['tableChange']['bcv']['usd'])) {
                $usdValue = $valueStringDecoded[0]['tableChange']['bcv']['usd'];
            }
        }


        $awardCombination = $baseAwardCombination * $usdValue;

        $playedAmount = \App\Models\BetsCombination::whereDate('date_bet', $currentDate)->where('lotto_id', $lottoId)
            ->sum('amount');

        $totalToDistribute = $playedAmount > $awardCombination ? $playedAmount : $awardCombination;

        return $totalToDistribute;
    }

    public function awardLotteries() {
        $infoLotteries = Lottery::where('active', 1)->get();
        return $infoLotteries ? $infoLotteries : [];
    }

    public function infoUser() {
        $info = User::where('id', Auth::user()->id)->first();
        return $info;
    }

    public function languageUserSesion() {
        $info = User::where('id', Auth::user()->id)->first();
        return $info ? $info : [];
    }


    public function formatAmount($amount, $language = 'es', $currency = 0)
    {
        $coins = [
            [ 'symbol' => ' Bs. ', 'code' => 'VES', 'locale' => 'es-VE', 'position' => 'after' ], // Bolivar
            [ 'symbol' => ' $ ',  'code' => 'USD', 'locale' => 'en-US', 'position' => 'before' ], // Dollar
            [ 'symbol' => '',     'code' => '',    'locale' => '',        'position' => 'after' ], // Fallback
        ];

        $coin = isset($coins[$currency]) ? $coins[$currency] : $coins[0];

        if ($amount === '') {
            return $coin['symbol'];
        }

        $num = is_numeric($amount) ? (float)$amount : null;
        if ($num === null) return $amount;

        $opts = [
            'minimum_fraction_digits' => $currency == 2 ? 0 : 2,
            'maximum_fraction_digits' => $currency == 2 ? 0 : 2,
        ];

        // Set locale strictly according to language and currency for correct separators
        $locale = (strpos($language, 'es') === 0)
            ? 'es_VE' // Use underscore for PHP locale
            : 'en_US';

        // Format number using NumberFormatter for locale
        $formatted = $num;
        $dec_point = ($locale === 'es_VE') ? ',' : '.';
        $thousands_sep = ($locale === 'es_VE') ? '.' : ',';
        if (class_exists(\NumberFormatter::class)) {
            $formatter = new \NumberFormatter($locale, \NumberFormatter::DECIMAL);
            $formatter->setAttribute(\NumberFormatter::MIN_FRACTION_DIGITS, 2);
            $formatter->setAttribute(\NumberFormatter::MAX_FRACTION_DIGITS, 2);
            $formatted = $currency == 2 ? number_format($num, 0, $dec_point, $thousands_sep) : $formatter->format($num);
        } else {
            // Fallback if intl is not installed: basic number_format
            $formatted = number_format($num, 2, $dec_point, $thousands_sep);
        }

        if ($coin['position'] === 'before') {
            return $coin['symbol'] . $formatted;
        } else {
            return $formatted . $coin['symbol'];
        }
    }

    function formatDate($date, string $language = 'es', bool $includeTime = false, ?string $customFormat = null): string
    {
        if (empty($date)) {
            return '';
        }

        // Create a Carbon object and set the output locale
        $carbonDate = Carbon::parse($date)->locale($language);

        // Use custom format if provided
        if ($customFormat) {
            return $carbonDate->translatedFormat($customFormat);
        }

        // Default formats based on target language and time flag
        if ($language === 'es') {
            $format = $includeTime
                ? 'd \d\e F \d\e Y, g:i A'  // e.g., 05 de septiembre de 2026, 8:00 PM
                : 'd \d\e F \d\e Y';        // e.g., 05 de septiembre de 2026
        } else {
            $format = $includeTime
                ? 'F j, Y, g:i A'           // e.g., September 5, 2026, 8:00 PM
                : 'F j, Y';                 // e.g., September 5, 2026
        }

        return $carbonDate->translatedFormat($format);
    }

    /*Configuracion de los montos del usuario para cada loteria*/
    public function configureLotteryUser()
    {
        $userId = Auth::user()->id;

        // Verifica si el usuario tiene registros guardados
        $hasConfiguration = LotteryConfigurationUser::where('user_id', $userId)->exists();

        if (!$hasConfiguration) {
            // Consultamos únicamente las loterías activas
            $defaultLotteries = Lottery::where('active', 1)->get();

            if ($defaultLotteries->isNotEmpty()) {
                $now = now();

                $dataToInsert = $defaultLotteries->map(function ($lottery) use ($userId, $now) {
                    return [
                        'lotteries_id' => $lottery->id,
                        'user_id'      => $userId,
                        'name'         => $lottery->name,
                        'awards'       => $lottery->awards,
                        'draw'         => $lottery->draw,
                        'minimum_bet'  => $lottery->minimum_bet,
                        'maximum_bet'  => $lottery->maximum_bet,
                        'image'        => $lottery->image,
                        'active'       => $lottery->active,
                        'folder'       => $lottery->folder,
                        'created_at'   => $now,
                        'updated_at'   => $now,
                    ];
                })->toArray();

                LotteryConfigurationUser::insert($dataToInsert);
            }
        }

        $configurations = LotteryConfigurationUser::where('user_id', $userId)->get();

        return response()->json($configurations);
    }



}
