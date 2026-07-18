<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\BetsCombination;
use App\Models\WinningNumber;
use App\Models\WinnerBetsCombination;
use Carbon\Carbon;
use App\Traits\UtilsTrait;

class WinningPoolsTickets extends Command
{
    use UtilsTrait;
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:winning-pools-tickets {draw?} {date?}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Command description';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $draw = $this->argument('draw');
        $date = $this->argument('date');
        $dateGet = Carbon::now('America/Caracas');
        $dateNow = $dateGet->format('Y-m-d');
        $dateCurrent = $date != null ? $date : $dateNow;

        // Obtener las combinaciones de tickets del día
        $bets = BetsCombination::where('date_bet', $dateCurrent)->orderBy('lotto_id', 'ASC')->get();

        // Obtener todos los números ganadores de la fecha indicada
        $winners = WinningNumber::where('date_draw', $dateCurrent)
            ->orderBy('lotto_id', 'ASC')
            ->orderBy('draw_id', 'DESC')
            ->get();

        $winnerMap = [];
        // Solo trabajar con los últimos 6 sorteos de cada lotería
        $winnerMap = [];
        $lottosGrouped = $winners->groupBy('lotto_id');

        foreach ($lottosGrouped as $lottoId => $lottoWinners) {
            // Tomar solo los últimos 6 sorteos de cada lotería
            $last6Winners = $lottoWinners->take(6);
            foreach ($last6Winners as $winner) {
                $key = $winner->lotto_id.'-'.$winner->draw_id;
                $winnerMap[$key]['number'] = $this->fixNumber($winner->number);
                $winnerMap[$key]['draw_id'] = $winner->draw_id;
                $winnerMap[$key]['lotto_id'] = $winner->lotto_id;
            }
        }
        $myTicket = [];
        $myTicketComb = [];
        $ticketPlays=0;
        $contGlobal=0;
        $contGlobalWin=0;
        foreach ($bets as $key2 => $value2) {
            $combination = json_decode($value2->combination, true);
            $lottoId = $value2->lotto_id;
            $serial = $value2->serial;
            $userId = $value2->user_id;

            $winCount = 0;
            $combWin = [];
            if (!is_array($combination)) {
                continue;
            }
            $ticketPlays++;
            foreach ($combination as $val) {
                $stringComb = (string) $this->fixNumber($val['number']) . '-' . $val['draw_id'] . '-' . $lottoId;

                foreach ($winnerMap as $key1 => $value1) {
                    $stringWinner = (string) $value1['number'] . '-' . $value1['draw_id'] . '-' . $value1['lotto_id'];
                    if ($stringComb == $stringWinner) {
                        $winComb = $combination;
                        $winCount++;
                        $contGlobalWin++;
                        break;
                    }

                }
                $contGlobal++;
            }

            if ($winCount > 0) {
                $myTicket[$userId][$serial] = $winCount;
                $myTicketComb[$userId][$serial] = $winComb;
            }
        }

        $dataToProcess = [];
        $win4 = 0;
        $win5 = 0;
        $win6 = 0;
        foreach ($myTicket as $userId => $tickets) {
            foreach ($tickets as $serial => $total_combinations) {
                if ($total_combinations >= 4) {
                    $dataToProcess[] = [
                        'serial'             => $serial,
                        'user_id'            => $userId,
                        'total_combinations' => $total_combinations,
                        'date_bet'           => $dateNow,
                        'correct'            => json_encode($myTicketComb[$userId][$serial]),
                        'created_at'         => now(),
                        'updated_at'         => now(),
                    ];
                    if ($total_combinations == 4) $win4++;
                    if ($total_combinations == 5) $win5++;
                    if ($total_combinations == 6) $win6++;

                }
            }
        }

        // Procesamos en bloques de 500 para no saturar la memoria
        $chunks = array_chunk($dataToProcess, 500);

        foreach ($chunks as $chunk) {
            WinnerBetsCombination::upsert(
                $chunk,
                ['serial'], // Columna única para identificar el registro
                ['user_id', 'total_combinations', 'date_bet', 'correct', 'updated_at'] // Qué actualizar
            );
        }
        $this->info('Total de tickets generados ' . $ticketPlays);
        $this->info('Total de registros leidos ' . $contGlobal);
        $this->info('Total de aciertos ganadores ' . $contGlobalWin);
        $this->info('Ganadores ' . json_encode($myTicket, JSON_PRETTY_PRINT));
        $awardBase = $this->config();

        $awardArray = is_array($awardBase) ? $awardBase : (array)json_decode($awardBase, true);

