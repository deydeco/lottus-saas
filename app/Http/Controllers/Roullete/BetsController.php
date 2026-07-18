<?php
namespace App\Http\Controllers\Roullete;
use Illuminate\Http\JsonResponse;
use App\Http\Requests\StoreUpdateBetsRequest;
use App\Services\BetBalancerService;
use App\Http\Controllers\Controller;
use App\Http\Controllers\Wallet\WalletController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use App\Models\Bets;
use App\Models\BetsTemp;
use App\Models\BetsCombinationTemp;
use App\Models\BetsCombination;
use App\Models\Animal;
use App\Models\Draw;
use Illuminate\Support\Facades\Auth;
use App\Traits\UtilsTrait;
use App\Models\Configuration;




class BetsController extends Controller
{
    use UtilsTrait;
    protected $config;

    public function __construct()
    {
        $configRows = Configuration::whereIn('action', [
            'AMOUNT_BETS_COMBINATION',
        ])->get();

        foreach ($configRows as $row) {
            $this->config[$row->action] = $row->value_numeric;
        }
    }

    public function listBetsTemp(Request $request): JsonResponse
    {
        $type_lotto = $request->input('type');
        $rawLists = BetsTemp::where('bets_temps.user_id', Auth::user()->id)
            ->join('animals AS A', function ($join) {
                $join->on('A.lotto_id', '=', 'bets_temps.lotto_id')
                    ->whereRaw('CAST(A.number AS UNSIGNED) = bets_temps.number');
            })
            ->join('lotteries AS L', 'bets_temps.lotto_id', '=', 'L.id')
            ->select(
                'bets_temps.id',
                'bets_temps.lotto_id',
                'bets_temps.draw_id',
                'bets_temps.draw',
                'bets_temps.hour_draw',
                'bets_temps.number',
                'bets_temps.name',
                'bets_temps.amount',
                'bets_temps.date_bet',
                'bets_temps.hour_bet',
                'bets_temps.user_id',
                'bets_temps.created_at',
                'bets_temps.updated_at',
                'A.id AS animal_db_id',
                'A.name AS animal_name',
                'A.color AS animal_color',
                'A.parity AS animal_parity',
                'A.image AS animal_image',
                'L.name AS lottery_name',
                'L.awards AS lottery_awards',
                'L.draw AS lottery_draw',
                'L.minimum_bet AS lottery_minimum_bet',
                'L.maximum_bet AS lottery_maximum_bet',
                'L.image AS lottery_image',
                'L.active AS lottery_active',
                'L.folder AS lottery_folder',
            )
            ->distinct()
            ->get();

        $listsByLottery = $rawLists->groupBy('lottery_name')->toArray();
        // Filtrar los registros que estén dentro de la hora según su sorteo o draw
        $now = Carbon::now('America/Caracas');
        $currentDate = $now->format('Y-m-d');
        // $currentTime = $now->format('H:i:s');
        $currentTime = env('TIME_TO_DRAW') ? env('TIME_TO_DRAW') : $now->format('H:i:s');
        $timeOutBets = intval(env('TIME_TO_CLOSE_BET'));
        $hourCurrent = Carbon::createFromTimeString($currentTime)->addMinutes($timeOutBets)->format('H:i:s');
        foreach ($listsByLottery as $lotteryName => &$bets) {
            // Identificar los registros que serán excluidos
            $excludedBets = array_filter($bets, function ($bet) use ($currentDate, $hourCurrent) {
                if (
                    isset($bet['hour_draw'])
                    && isset($bet['date_bet'])
                ) {
                    // Si la fecha no es de hoy o la hora del sorteo ya pasó, será excluido
                    return !($bet['date_bet'] == $currentDate && $bet['hour_draw'] > $hourCurrent);
                }
                return true;
            });

            // Eliminar los registros excluidos de la tabla BetsTemp
            foreach ($excludedBets as $excludedBet) {
                if (isset($excludedBet['id'])) {
                    BetsTemp::where('id', $excludedBet['id'])->delete();
                }
            }

            // Mantener solo los registros válidos
            $bets = array_filter($bets, function ($bet) use ($currentDate, $hourCurrent) {
                if (
                    isset($bet['hour_draw'])
                    && isset($bet['date_bet'])
                ) {
                    return $bet['date_bet'] == $currentDate && $bet['hour_draw'] > $hourCurrent;
                }
                return false;
            });

            // Opcional: reindexar después de filtrar
            $bets = array_values($bets);
        }
        unset($bets);
        return response()->json($listsByLottery);
    }

