<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\BetsCombination;
use App\Models\WinningNumber;
use App\Models\WinnerBetsCombination;
use App\Models\ConfigurationBetsCombination;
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
        $awardByLottery = [];

        // Obtener las combinaciones de tickets del día
        $bets = BetsCombination::where('date_bet', $dateCurrent)
            ->where('prize', 0)
            ->orderBy('lotto_id', 'ASC')
            ->get();

        // Obtener todos los números ganadores de la fecha indicada
        $winners = WinningNumber::where('date_draw', $dateCurrent)
            ->orderBy('lotto_id', 'ASC')
            ->orderBy('draw_id', 'DESC')
            ->get()
            ->map(function($winner) {
                // Cambia el draw_id del modelo en memoria al id de la tabla draws SI existe el modelo Draw, buscando por draw_id
                $draw = \App\Models\Draw::where('lotto_id', $winner->lotto_id)->where('number_draws', $winner->draw_id)->first();
                if ($draw) {
                    $winner->draw_id_original = $winner->draw_id;
                    $winner->draw_id = $draw->id;
                }
                return $winner;
            });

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
        $myTicketLotto = []; // Ensure variable defined
        $ticketPlays=0;
        $contGlobal=0;
        $contGlobalWin=0;
        foreach ($bets as $key2 => $value2) {
            $combination = json_decode($value2->combination, true);
            $lottoId = $value2->lotto_id;
            $serial = $value2->serial;
            $userId = $value2->user_id;

            $winCount = 0;
            $winComb = [];
            if (!is_array($combination)) {
                continue;
            }
            $ticketPlays++;
            foreach ($combination as $val) {
                $stringComb = (string) $this->fixNumber($val['number']) . '-' . $val['draw_id'] . '-' . $lottoId;

                foreach ($winnerMap as $key1 => $value1) {
                    $stringWinner = (string) $this->fixNumber($value1['number']) . '-' . $value1['draw_id'] . '-' . $value1['lotto_id'];
                    if ($stringComb == $stringWinner) {
                        $winComb = $combination;
                        $winCount++;
                        $contGlobalWin++;
                        break;
                    }

                }
                $contGlobal++;
            }

            // if ($winCount > 0) {
                $myTicket[$userId][$serial] = $winCount;
                $myTicketLotto[$userId][$serial] = $lottoId;
                $myTicketComb[$userId][$serial] = $winComb;
            // }
        }

        $dataToProcess = [];
        $win1 = 0;
        $win2 = 0;
        $win3 = 0;
        $win4 = 0;
        $win5 = 0;
        $win6 = 0;

        foreach ($myTicket as $userId => $tickets) {
            foreach ($tickets as $serial => $total_combinations) {
                if ($total_combinations >= 5) {
                    // Remove 'lotto_id' from the insert if WinnerBetsCombination table/Model DOES NOT HAVE 'lotto_id'
                    $insertData = [
                        'serial'             => $serial,
                        'user_id'            => $userId,
                        // 'lotto_id'            => $myTicketLotto[$userId][$serial], // Remove this line if column doesn't exist
                        'total_combinations' => $total_combinations,
                        'date_bet'           => $dateCurrent,
                        'correct'            => json_encode($myTicketComb[$userId][$serial]),
                        'created_at'         => now(),
                        'updated_at'         => now(),
                    ];
                    // Only include lotto_id if WinnerBetsCombination actually has that column!
                    if (in_array('lotto_id', \Schema::getColumnListing((new WinnerBetsCombination)->getTable()))) {
                        $insertData['lotto_id'] = $myTicketLotto[$userId][$serial];
                    }

                    $dataToProcess[] = $insertData;

                    if ($total_combinations == 5) $win5++;
                    if ($total_combinations == 6) $win6++;
                }
                if ($total_combinations == 1) $win1++;
                if ($total_combinations == 2) $win2++;
                if ($total_combinations == 3) $win3++;
                if ($total_combinations == 4) $win4++;

            }
        }

        // Procesamos en bloques de 500 para no saturar la memoria
        $chunks = array_chunk($dataToProcess, 500);

        foreach ($chunks as $chunk) {
            // Remove 'lotto_id' from the unique/update columns if not present
            $uniqueBy = ['serial'];
            $updateColumns = ['user_id', 'total_combinations', 'correct', 'updated_at'];

            if (isset($chunk[0]) && array_key_exists('lotto_id', $chunk[0])) {
                // Include lotto_id only if present
                if (!in_array('lotto_id', $uniqueBy)) $uniqueBy[] = 'lotto_id';
                if (!in_array('lotto_id', $updateColumns)) $updateColumns[] = 'lotto_id';
            } else {
                // Make sure it's NOT in the arrays
                $uniqueBy = array_diff($uniqueBy, ['lotto_id']);
                $updateColumns = array_diff($updateColumns, ['lotto_id']);
            }

            WinnerBetsCombination::upsert(
                $chunk,
                $uniqueBy,
                $updateColumns
            );
        }
        $this->info('Total de tickets generados ' . $ticketPlays);
        $this->info('Total de registros leidos ' . $contGlobal);
        $this->info('Total de aciertos ganadores ' . $contGlobalWin);
        $this->info('Ganadores ' . json_encode($myTicket, JSON_PRETTY_PRINT));
        $ticketsByLottery = [];
        foreach ($myTicket as $key => $value) {

            foreach ($value as $k => $val) {
                if($val >= 5) {
                    $ticketsByLottery[] = $k;
                    $this->info('Ticket Ganador ' . $k);
                }
            }
        }



        $infoLottery = BetsCombination::select('lotto_id')->distinct()->whereIn('serial', $ticketsByLottery)->get();
        foreach ($infoLottery as $key => $value) {
            $this->info('|----------------'.$value->lotto_id.'---------------|');
            $awardByLottery[$value->lotto_id] =  $this->reportAward($dateCurrent, $value->lotto_id);
        }

        foreach ($myTicket as $serial => $value) { // $serial equivale a $key antes

            foreach ($value as $k => $val) {
                $lotto = BetsCombination::select('lotto_id')->where('serial', $k)->first();
                if ($val >= 5) {
                    $awards = $val == 5 ? $awardByLottery[$lotto->lotto_id]['awardPerWin5'] : $awardByLottery[$lotto->lotto_id]['awardPerWin6'];
                    $ticketsByLottery[] = $k;
                    BetsCombination::where('serial', $k)
                        ->update([
                            'award' => $awards,
                            'prize' => 1,
                        ]);

                } else {
                    BetsCombination::where('serial', $k)
                        ->update([
                            'prize' => 3,
                        ]);
                }
            }
        }
    }

    function reportAward($dateCurrent, $lottoId) {
        $awardBase = $this->config();
        $awardArray = is_array($awardBase) ? $awardBase : (array)json_decode($awardBase, true);

        $usdValue = null;
        $baseAwardCombination = (float)($awardArray['AMOUNT_AWARD_COMBINATION_BASE']['value_numeric'] ?? 0);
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
        $win6 = 0;
        $win5 = 0;
        // WinnerBetsCombination likely does NOT have lotto_id, so avoid filtering by it if not present
        if (in_array('lotto_id', \Schema::getColumnListing((new WinnerBetsCombination)->getTable()))) {
            $win6 = WinnerBetsCombination::where('date_bet', $dateCurrent)
                ->where('lotto_id', $lottoId)
                ->where('total_combinations', 6)
                ->count();
            $win5 = WinnerBetsCombination::where('date_bet', $dateCurrent)
                ->where('lotto_id', $lottoId)
                ->where('total_combinations', 5)
                ->count();
        } else {
            $win6 = WinnerBetsCombination::where('date_bet', $dateCurrent)
                ->where('total_combinations', 6)
                ->count();
            $win5 = WinnerBetsCombination::where('date_bet', $dateCurrent)
                ->where('total_combinations', 5)
                ->count();
        }

        $ticketBetwinner = [
            'win6' => $win6,
            'win5' => $win5
        ];

        $betAccumulated = BetsCombination::where('date_bet', $dateCurrent)->where('lotto_id', $lottoId)->sum('amount');
        $totalToDistribute = $betAccumulated > $awardCombination ? $betAccumulated : $awardCombination;
        $this->info('Monto jugado: ' .  $betAccumulated);

        // Distribuciones originales
        $cbc = ConfigurationBetsCombination::where('lotto_id', $lottoId)->first();
        $ark     = $totalToDistribute * ($cbc->percentage_home / 100);
        $prize6  = $totalToDistribute * ($cbc->percentage6 / 100);
        $prize5  = $totalToDistribute * ($cbc->percentage5 / 100);

        $winners6 = $ticketBetwinner['win6'];
        $winners5 = $ticketBetwinner['win5'];

        // Nueva lógica: si no hay ganadores en un grupo, su premio se suma al siguiente grupo más alto con ganadores
        $pool6 = $prize6;
        $pool5 = $prize5;

        // Genera un array con cantidad de ganadores y pools disponibles
        $levels = [
            [
                'winners' => $winners6,
                'pool'    => &$pool6,
                'percent' => ($cbc->percentage6 / 100),
                'name'    => '6',
            ],
            [
                'winners' => $winners5,
                'pool'    => &$pool5,
                'percent' => ($cbc->percentage5 / 100),
                'name'    => '5',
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

        // Si solo un grupo tiene ganadores (los demás tienen 0), distribuye el 80% entre esos ganadores
        $totalWinners = ($winners6 > 0 ? 1 : 0) + ($winners5 > 0 ? 1 : 0);
        if ($totalWinners == 1) {
            foreach ($levels as &$level) {
                if ($level['winners'] > 0) {
                    $totalPrize = $totalToDistribute * (($cbc->percentage5 / 100)+($cbc->percentage6 / 100));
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

        $this->info('Premio para cada ganador con 6 aciertos: ' . $awardPerWin6 . ' - Nº de ganadores: ' . $winners6);
        $this->info('Premio para cada ganador con 5 aciertos: ' . $awardPerWin5 . ' - Nº de ganadores: ' . $winners5);
        $this->info('Premio 100%: ' . $totalToDistribute);
        $this->info('Premio 10% ARCA: ' . $ark);
        $this->info('Premio 5 aciertos: ' . $pool5);
        $this->info('Premio 6 aciertos: ' . $pool6);

        // Devuelve los premios individuales por si se quieren usar en otras partes
        return [
            'awardPerWin5' => $awardPerWin5,
            'awardPerWin6' => $awardPerWin6,
            'pool5' => $pool5,
            'pool6' => $pool6,
            'ark'   => $ark,
            'totalToDistribute' => $totalToDistribute,
        ];
    }
}