        $usdValue = null;
        $baseAwardCombination = (float)$awardArray['AMOUNT_AWARD_COMBINATION_BASE']['value_numeric'] ?? 0;
        if (
            isset($awardArray['RATE_BCV']['value_string']) &&
            !empty($awardArray['RATE_BCV']['value_string'])
        ) {
            $valueStringDecoded = json_decode($awardArray['RATE_BCV']['value_string'], true);

            if (is_array($valueStringDecoded) && isset($valueStringDecoded[0]['tableChange']['bcv']['usd'])) {
                $usdValue = $valueStringDecoded[0]['tableChange']['bcv']['usd'];
            }
        }

        $awardCombination = $baseAwardCombination * $usdValue;

        $this->info('Premio Base: ' . $awardCombination);


        /* Generar monto de apuesta */
        $betAccumulated = BetsCombination::where('date_bet', $dateCurrent)->sum('amount');
        $totalToDistribute = ($betAccumulated + $awardCombination);
        $this->info('PMonto jugado: ' .  $betAccumulated);

        // Distribuciones originales
        $ark     = $totalToDistribute * 0.30;
        $prize6  = $totalToDistribute * 0.40;
        $prize5  = $totalToDistribute * 0.20;
        $prize4  = $totalToDistribute * 0.10;

        $winners6 = $win6;
        $winners5 = $win5;
        $winners4 = $win4;

        // Nueva lógica: si no hay ganadores en un grupo, su premio se suma al siguiente grupo más alto con ganadores
        $pool6 = $prize6;
        $pool5 = $prize5;
        $pool4 = $prize4;

        // Genera un array con cantidad de ganadores y pools disponibles
        $levels = [
            [
                'winners' => $winners6,
                'pool'    => &$pool6,
                'percent' => 0.40,
                'name'    => '6',
            ],
            [
                'winners' => $winners5,
                'pool'    => &$pool5,
                'percent' => 0.20,
                'name'    => '5',
            ],
            [
                'winners' => $winners4,
                'pool'    => &$pool4,
                'percent' => 0.10,
                'name'    => '4',
            ],
        ];

        // Redistribución: si algún grupo no tiene ganadores, reasignar su "pool" al grupo superior inmediato con ganadores
        foreach ($levels as $i => &$level) {
            if ($level['winners'] == 0 && $level['pool'] > 0) {
                // Buscar el siguiente nivel superior con ganadores
                for ($j = 0; $j < $i; $j++) {
                    if ($levels[$j]['winners'] > 0) {
                        $levels[$j]['pool'] += $level['pool'];
                        $level['pool'] = 0;
                        break;
                    }
                }
            }
        }
        unset($level);

        // Si solo un grupo tiene ganadores (los demás tienen 0), distribuye el 70% entre esos ganadores
        $totalWinners = ($winners6 > 0 ? 1 : 0) + ($winners5 > 0 ? 1 : 0) + ($winners4 > 0 ? 1 : 0);
        if ($totalWinners == 1) {
            foreach ($levels as &$level) {
                if ($level['winners'] > 0) {
                    $totalPrize = $totalToDistribute * 0.70;
                    $level['pool'] = $totalPrize;
                } else {
                    $level['pool'] = 0;
                }
            }
            unset($level);
        }

        // Calcular el premio por ganador para cada categoría
        $awardPerWin6 = $levels[0]['winners'] > 0 ? $levels[0]['pool'] / $levels[0]['winners'] : 0;
        $awardPerWin5 = $levels[1]['winners'] > 0 ? $levels[1]['pool'] / $levels[1]['winners'] : 0;
        $awardPerWin4 = $levels[2]['winners'] > 0 ? $levels[2]['pool'] / $levels[2]['winners'] : 0;

        $this->info('Premio para cada ganador con 6 aciertos: ' . $awardPerWin6);
        $this->info('Premio para cada ganador con 5 aciertos: ' . $awardPerWin5);
        $this->info('Premio para cada ganador con 4 aciertos: ' . $awardPerWin4);
        $this->info('Premio 100%: ' . $totalToDistribute);
        $this->info('Premio 30% ARCA: ' . $ark);
        $this->info('Premio 4 aciertos: ' . $pool4);
        $this->info('Premio 5 aciertos: ' . $pool5);
        $this->info('Premio 6 aciertos: ' . $pool6);

        dd($betAccumulated + $awardCombination, 'win-4: ' . $win4, 'win-5: ' . $win5, 'win-6: ' . $win6);
    }
}