    public function changeDraw(Request $request) : JsonResponse
    {
        $data = json_decode(json_encode($request->input()));
        $response = BetsTemp::where('user_id', Auth::user()->id)
            ->where('id', $data->infoNumber->id)->first();
        try {
            if ($response) {
                DB::transaction(function () use ($data, $response) {
                    $now = Carbon::now('America/Caracas');
                    foreach ($data->hour as $value) {
                        $draw = Draw::find($value);

                        if (!$draw) {
                            throw new \Exception("Sorteo con ID {$value} no encontrado.");
                        }

                        $register = [
                            'lotto_id' => $data->idLottery,
                            'draw_id' => $draw->id,
                            'draw' => $draw->description,
                            'hour_draw' => $draw->hours,
                            'number' => $data->infoNumber->number,
                            'name' => $data->infoNumber->name,
                            'amount' => $data->infoNumber->amount,
                            'date_bet' => $now->toDateString(), // Mejor usar toDateString() y toTimeString()
                            'hour_bet' => $now->toTimeString(),
                            'user_id' => Auth::user()->id
                        ];

                        BetsTemp::create($register);
                    }
                    $response->delete();

                });
                return response()->json(['success' => true]);
            }
            else {
                return response()->json([
                    'success' => false,
                    'error' => 'Registro original no encontrado para el usuario.',
                    'code' => 404
                ], 404);
            }
        } catch (\Exception $error) {
            return response()->json(['success' => false, 'error' => $error->getMessage()]);
        }
    }


    public function addBetTemp(Request $request, BetBalancerService $balancer) : JsonResponse
    {
        $data = json_decode(json_encode($request->input()));
        try {

            DB::transaction(function () use ($data, $balancer) {

                $now = Carbon::now('America/Caracas');
                foreach ($data->drawBet as $value) {
                    $draw = Draw::find($value);

                    if (!$draw) {
                        throw new \Exception("Sorteo con ID {$value} no encontrado.");
                    }
                    foreach ($data->numberBet as $num) {
                        $ani = $this->fixNumber($num);
                        $numbers = Animal::where('number','=', $ani)->
                            where('lotto_id', $data->idLotteryBet)->first();

                        /*Balanceador*/
                        $validation = $balancer->validateBet(
                            $data->idLotteryBet,
                            $draw->id,
                            $now->toDateString(),
                            $numbers->number,
                            floatVal($data->amountBet)
                        );
                        // if (!$validation['allowed']) {
                        //     return response()->json([
                        //         'success' => false,
                        //         'status' => 'error',
                        //         'message' => $validation['message']
                        //     ]);
                        // }
                        /*Fin Balanceador*/

                        if($validation['allowed']) {
                            $register = [
                                'lotto_id' => $data->idLotteryBet,
                                'draw_id' => $draw->id,
                                'draw' => $draw->description,
                                'hour_draw' => $draw->hours,
                                'number' => $numbers->number,
                                'name' => $numbers->name,
                                'amount' => $data->amountBet,
                                'date_bet' => $now->toDateString(),
                                'hour_bet' => $now->toTimeString(),
                                'user_id' => Auth::user()->id
                            ];

                            $bets = BetsTemp::where('number', $ani)
                            ->where('lotto_id', $data->idLotteryBet)
                            ->where('draw_id', $draw->id)->first();
                            if($bets) {
                                $bets->update([
                                    'amount' => $bets->amount + $data->amountBet,
                                ]);
                            } else {
                                BetsTemp::create($register);
                            }
                        } else {
                            return response()->json([
                                'success' => false,
                                'status' => 'error',
                                'message' => $validation['message']
                            ]);
                        }
                    }
                }

            });

            return response()->json(['success' => true]);

        } catch (\Exception $error) {
            return response()->json(['success' => false, 'error' => $error->getMessage()]);
        }
    }

