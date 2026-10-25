<?php
namespace App\Http\Controllers\Roullete;
use Illuminate\Http\JsonResponse;
use App\Http\Requests\StoreUpdateBetsRequest;
use App\Services\BetBalancerService;
use App\Http\Controllers\Controller;
use App\Http\Controllers\NotificationsExternalController;
use App\Http\Controllers\Wallet\WalletController;
use App\Http\Controllers\Notification\NotificationsController;
use App\Http\Controllers\Operators\OperatorTransactionController;
use App\Http\Controllers\Roullete\MybetsController;
use App\Http\Controllers\Roullete\DrawsController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use App\Models\Bets;
use App\Models\BetsTemp;
use App\Models\BetsCombinationTemp;
use App\Models\BetsCombination;
use App\Models\Animal;
use App\Models\Draw;
use App\Models\LotteryConfigurationUser;
use App\Models\ConfigurationBetsCombination;
use Illuminate\Support\Facades\Auth;
use App\Traits\UtilsTrait;
use App\Models\Configuration;




class BetsController extends Controller
{
    use UtilsTrait;
    protected $configuration;

    public function __construct()
    {
        $configRows = Configuration::whereIn('action', [
            'AMOUNT_BETS_COMBINATION',
        ])->get();

        foreach ($configRows as $row) {
            $this->configuration[$row->action] = $row->value_numeric;
        }
        $userId = Auth::user()->id;
        $lotto = LotteryConfigurationUser::where('user_id', $userId)->get();
        foreach ($lotto as $key => $lot) {
            $this->ensureBetsCombinationConfigForUser($userId, $lot->lotteries_id);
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
                'bets_temps.operator_id',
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
            ->orderBy('bets_temps.draw_id', 'asc')
            ->orderByRaw('CAST(bets_temps.number AS UNSIGNED) asc')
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
        $notAcceptedNumbers = [];
        try {
            $operator = \App\Http\Controllers\Box\CashRegisterController::getActiveOperator(Auth::user());

            DB::transaction(function () use ($data, $balancer, &$notAcceptedNumbers, $operator) {
                $now = Carbon::now('America/Caracas');
                foreach ($data->drawBet as $value) {
                    $draw = Draw::find($value);

                    if (!$draw) {
                        throw new \Exception("Sorteo con ID {$value} no encontrado.");
                    }
                    foreach ($data->numberBet as $num) {
                        $ani = $this->fixNumber($num);
                        $numbers = Animal::where('number', '=', $ani)
                            ->where('lotto_id', $data->idLotteryBet)
                            ->first();

                        /* Balanceador */
                        $validation = $balancer->validateBet(
                            $data->idLotteryBet,
                            $draw->id,
                            $now->toDateString(),
                            $numbers->number,
                            floatVal($data->amountBet)
                        );

                        if (!$validation['allowed']) {
                            $notAcceptedNumbers[] = [
                                'number' => $numbers->number,
                                'name' => $numbers->name,
                                'message' => $validation['message'],
                                'draw' => $draw->description
                            ];
                            // No agregar la apuesta pero continuar con los demás números/sorteos
                            continue;
                        }

                        // Verificar monto máximo permitido según el balanceador
                        $montoSolicitado = floatVal($data->amountBet);
                        $montoMaximoPermitido = isset($validation['amount_available']) ? floatVal($validation['amount_available']) : $montoSolicitado;

                        // Si no hay disponibilidad (<= 0), no registrar y mostrar mensaje
                        if ($montoMaximoPermitido <= 0) {
                            $notAcceptedNumbers[] = [
                                'number' => $numbers->number,
                                'name' => $numbers->name,
                                'message' => "No fue registrado porque falta de disponibilidad de apuesta.",
                                'draw' => $draw->description
                            ];
                            continue;
                        }

                        // Si el monto solicitado es mayor que el máximo permitido, solo registrar el máximo permitido (sin mensaje)
                        $montoARegistrar = ($montoMaximoPermitido < $montoSolicitado) ? $montoMaximoPermitido : $montoSolicitado;

                        $register = [
                            'lotto_id' => $data->idLotteryBet,
                            'draw_id' => $draw->id,
                            'draw' => $draw->description,
                            'hour_draw' => $draw->hours,
                            'number' => $numbers->number,
                            'name' => $numbers->name,
                            'amount' => $montoARegistrar,
                            'date_bet' => $now->toDateString(),
                            'hour_bet' => $now->toTimeString(),
                            'user_id' => Auth::user()->id,
                            'operator_id' => $operator->id
                        ];

                        $bets = BetsTemp::where('number', $ani)
                            ->where('lotto_id', $data->idLotteryBet)
                            ->where('draw_id', $draw->id)->first();

                        if ($bets) {
                            $bets->update([
                                'amount' => $bets->amount + $montoARegistrar,
                            ]);
                        } else {
                            BetsTemp::create($register);
                        }
                    }
                }
            });

            return response()->json(['success' => true, 'notAcceptedNumbers' => $notAcceptedNumbers]);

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

            // Solo obtenemos las columnas que realmente se utilizan
            $betsTemp = BetsTemp::where('user_id', $userId)
                        ->select(
                            'id', 'lotto_id', 'draw_id', 'draw', 'number', 'name', 'amount', 'date_bet', 'hour_bet'
                        )->get();

            // Calcular el monto total de todas las apuestas (ya solicitado a la BD en la consulta previa)
            $betsAmount = $betsTemp->sum('amount');
            $wallet = new WalletController;
            $verifyBalance = $wallet->verifyBalance(['amount' => $betsAmount]);
            $data = $verifyBalance->getData();

            // Agrupar apuestas por lotería (lotto_id)
            $betsByLottery = $betsTemp->groupBy('lotto_id');

            return DB::transaction(function () use ($betsByLottery, $userId, $wallet, $betsTemp, $betsAmount) {
                $allLastBets = [];
                $allTicketsData = [];
                $totalAmount = 0;

                // Pre-generamos todos los tickets y serials para evitar múltiples consultas y colisiones
                $ticketsSerials = [];
                foreach ($betsByLottery as $lottoId => $betsGroup) {
                    $ticketsSerials[$lottoId] = [
                        'ticket' => $this->ticket('Bets'),
                        'serial' => $this->serial('Bets'),
                        'amount' => $betsGroup->sum('amount')
                    ];
                }

                // Construcción de todos los registros para el insert masivo
                $now = now();
                $allRegisters = [];
                foreach ($betsByLottery as $lottoId => $betsGroup) {
                    $ticket = $ticketsSerials[$lottoId]['ticket'];
                    $serial = $ticketsSerials[$lottoId]['serial'];
                    $lottoAmount = $ticketsSerials[$lottoId]['amount'];
                    $totalAmount += $lottoAmount;

                    foreach ($betsGroup as $bet) {
                        $allRegisters[] = [
                            'lotto_id'   => $bet->lotto_id,
                            'draw_id'    => $bet->draw_id,
                            'draw'       => $bet->draw,
                            'number'     => $bet->number,
                            'name'       => $bet->name,
                            'amount'     => $bet->amount,
                            'date_bet'   => $bet->date_bet,
                            'hour_bet'   => $bet->hour_bet,
                            'user_id'    => $userId,
                            'serial'     => $serial,
                            'nticket'    => $ticket,
                            'prize'      => 0,
                            'award'      => 0,
                            'created_at' => $now,
                            'updated_at' => $now
                        ];
                    }

                    $allTicketsData[] = [
                        'serial' => $serial,
                        'ticket' => $ticket,
                        'amount' => $lottoAmount,
                        'lotto_id' => $lottoId,
                    ];
                }

                // Insert masivo (optimiza dramáticamente los tiempos frente a inserto individual por foreach)
                if (!empty($allRegisters)) {
                    Bets::insert($allRegisters);
                }

                // Recuperamos las apuestas insertadas por seriales generados, optimizado con whereIn
                $serials = array_column($allTicketsData, 'serial');
                $lastBetsGrouped = Bets::whereIn('serial', $serials)->get()->groupBy('serial');
                foreach ($serials as $serial) {
                    $allLastBets[] = $lastBetsGrouped->get($serial, collect());
                }

                // Realizar un solo descuento por el monto total apostado
                $serialMain = $allTicketsData[0]['serial'] ?? null;
                $ticketMain = $allTicketsData[0]['ticket'] ?? null;

                $discount = $wallet->discount([
                    'amount' => $betsAmount,
                    'coin' => $this->formatAmount('', Auth::user()->language),
                    'concept' => 'Debit for bet',
                    'reference' => 'bet-' . ($serialMain ?? ''),
                    'status' => 2,
                    'module' => 'Bet',
                    'date_deposit' => NOW(),
                    'entity_sender' => 'Lottus-client',
                    'entity_receiver' => 'Lottus',
                    'type_operation' => 'Debit',
                    'note' => 'Bet',
                    'description' => 'Balance deduction for bet payment',
                    'serial' => $serialMain,
                    'ticket' => $ticketMain
                ]);

                $language = Auth::user()->language;
                if($discount) {
                    BetsTemp::where('user_id', $userId)->delete();

                    $ticketPrint = [];
                    $viewTicket = new MybetsController;
                    $notification = new NotificationsController;

                    // Instanciamos controllers pesados solo una vez
                    $registerTransaction = new OperatorTransactionController;
                    $notifyTelegram = new NotificationsExternalController;

                    foreach ($allTicketsData as $ticketData) {

                        $ticketPrint[] = $viewTicket->viewTicket2((string) $ticketData['serial']);

                        $notify = [
                            'user_id' => $userId,
                            'type' => 'success',
                            'title' => 'Bet generated',
                            'description' => 'Your bet has been successfully generated, under ticket number #' . $ticketData['serial'],
                            'image_url' => '',
                            'action_url' => '',
                        ];
                        $notification->createNotification($notify);

                        // Registrar transacción de operador individual por cada ticket
                        $transactionData = [
                            'type'             => 'sale',
                            'payment_method'   => 'cash',
                            'ticket_code'      => (string) $ticketData['serial'],
                            'amount'           => (float) $ticketData['amount'],
                            'description'      => 'Littler animals (Simple Bets)',
                        ];
                        $registerTransaction->addSaleOperator($transactionData, Auth::user());


                        // $message = [
                        //     'type' => 'bets',
                        //     'type_bets' => 'Animalitos (Apuestas simples)',
                        //     'amount' => $this->formatAmount($ticketData['amount'], $language),
                        //     'serial' => $ticketData['serial']];
                        // $notifyTelegram->sendAlertTelegram($message);
                    }

                    return response()->json([
                        'success' => true,
                        'bets' => $allLastBets,
                        'tickets' => $allTicketsData,
                        'ticketsPrint' => $ticketPrint,
                        'message' => 'Your bets have been successfully generated.',
                        'save_sale' => 'Registered Sale'
                    ]);
                }
                return response()->json([
                    'success' => false,
                    'bets' => $allLastBets,
                    'message' =>'Error trying to place the bet, you may not have enough funds.'
                ]);
            });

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
            $operator = \App\Http\Controllers\Box\CashRegisterController::getActiveOperator(Auth::user());
            DB::transaction(function () use ($data, $valueBet, $operator) {
 $drawsIds = [];
            if ($data->addToAllDraws) {
                $listDraws = new DrawsController;
                $response = $listDraws->listActiveDrawsInt($data->idLotteryBet, 6, 'Desc');
                $responseData = $response->getData(true);

                if (!isset($responseData['draws']) || !is_array($responseData['draws'])) {
                    throw new \Exception("Error: 'draws' field missing or invalid in response.");
                }


                foreach ($responseData['draws'] as $draw) {
                    if (isset($draw['id'])) {
                        $drawsIds[] = $draw['id'];
                    } elseif (is_object($draw) && isset($draw->id)) {
                        $drawsIds[] = $draw->id;
                    }
                }
                $drawsIds = collect($drawsIds);
            } else {
                $drawsIds = [$data->drawBet[0]];
            }

                $now = Carbon::now('America/Caracas');
                /**Eliminamos las apuestas temporales del sorteo anterior*/
                $removeBetsCombination = BetsCombinationTemp::where('lotto_id', $data->idLotteryBet)
                                ->whereIn('draw_id', $drawsIds);
                if($removeBetsCombination) {
                    $removeBetsCombination->delete();
                }

                /**Fin eliminación de apuestas temporales del sorteo anterior*/
                foreach ($drawsIds as $value) {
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
                            'user_id' => Auth::user()->id,
                            'operator_id' => $operator->id
                        ];

                        $bets = BetsCombinationTemp::where('number', $ani)
                        ->where('lotto_id', $data->idLotteryBet)
                        ->where('draw_id', $draw->id)->first();
                        if($bets) {
                            $bets->update([
                                'amount' => $bets->amount + $valueBet,
                            ]);
                        } else {
                            if($removeBetsCombination) {
                                BetsCombinationTemp::create($register);
                            } else {
                                return response()->json(['success' => false, 'message' => 'The number ('.$ani.' - '.$numbers->name.') is already in the bet.']);
                            }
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
                'bets_combination_temps.operator_id',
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
            ->orderBy('draw_id', 'ASC')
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


        // Aplanamos todas las loterías en una sola colección y calculamos los conteos
        $counts = collect($listsByLottery)
            ->collapse()
            ->groupBy(function ($bet) {
                return $bet['lotto_id'] . '-' . $bet['draw_id'];
            })
            ->map(function ($group) {
                return $group->count();
            })
            ->toArray();

        $factorTotal = array_reduce($counts, function ($carry, $item) {
            return $carry * $item;
        }, 1);

        $listLottery = BetsCombination::select('lotto_id')->distinct()->get();

        $totalAnimals = Animal::where('lotto_id', $type_lotto)->get()->count();

        $baseAmountDefault = $betsAmount = $this->configuration['AMOUNT_BETS_COMBINATION'];
        $baseAmount = match ($totalAnimals) {
            57      => 0.15,
            77      => 0.1,
            101     => 0.05,
            default => $baseAmountDefault,
        };

        foreach ($listLottery as $key => $value) {
            $listsByLotteryResponse['accumulated_prize'][$value->lotto_id] = (float)$this->accumulatedPrize($value->lotto_id);
        }


        $rateBCV = $this->rateBcv();
        $listsByLotteryResponse['list_lottery'] = $listLottery;
        $listsByLotteryResponse['accumulated_counts'] = $counts;
        $listsByLotteryResponse['factor'] = $factorTotal;
        $listsByLotteryResponse['base_amount'] = (float) $baseAmount;
        $listsByLotteryResponse['total_bets'] = ($baseAmount * $factorTotal) ?? 0;
        $listsByLotteryResponse['plays'] = $listsByLottery;
        $listsByLotteryResponse['bets_amount_min'] = (float) floor($this->config(['AMOUNT_MIN_COMBINATION_BET'])->value_numeric * $rateBCV);

        return response()->json($listsByLotteryResponse);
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

            $betsAmount = $this->configuration['AMOUNT_BETS_COMBINATION'];
            $wallet = new WalletController;

            // Agrupar los bets temp por lotto_id y luego por draw_id para aplicar el factor producto
            $groupedByLotto = [];
            $totalRequiredAmount = 0;

            foreach ($bets as $bet) {
                $lottoKey = $bet->lotto_id;
                $drawKey = $bet->draw_id;

                if (!isset($groupedByLotto[$lottoKey])) {
                    $groupedByLotto[$lottoKey] = [
                        'draws' => [],
                        'lotto_id' => $bet->lotto_id,
                        'lottery' => $bet->lottery ?? 'La combinación de oro',
                        'date_bet' => $bet->date_bet,
                        'hour_bet' => $bet->hour_bet,
                        'user_id' => $userId,
                    ];
                }
                if (!isset($groupedByLotto[$lottoKey]['draws'][$drawKey])) {
                    $groupedByLotto[$lottoKey]['draws'][$drawKey] = [];
                }
                $groupedByLotto[$lottoKey]['draws'][$drawKey][] = [
                    'draw_id'   => $bet->draw_id,
                    'name'      => $bet->name,
                    'number'    => $bet->number,
                    'draw'      => $bet->draw,
                    'hour_draw' => $bet->hour_draw,
                ];
            }

            // Ahora, para cada lotto_id, calcular el producto de la cantidad de registros en cada draw_id
            $finalGroupedBets = [];
            foreach ($groupedByLotto as $lottoKey => $lottoData) {
                // Calcular el producto de las cantidades por draw_id
                $draws = $lottoData['draws'];
                $factorProducto = 1;
                $combinationAll = [];

                foreach ($draws as $drawGroup) {
                    $count = count($drawGroup);
                    $factorProducto *= $count > 0 ? $count : 1;
                    foreach ($drawGroup as $comb) {
                        $combinationAll[] = $comb;
                    }
                }

                // $amountToSave = $factorProducto * $this->config(['AMOUNT_BETS_COMBINATION'])->value_numeric;
                $totalAnimals = Animal::where('lotto_id', $lottoKey)->get()->count();
                $baseAmountDefault = $this->config(['AMOUNT_BETS_COMBINATION'])->value_numeric;
                $baseAmount = match ($totalAnimals) {
                    57      => 0.15,
                    77      => 0.1,
                    101     => 0.05,
                    default => $baseAmountDefault,
                };

                $amountToSave = $factorProducto * $baseAmount;

                $finalGroupedBets[$lottoKey] = [
                    'combination' => $combinationAll,
                    'lotto_id'    => $lottoKey,
                    'lottery'     => $lottoData['lottery'],
                    'amount'      => $amountToSave,
                    'date_bet'    => $lottoData['date_bet'],
                    'hour_bet'    => $lottoData['hour_bet'],
                    'user_id'     => $userId,
                ];

                $totalRequiredAmount += $amountToSave;
            }

            $lotteryCount = count($finalGroupedBets);

            if ($lotteryCount === 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'No bets found to save.',
                ]);
            }

            return \DB::transaction(function () use ($finalGroupedBets, $userId, $wallet, $totalRequiredAmount, $lottoId, $table) {
                $lastBets = [];
                $serials = [];
                $tickets = [];

                $rawSerialBase = $this->serial($table);
                $serialBase = 'CB-' . $rawSerialBase;
                $i = 1;

                $cbc = ConfigurationBetsCombination::where('lotto_id', $finalGroupedBets[array_key_first($finalGroupedBets)]['lotto_id'])->first();

                foreach ($finalGroupedBets as $lotto) {
                    $serial = $serialBase . ($i > 1 ? '-' . $i : '-1');
                    $ticket = $this->ticket($table);

                    $register = [
                        'lotto_id'    => $lotto['lotto_id'],
                        'lottery'     => $lotto['lottery'],
                        'combination' => json_encode($lotto['combination']),
                        'amount'      => $lotto['amount'],
                        'date_bet'    => $lotto['date_bet'],
                        'hour_bet'    => $lotto['hour_bet'],
                        'user_id'     => $userId,
                        'serial'      => $serial,
                        'nticket'     => $ticket,
                        'base_amount_factor'     => $cbc->base_amount_factor,
                    ];
                    $created = BetsCombination::create($register);
                    $lastBets[] = $created;
                    $serials[] = $serial;
                    $tickets[] = $ticket;
                    $i++;
                }

                $globalSerial = implode('-', $serials);
                $globalTicket = implode('-', $tickets);

                $discount = $wallet->discount([
                    'amount'         => $totalRequiredAmount,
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
                    $notify = [
                        'user_id' => $userId,
                        'type' => 'success',
                        'title' => 'Bet generated',
                        // Avoid array to string conversion error
                        'description' => 'Your combination bets have been successfully generated #' . (is_array($tickets) ? implode(', ', $tickets) : $tickets),
                        'image_url' => '',
                        'action_url' => '',
                    ];
                    $notification = new NotificationsController;
                    $notification->createNotification($notify);

                    // IMPORTANT: Use a string serial, not array
                    $registerTransaction = new OperatorTransactionController;
                    $transactionData = [
                        'type'             => 'sale',
                        'payment_method'   => 'cash',
                        'ticket_code'      => is_array($serials) ? implode(',', $serials) : (string) $serials,
                        'amount'           => (float) $totalRequiredAmount,
                        'description'      => 'Littler animals (Combined Bets)',
                    ];
                    $saveSale = $registerTransaction->addSaleOperator($transactionData, Auth::user());


                    $language = Auth::user()->language;
                    // $message = [
                    //     'type' => 'bets',
                    //     'type_bets' => 'Animalitos (Apuesta combinada)',
                    //     'amount' => $this->formatAmount($totalRequiredAmount, $language),
                    //     'serial' => $serials[0]];
                    //     $notifyTelegram = new NotificationsExternalController;
                    //     $notifyTelegram->sendAlertTelegram($message);

                    $viewTicket = new MybetsController;
                    $ticketPrint[] = $viewTicket->viewTicket2((string) $serials[0]);

                    return response()->json([
                        'success' => true,
                        'bet' => $lastBets,
                        'serials' => $serials,
                        'tickets' => $tickets,
                        'ticketsPrint' => $ticketPrint,
                        'save_sale' => $saveSale ? 'Registered Sale' : 'Unregistered Sale',
                        'message' => 'Your combination bets have been successfully generated: ' . (is_array($serials) ? implode(', ', $serials) : $serials),
                    ]);
                }
                return response()->json([
                    'success' => false,
                    'bet' => $lastBets,
                    'message' =>'Error trying to place the bet, you may not have enough funds.',
                ]);
            });
        } catch (\Exception $error) {
            // Check for "Array to string conversion" and return specific error format
            if (strpos($error->getMessage(), 'Array to string conversion') !== false) {
                return response()->json([
                    'success' => false,
                    'error' => 'Array to string conversion'
                ]);
            }
            return response()->json(['success' => false, 'error' => $error->getMessage()]);
        }
    }

    /**
     * Marca un ticket como pagado.
     * Espera recibir 'serial' del ticket como parámetro en la request.
     */
    public function payTicket(Request $request): JsonResponse
    {
        $serial = $request->input('serial');

        if (!$serial) {
            return response()->json([
                'success' => false,
                'message' => 'Serial number not provided.',
            ]);
        }

        // Determinar si el serial corresponde a combinación (prefijo CB-)
        $isCombination = (stripos($serial, 'CB-') === 0);

        // Seleccionar el modelo adecuado
        $model = $isCombination ? \App\Models\BetsCombination::class : \App\Models\Bets::class;

        // Obtener todas las jugadas ganadoras y no pagadas de este ticket
        $winningBets = $model::where('serial', $serial)
            ->where('prize', 1)
            ->where('paid', 0)
            ->get();

        $myBets = $model::where('serial', $serial);

        if ($winningBets->isEmpty()) {
            // Revisar si existen ganadoras pero ya pagadas
            $alreadyPaid = $model::where('serial', $serial)->where('prize', 1)->where('paid', 1)->exists();
            if ($alreadyPaid) {
                return response()->json([
                    'success' => false,
                    'message' => 'The ticket has already been credited.',
                ]);
            }

            // Revisar si existen jugadas del ticket pero ninguna es ganadora
            $existsTicket = $model::where('serial', $serial)->exists();
            if ($existsTicket) {
                return response()->json([
                    'success' => false,
                    'message' => 'You can only credit winning tickets.',
                ]);
            }

            // Si ni siquiera existe el ticket
            return response()->json([
                'success' => false,
                'message' => 'Ticket not found.',
            ]);
        }

        // Calcular el monto total a pagar por todas las jugadas ganadoras no pagadas
        $totalAward = $winningBets->sum('award');
        $totalAmount = $myBets->sum('amount');

        // Actualizar todos los registros encontrados como pagados
        foreach ($winningBets as $bet) {
            $bet->paid = 1;
            $bet->updated_at = now();
            $bet->save();
        }

        $registerTransaction = new OperatorTransactionController;
        $description = $isCombination ? 'Littler animals (Combined Bets)' : 'Littler animals (Simple Bets)';
        $descriptionES = $isCombination ? 'Animalitos (Apuesta combinada)' : 'Animalitos (Apuesta simple)';
        $transactionData = [
            'type'             => 'payout',
            'payment_method'   => 'cash',
            'ticket_code'      => (string) $serial,
            'amount'           => $totalAward,
            'description'      => $description,
        ];
        $registerTransaction->addSaleOperator($transactionData, Auth::user());

        $language = Auth::user()->language;
        $message = [
            'type' => 'pay',
            'type_bets' => $descriptionES,
            'amount' => $this->formatAmount($totalAmount, $language),
            'award' => $this->formatAmount($totalAward, $language),
            'serial' => $serial];
            $notifyTelegram = new NotificationsExternalController;
            $notifyTelegram->sendAlertTelegram($message);

        return response()->json([
            'success' => true,
            'message' => 'Ticket successfully paid for the amount of',
            'amount' => $this->formatAmount($totalAward, Auth::user()->language),
        ]);
    }

    /**
     * Cancela un ticket si aplica.
     * Espera recibir 'serial' del ticket como parámetro en la request.
     */
    public function cancelBet(Request $request): JsonResponse
    {
        $serial = $request->input('serial');

        if (!$serial) {
            return response()->json([
                'success' => false,
                'message' => 'Serial no proporcionado.',
            ]);
        }

        // Determinar si el serial corresponde a combinación (prefijo CB-)
        $isCombination = (stripos($serial, 'CB-') === 0);

        // Seleccionar el modelo adecuado
        $model = $isCombination ? \App\Models\BetsCombination::class : \App\Models\Bets::class;

        // Buscar todas las jugadas asociadas al ticket/serial
        $bets = $model::where('serial', $serial)->get();

        if ($bets->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => 'Ticket no encontrado.',
            ]);
        }

        // No permitir cancelar si alguno de los números está pagado o alguno es ganador
        if ($bets->where('paid', 1)->count() > 0) {
            return response()->json([
                'success' => false,
                'message' => 'No se puede cancelar: ticket ya fue pagado.',
            ]);
        }

        if ($bets->where('prize', 1)->count() > 0) {
            return response()->json([
                'success' => false,
                'message' => 'No se puede cancelar: ticket es ganador.',
            ]);
        }

        // Cambiar el campo 'prize' a 2 (cancelado) en todas las jugadas del ticket y actualizar 'updated_at'
        $amountTotal = 0;
        foreach ($bets as $bet) {
            $amountTotal += $bet->amount;
            $bet->prize = 2;
            $bet->updated_at = now();
            $bet->save();
        }

        $serial = $bets[0]['serial'];
        $description = $isCombination ? 'Littler animals (Combined Bets)' : 'Littler animals (Simple Bets)';

        $registerTransaction = new OperatorTransactionController;
        $transactionData = [
            'type'             => 'canceled',
            'payment_method'   => 'cash',
            'ticket_code'      => (string) $bets[0]['serial'],
            'amount'           =>  $amountTotal,
            'description'      => $description,
        ];
        $registerTransaction->addSaleOperator($transactionData, Auth::user());

        return response()->json([
            'success' => true,
            'message' => 'Ticket cancelado correctamente.',
        ]);
    }

    /**
     * Verifica si el usuario ya posee un registro en configuration_bets_combination para el lotto_id dado.
     * Si no lo posee, crea un registro con los valores por defecto basados en la migración.
     *
     * @param int $userId
     * @param int $lottoId
     * @return void
     */
    protected function ensureBetsCombinationConfigForUser($userId, $lottoId)
    {
        // Se asume que existe un modelo ConfigurationBetsCombination correspondiente a la tabla.
        $countNumbers = \DB::table('animals')
            ->where('lotto_id', $lottoId)
            ->count();

        $baseAmountDefault = $betsAmount = $this->configuration['AMOUNT_BETS_COMBINATION'];

        $baseAmount = match ($countNumbers) {
            57      => 0.15,
            77      => 0.1,
            101     => 0.05,
            default => (float)$baseAmountDefault,
        };

        $exists = \DB::table('configuration_bets_combination')
            ->where('user_id', $userId)
            ->where('lotto_id', $lottoId)
            ->exists();

        if (!$exists) {
            \DB::table('configuration_bets_combination')->insert([
                'user_id'              => $userId,
                'lotto_id'             => $lottoId,
                'base_amount_factor'    => $baseAmount ?? 0.25,   // por defecto (ver migración)
                'amount_award_base'     => 50,     // por defecto
                'percentage_home'       => 10,     // por defecto
                'percentage4'           => 0,      // por defecto
                'percentage5'           => 30,     // por defecto
                'percentage6'           => 60,     // por defecto
                'active'                => 1,      // por defecto
                'numbers'               => $countNumbers ?? 38,      // por defecto
                'note'                  => null,      // por defecto
                'created_at'            => now(),
                'updated_at'            => now(),
            ]);
        }
    }


}