    public function saveBet(StoreUpdateBetsRequest $request): JsonResponse
    {
        try {
            $table = 'Bets';
            $validated = $request->validated();
            $userId = Auth::user()->id;
            $betsAmount = BetsTemp::where('user_id', $userId)->selectRaw('SUM(amount) as amountTotal')->first();
            $wallet = new WalletController;
            $verifyBalance = $wallet->verifyBalance(['amount' => $betsAmount->amountTotal]);
            $data = $verifyBalance->getData();
            $bets = BetsTemp::where('user_id', $userId)->get();
            $ticket = $this->ticket($table);
            $serial = $this->serial($table);
            if($data->success) {
                return DB::transaction(function () use ($bets, $ticket, $serial, $userId, $wallet, $betsAmount) {
                    foreach ($bets as $bet) {
                        $register = [
                            'lotto_id' => $bet->lotto_id,
                            'draw_id' => $bet->draw_id,
                            'draw' => $bet->draw,
                            'number' => $bet->number,
                            'name' => $bet->name,
                            'amount' => $bet->amount,
                            'date_bet' => $bet->date_bet,
                            'hour_bet' => $bet->hour_bet,
                            'user_id' => $userId,
                            'serial' => $serial,
                            'nticket' => $ticket,
                            'prize' => 0,
                            'award' => 0,
                        ];
                        Bets::create($register);
                    }
                    $lastBet = Bets::where('serial', $serial)->get();
                    $discount = $wallet->discount([
                        'amount' => $betsAmount->amountTotal,
                        'coin' => 'USD',
                        'concept' => 'Debit for bet',
                        'reference' => 'bet-' . $serial,
                        'status' => 2,
                        'module' => 'Bet',
                        'date_deposit' => NOW(),
                        'entity_sender' => 'Lottus-client',
                        'entity_receiver' => 'Lottus',
                        'type_operation' => 'Debit',
                        'note' => 'Bet',
                        'description' => 'Balance deduction for bet payment',
                        'serial' => $serial,
                        'ticket' => $ticket]);
                        if($discount) {
                            BetsTemp::where('user_id', $userId)->delete();
                            return response()->json(['success' => true, 'bet' => $lastBet, 'message' => 'Your bet has been successfully generated, under ticket number ' . $serial]);
                        }
                        return response()->json(['success' => false, 'bet' => $lastBet, 'message' =>'Error trying to place the bet, you may not have enough funds.']);
                    });
                }
            return response()->json([
                'success' => false,
                'message' =>  'The balance is not sufficient to place the bet.',
                'bet' => $bets,
                'amountBet' => $data->discount,
            ]);

        } catch (\Exception $error) {
            return response()->json(['success' => false, 'error' => $error->getMessage()]);
        }
    }


    public function ticket($table = 'Bets') {
        $now = Carbon::now('America/Caracas');
        if ($table == 'BetsCombination') {
            $num = BetsCombination::where('date_bet', $now->toDateString())
            ->orderBy('id', 'desc')
            ->first();
        } else {
            $num = Bets::where('date_bet', $now->toDateString())
            ->orderBy('id', 'desc')
            ->first();
        }
        $nticket = ($num && $num->nticket) ? $num->nticket + 1 : 1;
        return $nticket;
    }

    public function serial($table = 'Bets') {
        $now = Carbon::now('America/Caracas');
        $newSerial = rand(1000000, 9999999);
        if ($table == 'BetsCombination') {
            $num = BetsCombination::where('serial', $newSerial)
            ->orderBy('id', 'desc')
            ->first();
        } else {
            $num = Bets::where('serial', $newSerial)
            ->orderBy('id', 'desc')
            ->first();
        }
        if($num) {
            $this->serial();
        }
        return $newSerial;
    }

    public function removeNumber(Request $request): JsonResponse {
            $data = json_decode(json_encode($request->input()));
            if($data->type == 1) { //remove all bets
                $remove = BetsTemp::where('user_id', Auth::user()->id)->delete();
                if($remove) {
                    return response()->json([
                        'success' => true,
                        'message' =>  'The bet was successfully removed.'
                    ]);
                }
                return response()->json([
                    'success' => false,
                    'message' =>  'The bet was not removed; the data may not exist.'
                ]);
            } else {
                $remove = BetsTemp::where('id', $data->betId)->delete();
                if($remove) {
                    return response()->json([
                        'success' => true,
                        'message' =>  'The number ('.$data->number.' - '.$data->name.') was successfully removed from the bet.'
                    ]);
                }
                return response()->json([
                    'success' => false,
                    'message' =>  'The number was not removed from the bet; it may not exist in the bet list.'
                ]);
            }
        }


    public function removeLotteryAll(Request $request): JsonResponse {
        $remove = BetsTemp::where('lotto_id', $request->id)->delete();
        if($remove) {
            return response()->json([
                'success' => true,
                'message' =>  'The lottery was successfully removed from the bet.'
            ]);
        }
        return response()->json([
            'success' => false,
            'message' =>  'The lottery was not removed from the bet; it may not exist in the bet list.'
        ]);
    }

    /*------------Apuestas combinadas ------------*/
    public function addBetCombinationTemp(Request $request) : JsonResponse
    {
        $data = json_decode(json_encode($request->input()));
        try {
            $valueBet = 500;
            DB::transaction(function () use ($data, $valueBet) {

                $now = Carbon::now('America/Caracas');
                foreach ($data->drawBet as $value) {
                    $draw = Draw::find($value);

                    if (!$draw) {
                        throw new \Exception("Sorteo con ID {$value} no encontrado.");
                    }
                    foreach ($data->numberBet as $num) {
                        $ani = $this->fixNumber($num);
                        $numbers = Animal::where('number','=', $ani)->
                            where('lotto_id', $data->idLotteryBet)->first();


                        $register = [
                            'lotto_id' => $data->idLotteryBet,
                            'draw_id' => $draw->id,
                            'draw' => $draw->description,
                            'hour_draw' => $draw->hours,
                            'number' => $numbers->number,
                            'name' => $numbers->name,
                            'amount' => $valueBet,
                            'date_bet' => $now->toDateString(),
                            'hour_bet' => $now->toTimeString(),
                            'user_id' => Auth::user()->id
                        ];

                        $bets = BetsCombinationTemp::where('number', $ani)
                        ->where('lotto_id', $data->idLotteryBet)
                        ->where('draw_id', $draw->id)->first();
                        if($bets) {
                            $bets->update([
                                'amount' => $bets->amount + $valueBet,
                            ]);
                        } else {
                            BetsCombinationTemp::create($register);
                        }
                    }
                }

            });

            return response()->json(['success' => true]);

        } catch (\Exception $error) {
            return response()->json(['success' => false, 'error' => $error->getMessage()]);
        }
    }

    public function listBetsCombinationTemp(Request $request): JsonResponse
    {
        $type_lotto = $request->input('type');

        // Obtener las apuestas temporales del usuario actuales (con joins), sin usar groupBy para evitar el error "Expression #X is not in GROUP BY"
        // En vez de usar groupBy, simplemente seleccionamos por id de la tabla principal, que es único

        $rawLists = BetsCombinationTemp::where('bets_combination_temps.user_id', Auth::user()->id)
            ->join('animals AS A', function ($join) {
                $join->on('A.lotto_id', '=', 'bets_combination_temps.lotto_id')
                    ->whereRaw('CAST(A.number AS UNSIGNED) = bets_combination_temps.number');
            })
            ->join('lotteries AS L', 'bets_combination_temps.lotto_id', '=', 'L.id')
            ->select(
                'bets_combination_temps.id',
                'bets_combination_temps.lotto_id',
                'bets_combination_temps.draw_id',
                'bets_combination_temps.draw',
                'bets_combination_temps.hour_draw',
                'bets_combination_temps.number',
                'bets_combination_temps.name',
                'bets_combination_temps.amount',
                'bets_combination_temps.date_bet',
                'bets_combination_temps.hour_bet',
                'bets_combination_temps.user_id',
                'bets_combination_temps.created_at',
                'bets_combination_temps.updated_at',
                'A.id AS animal_db_id',
                'A.name AS animal_name',
                'A.color AS animal_color',
                'A.parity AS animal_parity',
                'A.image AS animal_image',
                'L.name AS lottery_name',
                'L.awards AS lottery_awards',
                'L.draw AS lottery_draw',
                'L.minimum_bet AS lottery_minimum_bet',
                'L.maximum_bet AS lottery_maximum_bet',
                'L.image AS lottery_image',
                'L.active AS lottery_active',
                'L.folder AS lottery_folder',
            )
            ->get();

        // Elimina duplicados basados en el id de la tabla principal
        $rawLists = $rawLists->unique('id')->values();

        $listsByLottery = $rawLists->groupBy('lottery_name')->toArray();

        // Filtrar los registros que estén dentro de la hora según su sorteo o draw
        $now = Carbon::now('America/Caracas');
        $currentDate = $now->format('Y-m-d');
        $currentTime = env('TIME_TO_DRAW') ? env('TIME_TO_DRAW') : $now->format('H:i:s');
        $timeOutBets = intval(env('TIME_TO_CLOSE_BET'));
        $hourCurrent = Carbon::createFromTimeString($currentTime)->addMinutes($timeOutBets)->format('H:i:s');

        foreach ($listsByLottery as $lotteryName => &$bets) {
            // Identificar los registros que serán excluidos
            $excludedBets = array_filter($bets, function ($bet) use ($currentDate, $hourCurrent) {
                if (
                    isset($bet['hour_draw'])
                    && isset($bet['date_bet'])
                ) {
                    // Si la fecha no es de hoy o la hora del sorteo ya pasó, será excluido
                    return !($bet['date_bet'] == $currentDate && $bet['hour_draw'] > $hourCurrent);
                }
                return true;
            });

            // Eliminar los registros excluidos de la tabla BetsCombinationTemp
            foreach ($excludedBets as $excludedBet) {
                if (isset($excludedBet['id'])) {
                    BetsCombinationTemp::where('id', $excludedBet['id'])->delete();
                }
            }

            // Mantener solo los registros válidos
            $bets = array_filter($bets, function ($bet) use ($currentDate, $hourCurrent) {
                if (
                    isset($bet['hour_draw'])
                    && isset($bet['date_bet'])
                ) {
                    return $bet['date_bet'] == $currentDate && $bet['hour_draw'] > $hourCurrent;
                }
                return false;
            });

            // Re-indexar para asegurar arrays limpios
            $bets = array_values($bets);

            // Finalmente, asegurarse de que no haya duplicados en la respuesta (doble control)
            $bets = collect($bets)->unique('id')->values()->all();

            $listsByLottery[$lotteryName] = $bets;
        }
        unset($bets);

        return response()->json($listsByLottery);
    }

    public function removeNumberCombination(Request $request): JsonResponse {
        $data = json_decode(json_encode($request->input()));
        if($data->type == 1) { //remove all bets
            $remove = BetsCombinationTemp::where('user_id', Auth::user()->id)->delete();
            if($remove) {
                return response()->json([
                    'success' => true,
                    'message' =>  'The bet was successfully removed.'
                ]);
            }
            return response()->json([
                'success' => false,
                'message' =>  'The bet was not removed; the data may not exist.'
            ]);
        } else {
            $remove = BetsCombinationTemp::where('id', $data->betId)->delete();
            if($remove) {
                return response()->json([
                    'success' => true,
                    'message' =>  'The number ('.$data->number.' - '.$data->name.') was successfully removed from the bet.'
                ]);
            }
            return response()->json([
                'success' => false,
                'message' =>  'The number was not removed from the bet; it may not exist in the bet list.'
            ]);
        }
    }


    public function removeLotteryAllCombination(Request $request): JsonResponse {
        $remove = BetsCombinationTemp::where('lotto_id', $request->id)->delete();
        if($remove) {
            return response()->json([
                'success' => true,
                'message' =>  'The lottery was successfully removed from the bet.'
            ]);
        }
        return response()->json([
            'success' => false,
            'message' =>  'The lottery was not removed from the bet; it may not exist in the bet list.'
        ]);
    }

    public function saveBetCombination(Request $request): JsonResponse
    {
        try {
            $lottoId = $request->input('lottoId') ?? null;
            $table = 'BetsCombination';
            $userId = Auth::user()->id;
            if ($lottoId !== null) {
                $bets = BetsCombinationTemp::where('user_id', $userId)
                    ->where('lotto_id', $lottoId)
                    ->get();
            } else {
                $bets = BetsCombinationTemp::where('user_id', $userId)->get();
            }

            $betsAmount = $this->config['AMOUNT_BETS_COMBINATION'];
            $wallet = new WalletController;

            // Usamos verifyBalance sin multiplicar por el número de loterías aún (solo 1 combination)
            $verifyBalance = $wallet->verifyBalance(['amount' => $betsAmount]);
            $verifyData = $verifyBalance->getData();

            // Agrupar los bets temp por lotto_id (lotería)
            $groupedByLotto = [];
            foreach ($bets as $bet) {
                $key = $bet->lotto_id;
                if (!isset($groupedByLotto[$key])) {
                    $groupedByLotto[$key] = [
                        'combination' => [],
                        'lotto_id' => $bet->lotto_id,
                        'lottery' => $bet->lottery ?? 'Quiniela-animalitos',
                        'amount' => 0,
                        'date_bet' => $bet->date_bet,
                        'hour_bet' => $bet->hour_bet,
                        'user_id' => $userId,
                    ];
                }
                $groupedByLotto[$key]['combination'][] = [
                    'draw_id'   => $bet->draw_id,
                    'name'      => $bet->name,
                    'number'    => $bet->number,
                    'draw'      => $bet->draw,
                    'hour_draw' => $bet->hour_draw,
                ];
            }

            $lotteryCount = count($groupedByLotto);

            if ($lotteryCount === 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'No bets found to save.',
                ]);
            }

            // Ahora calculamos el total requerido según cantidad de loterías
            $totalAmount = $betsAmount * $lotteryCount;

            // Revisar la lógica correcta del saldo:
            if (!$verifyData->success) {
                // Error en consulta de saldo, mostrar mensaje detallado
                return response()->json([
                    'success' => false,
                    'message' => $verifyData->message ?? 'Error verifying balance.',
                    'amountBet' => $verifyData->discount ?? 0,
                    'bet' => $bets,
                ]);
            }

            if ($verifyData->balanceCurrent < $totalAmount) {
                // No tiene suficiente saldo sumando todas las loterías
                return response()->json([
                    'success' => false,
                    'message' =>  'Your balance is insufficient. Total required for this bet: '.number_format($totalAmount, 2, '.', '').'. Available: '.number_format($verifyData->discount, 2, '.', ''),
                    'bet' => $bets,
                    'amountBet' => $verifyData->discount ?? 0,
                ]);
            }

            // Si pasa todas las validaciones anteriores, se permite apostar
            return \DB::transaction(function () use ($groupedByLotto, $userId, $wallet, $betsAmount, $lottoId, $table) {
                $lastBets = [];
                $serials = [];
                $tickets = [];

                // Generar base del serial para todas las jugadas de este grupo
                $rawSerialBase = $this->serial($table);
                $serialBase = 'CB-' . $rawSerialBase;

                $i = 1;
                foreach ($groupedByLotto as $lotto) {
                    // Serial: CB-xxxxx (si solo una), CB-xxxxx-1, CB-xxxxx-2, ...
                    $serial = $serialBase . ($i > 1 ? '-' . $i : '-1');
                    $ticket = $this->ticket($table);

                    $register = [
                        'lotto_id'    => $lotto['lotto_id'],
                        'lottery'     => $lotto['lottery'],
                        'combination' => json_encode($lotto['combination']),
                        'amount'      => $betsAmount,
                        'date_bet'    => $lotto['date_bet'],
                        'hour_bet'    => $lotto['hour_bet'],
                        'user_id'     => $userId,
                        'serial'      => $serial,
                        'nticket'     => $ticket,
                    ];
                    $created = BetsCombination::create($register);
                    $lastBets[] = $created;
                    $serials[] = $serial;
                    $tickets[] = $ticket;
                    $i++;
                }

                // Descontar el saldo total solo si la creación fue exitosa
                $globalSerial = implode('-', $serials);
                $globalTicket = implode('-', $tickets);

                $discount = $wallet->discount([
                    'amount'         => $betsAmount * count($groupedByLotto),
                    'coin'           => 'USD',
                    'concept'        => 'Debit for bet (combination - multi-lottery)',
                    'reference'      =>  $globalSerial,
                    'status'         => 2,
                    'module'         => 'BetCombination',
                    'date_deposit'   => NOW(),
                    'entity_sender'  => 'Lottus-client',
                    'entity_receiver'=> 'Lottus',
                    'type_operation' => 'Debit',
                    'note'           => 'Bet Combination (multi-lottery)',
                    'description'    => 'Balance deduction for bet combination payment',
                    'serial'         => $globalSerial,
                    'ticket'         => $globalTicket,
                ]);

                if ($discount) {
                    if ($lottoId !== null) {
                        BetsCombinationTemp::where('user_id', $userId)
                            ->where('lotto_id', $lottoId)
                            ->delete();
                    } else {
                        BetsCombinationTemp::where('user_id', $userId)->delete();
                    }
                    return response()->json([
                        'success' => true,
                        'bet' => $lastBets,
                        'serials' => $serials,
                        'tickets' => $tickets,
                        'message' => 'Your combination bets have been successfully generated: ' . implode(', ', $serials),
                    ]);
                }
                return response()->json([
                    'success' => false,
                    'bet' => $lastBets,
                    'message' =>'Error trying to place the bet, you may not have enough funds.',
                ]);
            });
        } catch (\Exception $error) {
            return response()->json(['success' => false, 'error' => $error->getMessage()]);
        }
    }
}
