<?php

namespace App\Http\Controllers\Triples;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Operators\OperatorTransactionController;
use App\Http\Controllers\NotificationsExternalController;
use App\Models\TripleLottery;
use App\Models\TripleLotteryUser;
use App\Models\TripleTicket;
use App\Models\TripleBet;
use App\Models\TripleResult;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Traits\UtilsTrait;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;

class TripleLotteryController extends Controller
{
    use UtilsTrait;
    /**
     * Obtener todas las loterías con sus sorteos.
     */

    /**
     * Verifica si el usuario posee información en la tabla TripleLotteryUser.
     * Si no posee, clona la información de TripleLottery para ese usuario.
     *
     * @param int|null $userId
     * @return void
     */
    public function syncUserLotteries()
    {
        $user = Auth::user();
        $userId = $user ? $user->id : null;
        if (!$userId) {
            return response()->json(['error' => 'Usuario no autenticado'], 401);
        }

        $userHasLotteries = TripleLotteryUser::where('user_id', $userId)->exists();

        if (!$userHasLotteries) {
            $lotteries = TripleLottery::where('is_active', true)->get();
            $insertData = [];

            foreach ($lotteries as $lottery) {
                $insertData[] = [
                    'user_id'     => $userId,
                    'triple_lottery_id'   => $lottery->id,
                    'name'        => $lottery->name,
                    'is_active'   => $lottery->is_active,
                    'logo'        => $lottery->logo,
                    'minimum_bet' => $lottery->minimum_bet,
                    'maximum_bet' => $lottery->maximum_bet,
                    'awards_triple'       => $lottery->awards_triple,
                    'awards_terminal'       => $lottery->awards_terminal,
                    'awards_termina_aprox'       => $lottery->awards_termina_aprox,
                    'created_at'  => now(),
                    'updated_at'  => now(),
                ];
            }

            if (!empty($insertData)) {
                TripleLotteryUser::insert($insertData);
            }
        }

        return true;
    }

    public function index()
    {
        $this->syncUserLotteries();
        $now = now()->setTimezone('America/Caracas');
        $horaLimite = $now->copy()->addMinutes(10)->format('H:i:s');

        if ($horaLimite > '23:30:00') {
            $horaLimite = '23:30:00';
        }

        $user = Auth::user();
        $userId = $user ? $user->id : null;

        // Obtén las loterías gestionadas por el usuario, JOIN directo para evitar múltiples consultas
        $userLotteries = TripleLotteryUser::where('user_id', $userId)
            ->leftJoin('triple_lotteries as tl', 'triple_lotteries_user.name', '=', 'tl.name')
            ->select(
                'triple_lotteries_user.id as user_lottery_id',
                'triple_lotteries_user.triple_lottery_id',
                'triple_lotteries_user.user_id',
                'triple_lotteries_user.name',
                'triple_lotteries_user.is_active',
                'tl.id as lottery_id',
                'tl.logo',
                'tl.minimum_bet',
                'tl.maximum_bet',
                'tl.awards_triple',
                'tl.awards_terminal',
                'tl.awards_termina_aprox'
            )
            ->get();

        if ($userLotteries->isEmpty()) {
            $lotteries = collect();
        } else {
            // Consigue IDs de lotería directamente del resultado del JOIN
            $lotteryIds = $userLotteries->pluck('lottery_id')->filter()->unique()->values()->toArray();

            // Pre-carga TODOS los sorteos de esas loterías en UNA sola consulta y los agrupa por triple_lottery_id
            $raffles = \App\Models\TripleRaffle::select(
                    'id',
                    'triple_lottery_id',
                    'draw',
                    'draw_time',
                    'is_active'
                )
                ->whereIn('triple_lottery_id', $lotteryIds)
                ->where('is_active', true)
                ->where('draw_time', '>', $horaLimite)
                ->orderBy('draw_time')
                ->get()
                ->groupBy('triple_lottery_id');

            // Mapea las loterías del usuario y une los datos y sorteos
            $lotteries = $userLotteries->map(function ($userLottery) use ($raffles) {
                $lotteryId = $userLottery->lottery_id;

                return [
                    'id' => $userLottery->user_lottery_id,
                    'triple_lottery_id' => $userLottery->triple_lottery_id,
                    'name' => $userLottery->name,
                    'is_active' => $userLottery->is_active,
                    'logo' => $userLottery->logo,
                    'minimum_bet' => $userLottery->minimum_bet,
                    'maximum_bet' => $userLottery->maximum_bet,
                    'awards_triple' => $userLottery->awards_triple,
                    'awards_terminal' => $userLottery->awards_terminal,
                    'awards_termina_aprox' => $userLottery->awards_termina_aprox,
                    'raffles' => $lotteryId && $raffles->has($lotteryId) ? $raffles->get($lotteryId)->values() : [],
                ];
            })->filter(function ($lottery) {
                // Solo mostrar las loterías del usuario que tengan sorteos activos actualmente disponibles
                return !empty($lottery['raffles']);
            })->values();
        }

        return response()->json($lotteries);
    }


    /**
     * Obtener resumen de ventas del día y tickets agrupados por lotería (Solo del usuario autenticado).
     */
    public function getDailySummary(Request $request)
    {
        $userId = $request->user()->id;

        // Verificar si existe una caja abierta para el usuario actualmente
        $openCashRegister = \App\Models\CashRegister::where('user_id', $userId)
            ->where('status', 'open')
            ->orderByDesc('opened_at')
            ->first();

        if (!$openCashRegister) {
            return response()->json([
                'grand_total' => 0,
                'daily_summary' => [],
                'tickets_by_lottery' => [],
                'message' => 'No hay caja abierta. Solo puedes ver el reporte cuando la caja está abierta.'
            ]);
        }

        $openAt = $openCashRegister->opened_at;
        // Si la caja fue abierta hoy, limitar a partir de ese momento; si tiene cierre, respetar ese "rango"
        $closeAt = $openCashRegister->closed_at ?? now();

        // Cargar los tickets del usuario SOLO dentro del periodo de caja abierta
        $tickets = \App\Models\TripleTicket::where('user_id', $userId)
            ->where('created_at', '>=', $openAt)
            ->where('created_at', '<=', $closeAt)
            ->where('status', '!=', 'cancelled')
            ->with(['bets.raffle.lottery'])
            ->get();

        $dailySummary = [];
        $ticketsByLottery = [];
        $grandTotal = 0;

        foreach ($tickets as $ticket) {
            $betsGroupedByLottery = [];

            foreach ($ticket->bets as $bet) {
                $raffle = $bet->raffle;
                $lotteryName = $raffle && $raffle->lottery ? $raffle->lottery->name : 'Otra';
                $drawTime = $raffle ? $raffle->draw_time : 'N/A';
                $amount = (float)$bet->amount;

                $grandTotal += $amount;

                $betArray = $bet->toArray();
                $betArray['lottery_name'] = $lotteryName;
                $betArray['draw_time'] = $drawTime;
                $betArray['draw'] = $raffle ? $raffle->draw : null;

                $betsGroupedByLottery[$lotteryName][] = $betArray;

                // Acumular Totales para Daily Summary
                if (!isset($dailySummary[$lotteryName])) {
                    $dailySummary[$lotteryName] = [
                        'lottery_name' => $lotteryName,
                        'total_amount' => 0,
                        'raffles' => [],
                    ];
                }

                $dailySummary[$lotteryName]['total_amount'] += $amount;

                if (!isset($dailySummary[$lotteryName]['raffles'][$drawTime])) {
                    $dailySummary[$lotteryName]['raffles'][$drawTime] = 0;
                }
                $dailySummary[$lotteryName]['raffles'][$drawTime] += $amount;
            }

            // Asignar el ticket en tickets_by_lottery CONTENIENDO SOLO LAS APUESTAS DE ESA LOTERÍA
            $ticketBase = $ticket->toArray();

            foreach ($betsGroupedByLottery as $lotteryName => $betsForThisLottery) {
                if (!isset($ticketsByLottery[$lotteryName])) {
                    $ticketsByLottery[$lotteryName] = [];
                }

                $ticketForLottery = $ticketBase;
                $ticketForLottery['bets'] = $betsForThisLottery;

                $ticketsByLottery[$lotteryName][] = $ticketForLottery;
            }
        }

        // Formatear array de sorteos
        $formattedSummary = array_map(function ($item) {
            $rafflesArray = [];
            foreach ($item['raffles'] as $time => $tot) {
                $rafflesArray[] = [
                    'draw_time' => $time,
                    'total_amount' => $tot,
                ];
            }
            $item['raffles'] = $rafflesArray;
            return $item;
        }, array_values($dailySummary));

        return response()->json([
            'grand_total' => $grandTotal,
            'daily_summary' => $formattedSummary,
            'tickets_by_lottery' => $ticketsByLottery,
        ]);
    }


    /**
     * Crear un nuevo ticket de lotería con código numérico secuencial.
     */
    public function storeTicket(Request $request)
    {
        $request->validate([
            'bets' => 'required|array|min:1',
            'bets.*.triple_raffle_id' => 'required|exists:triple_raffles,id',
            'bets.*.triple_lottery_id' => 'required|exists:triple_lotteries,id',
            'bets.*.bet_type' => 'required|in:triple,terminal',
            'bets.*.number' => 'required|string',
            'bets.*.amount' => 'required|numeric|min:0.01',
        ]);

        $userId = $request->user()->id;

        DB::beginTransaction();
        try {
            $lastTicketCode = TripleTicket::max('ticket_code');

            if (!$lastTicketCode || !is_numeric($lastTicketCode)) {
                $nextCode = 100001;
            } else {
                $nextCode = (int) $lastTicketCode + 1;
            }

            $totalAmount = array_reduce($request->bets, function ($acc, $bet) {
                return $acc + $bet['amount'];
            }, 0);

            $ticket = TripleTicket::create([
                'user_id' => $userId,
                'ticket_code' => (string) $nextCode,
                'total_amount' => $totalAmount,
                'status' => 'active',
            ]);

            foreach ($request->bets as $betData) {
                TripleBet::create([
                    'triple_ticket_id' => $ticket->id,
                    'triple_raffle_id' => $betData['triple_raffle_id'],
                    'triple_lottery_user_id' => $betData['triple_lottery_id'],
                    'bet_type' => $betData['bet_type'],
                    'number' => $betData['number'],
                    'amount' => $betData['amount'],
                ]);
            }

            $registerTransaction = new OperatorTransactionController;
            $transactionData = [
                'type'             => 'sale',
                'payment_method'   => 'cash',
                'ticket_code'      => (string) $nextCode,
                'amount'           => $totalAmount,
                'description'      => 'Lottery sales (Triples/Terminals)',
            ];
            $registerTransaction->addSaleOperator($transactionData, Auth::user());

            $ticketPrint[] = $this->viewTicket2((string) $nextCode);

            $language = Auth::user()->language;
            $message = [
                'type' => 'bets',
                'type_bets' => 'Loteria (Triples/Terminales)',
                'amount' => $this->formatAmount($totalAmount, $language),
                'serial' => $nextCode];
                $notifyTelegram = new NotificationsExternalController;
                $notifyTelegram->sendAlertTelegram($message);

            DB::commit();

            return response()->json([
                'message' => 'Ticket creado con éxito',
                'ticket_code' => $ticket->ticket_code,
                'ticketsPrint' => $ticketPrint,
                'total_amount' => $ticket->total_amount,
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'message' => 'Error al procesar el ticket.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Buscar ticket por código numérico (Solo dentro de los tickets del usuario logueado).
     */
    public function searchTicket(Request $request)
    {
        $request->validate([
            'code' => 'required|string',
        ]);

        $userId = $request->user()->id;

        $ticket = TripleTicket::where('user_id', $userId)
            ->where('ticket_code', $request->code)
            ->with(['bets'])
            ->first();

        if (!$ticket) {
            return response()->json(['message' => 'Ticket no encontrado o no pertenece a tu usuario.'], 404);
        }

        if ($ticket->bets->isNotEmpty()) {
            $raffleIds = $ticket->bets->pluck('triple_raffle_id')->unique()->toArray();
            $raffles = [];
            if (!empty($raffleIds)) {
                $raffles = \App\Models\TripleRaffle::with('lottery')
                    ->whereIn('id', $raffleIds)
                    ->get()
                    ->keyBy('id');
            }
            $ticket->bets->transform(function ($bet) use ($raffles) {
                $raffle = isset($raffles[$bet->triple_raffle_id]) ? $raffles[$bet->triple_raffle_id] : null;
                $bet->raffle = $raffle;
                $bet->lottery = $raffle && $raffle->lottery ? $raffle->lottery : null;
                return $bet;
            });
        }

        return response()->json($ticket);
    }

    /**
     * Cancelar ticket antes del sorteo.
     */
    public function cancelTicket(Request $request, $id)
    {
        $userId = $request->user()->id;

        $ticket = TripleTicket::where('user_id', $userId)->findOrFail($id);

        if ($ticket->status === 'cancelled') {
            return response()->json(['message' => 'El ticket ya se encuentra cancelado.'], 422);
        }

        $ticket->status = 'cancelled';
        $ticket->save();

        $ticket->load('bets');
        if ($ticket->bets->isNotEmpty()) {
            $raffleIds = $ticket->bets->pluck('triple_raffle_id')->unique()->toArray();
            $raffles = [];
            if (!empty($raffleIds)) {
                $raffles = \App\Models\TripleRaffle::with('lottery')
                    ->whereIn('id', $raffleIds)
                    ->get()
                    ->keyBy('id');
            }
            $ticket->bets->transform(function ($bet) use ($raffles) {
                $raffle = isset($raffles[$bet->triple_raffle_id]) ? $raffles[$bet->triple_raffle_id] : null;
                $bet->raffle = $raffle;
                $bet->lottery = $raffle && $raffle->lottery ? $raffle->lottery : null;
                return $bet;
            });
        }

        $registerTransaction = new OperatorTransactionController;
        $transactionData = [
            'type'             => 'canceled',
            'payment_method'   => 'cash',
            'ticket_code'      => (string) $ticket->ticket_code,
            'amount'           => $ticket->total_amount,
            'description'      => 'Lottery sales (Triples/Terminals)',
        ];
        $registerTransaction->addSaleOperator($transactionData, Auth::user());

        return response()->json([
            'message' => 'Ticket cancelado con éxito.',
            'ticket' => $ticket
        ]);
    }

    /**
     * Marcar ticket como pagado/ganador.
     */
    public function markAsPaid(Request $request, $id)
    {
        $userId = $request->user()->id;

        $ticket = TripleTicket::where('user_id', $userId)->findOrFail($id);

        if ($ticket->status === 'cancelled') {
            return response()->json(['message' => 'No se puede pagar un ticket cancelado.'], 422);
        }

        if ($ticket->paid_at) {
            return response()->json(['message' => 'Este ticket ya fue pagado previamente.'], 422);
        }

        $ticket->status = 'won';
        $ticket->paid_at = now();
        $ticket->save();

        $ticket->load('bets');
        if ($ticket->bets->isNotEmpty()) {
            $raffleIds = $ticket->bets->pluck('triple_raffle_id')->unique()->toArray();
            $raffles = [];
            if (!empty($raffleIds)) {
                $raffles = \App\Models\TripleRaffle::with('lottery')
                    ->whereIn('id', $raffleIds)
                    ->get()
                    ->keyBy('id');
            }
            $ticket->bets->transform(function ($bet) use ($raffles) {
                $raffle = isset($raffles[$bet->triple_raffle_id]) ? $raffles[$bet->triple_raffle_id] : null;
                $bet->raffle = $raffle;
                $bet->lottery = $raffle && $raffle->lottery ? $raffle->lottery : null;
                return $bet;
            });
        }

        $totalAward = \App\Models\TripleBet::where('triple_ticket_id', $ticket->id)
            ->where('award','>', 0)
            ->sum('award');

        $registerTransaction = new OperatorTransactionController;
        $transactionData = [
            'type'             => 'payout',
            'payment_method'   => 'cash',
            'ticket_code'      => (string) $ticket->ticket_code,
            'amount'           => $totalAward,
            'description'      => 'Lottery sales (Triples/Terminals)',
        ];
        $registerTransaction->addSaleOperator($transactionData, Auth::user());

        $language = Auth::user()->language;
        $message = [
            'type' => 'pay',
            'type_bets' => 'Loteria (Triples/Terminales)',
            'amount' => $this->formatAmount($ticket->total_amount, $language),
            'award' => $this->formatAmount($totalAward, $language),
            'serial' => $ticket->ticket_code];
            $notifyTelegram = new NotificationsExternalController;
            $notifyTelegram->sendAlertTelegram($message);



        return response()->json([
            'message' => 'Ticket marcado como pagado exitosamente.',
            'ticket' => $ticket
        ]);
    }

    /**
     * Mostrar la vista con la información detallada del ticket de triples del usuario autenticado.
     *
     * Permite abrir la vista tanto pasando el ticket_code como query (?ticket_code=XXXXXX),
     * para ser compatible con rutas que no entregan el código vía parámetro.
     */

    public function viewTicket(Request $request): JsonResponse
    {
        $serial = $request->input('serial');
        return $this->viewTicket2($serial);
    }
    public function viewTicket2($serial): JsonResponse
    {
        $ticket_code = $serial ?? null;
        // if (is_null($ticket_code)) {
        //     $ticket_code = $request->query('ticket_code');
        // }
        if (!$ticket_code) {
            return response()->json([
                'success' => false,
                'ticket' => '',
                'message' => 'Ticket code es requerido.'
            ], 404);
        }
        $user = $this->languageUserSesion();
        $userId = Auth::user()->id;
        $ticket = \App\Models\TripleTicket::where('user_id', $userId)
            ->where('ticket_code', $ticket_code)
            ->with(['bets'])
            ->first();

        if (!$ticket) {
            return response()->json([
                'success' => false,
                'ticket' => '',
                'message' => 'Ticket no encontrado o no pertenece a tu usuario.'
            ], 404);
        }

        // Relacionar manualmente los sorteo y loteria con cada apuesta, igual que antes
        $raffleIds = $ticket->bets->pluck('triple_raffle_id')->unique()->toArray();
        $raffles = [];
        if (!empty($raffleIds)) {
            $raffles = \App\Models\TripleRaffle::with('lottery')
                ->whereIn('id', $raffleIds)
                ->get()
                ->keyBy('id');
        }
        $bets = $ticket->bets->map(function ($bet) use ($raffles) {
            $raffle = isset($raffles[$bet->triple_raffle_id]) ? $raffles[$bet->triple_raffle_id] : null;
            $bet->raffle = $raffle;
            $bet->lottery = $raffle && $raffle->lottery ? $raffle->lottery : null;
            return $bet;
        });

        // Generar ticket en texto plano estilo MybetsController
        $empresa = $this->infoUser()->company ?? 'LOTTUS TRIPLES';
        $fecha = \Carbon\Carbon::parse($ticket->created_at)->format('d/m/Y');
        $hora  = \Carbon\Carbon::parse($ticket->created_at)->format('H:i:s');
        $sn = $ticket->ticket_code;
        $tn = $ticket->id;
        $totalVenta = 0;
        $nj = $bets->count();

        // Agrupar jugadas por sorteo/lotería y hora
        $jugadasPorGrupo = [];
        foreach ($bets as $bet) {

            $lotteryName = $bet->lottery ? $bet->lottery->name : '--';
            $raffleName  = $bet->raffle ? $bet->raffle->name : '--';
            $drawText  = $bet->raffle ? $bet->raffle->draw : '';
            $drawTime    = $bet->raffle ? (\Carbon\Carbon::parse($bet->raffle->draw_time)->format('H:i')) : '--:--';

            $animal = $bet->number ?? $bet->triple_number ?? '';
            $zodiac = $bet->zodiac_sign ?? '';
            $award = $bet->award ?? 0;
            $statusNumber = $bet->status ?? 'lost';

            $key = trim($lotteryName . '||' . $raffleName . '||' . $drawTime);
            if (!isset($jugadasPorGrupo[$key])) {
                $jugadasPorGrupo[$key] = [
                    'lottery' => $lotteryName,
                    'draw' => $raffleName,
                    'draw_name' => $drawText,
                    'hora' => $drawTime,
                    'jugadas' => [],
                    'subtotal' => 0,
                ];
            }
            $monto = $bet->amount;
            $totalVenta += $monto;
            $jugadasPorGrupo[$key]['jugadas'][] = [
                'animal' => $animal,
                'zodiac' => $zodiac,
                'statusNumber' => $statusNumber,
                'award' => $award,
                'monto' => $monto,
                'prize' => isset($bet->prize) ? $bet->prize : 0,
            ];
            $jugadasPorGrupo[$key]['subtotal'] += $monto;
        }

        // Armar líneas del ticket
        $lines = [];
        // $lines[] = "COPIA";
        $lines[] = "AGENCIA: {$empresa}";
        $lines[] = "Fecha: {$fecha} Hora: {$hora}";
        $lines[] = "SNº: {$sn} TNº: {$tn} NJº: {$nj}";
        $lines[] = "--------------------------------";
        // Ordenar los grupos para mostrar lotería y horario juntos
        $grupos = array_values($jugadasPorGrupo);
        usort($grupos, function($a, $b) {
            if ($a['lottery'] == $b['lottery']) {
                return strcmp($a['hora'], $b['hora']);
            }
            return strcmp($a['lottery'], $b['lottery']);
        });

        $awards = 0;
        foreach ($grupos as $grupo) {

            $tituloGrupo = "{$grupo['lottery']} - {$grupo['draw_name']}";
            $lines[] = $tituloGrupo;
            $cont = 1;
            // Mostrar cada jugada alineada y tabulada
            foreach ($grupo['jugadas'] as $jugada) {
                $numero = $jugada['animal'];
                $zodiac = !empty($jugada['zodiac']) ? $jugada['zodiac'] : null;
                $status = $jugada['statusNumber'];
                $award = $jugada['award'] > 0 ? "G: " . $this->formatAmount($jugada['award'], $user['language']) : '';
                $monto = $this->formatAmount($jugada['monto'], $user['language']);
                if ($zodiac) {
                    $lineajugada = sprintf(
                        "%-3s\t%1s\t%-1s\t%-3s\t%2s",
                        // "%2d. %-7s\t%-10s\t%6s",
                        // $cont,
                        $numero,
                        ' x ',
                        $zodiac,
                        $monto,
                        $award
                    );
                } else {
                    $lineajugada = sprintf(
                        "%-3s\t%1s\t%-3s\t%2s",
                        // "%2d. %-7s\t%-10s\t%6s",
                        // $cont,
                        $numero,
                        ' x ',
                        $monto,
                        $award
                    );
                    // Si es ganador
                }
                if (isset($jugada['statusNumber']) && $jugada['statusNumber'] == 'won') {
                    $lineajugada = "[*{$lineajugada}*]";
                    $awards += $jugada['award'];
                }
                $lines[] = $lineajugada;
                $cont++;
            }
            $lines[] = "Subtotal: " . $this->formatAmount($grupo['subtotal'], $user['language']);
            $lines[] = "--------------------------------";
            // $lines[] = "";
        }
        $lines[] = "Total Venta: " . $this->formatAmount($totalVenta, $user['language']);
        $lines[] = "Ganancia: " . $this->formatAmount($awards, $user['language']);
        $lines[] = "________________________________";
        $lines[] = "VERIFIQUE SU TICKET";
        $lines[] = "Caduca a los 3 días";
        $lines[] = "";
        $ticketTxt = implode("\n", $lines);

        // Retornar ticket en texto plano y datos crudos
        return response()->json([
            'success' => true,
            'ticket' => $ticketTxt,
            'data'   => $ticket->toArray(),
            'user'   => Auth::user()
        ]);
    }

    /**
     * Verifica si ya hubo al menos un sorteo hoy para la lotería (usa triple_results).
     */
    protected function verifyCancelTripleDraws(int $lotteryId): int
    {
        $dateCaracas = (new \DateTime('now', new \DateTimeZone('America/Caracas')))->format('Y-m-d');

        $firstDraw = TripleResult::where('lottery_id', $lotteryId)
            ->where('result_date', $dateCaracas)
            ->orderBy('draw_time', 'asc')
            ->first();

        return $firstDraw ? 1 : 0;
    }

    /**
     * Listado de tickets generados por el usuario autenticado.
     * Formato compatible con MybetsController::getMyBets.
     */
    public function myBetsGet(Request $request): JsonResponse
    {
        $userId = Auth::id();

        $rows = TripleBet::query()
            ->join('triple_tickets', 'triple_bets.triple_ticket_id', '=', 'triple_tickets.id')
            ->join('triple_raffles', 'triple_bets.triple_raffle_id', '=', 'triple_raffles.id')
            ->leftJoin('triple_lotteries', 'triple_raffles.triple_lottery_id', '=', 'triple_lotteries.id')
            ->leftJoin('triple_lotteries_user as tlu', function ($join) use ($userId) {
                $join->on('tlu.triple_lottery_id', '=', 'triple_lotteries.id')
                    ->where('tlu.user_id', '=', $userId);
            })
            ->where('triple_tickets.user_id', $userId)
            ->orderBy('triple_tickets.created_at', 'desc')
            ->orderBy('triple_bets.id', 'asc')
            ->select([
                'triple_tickets.id as ticket_id',
                'triple_tickets.ticket_code',
                'triple_tickets.total_amount',
                'triple_tickets.status as ticket_status',
                'triple_tickets.paid_at',
                'triple_tickets.created_at',
                'triple_tickets.user_id',
                'triple_bets.number',
                'triple_bets.amount as bet_amount',
                'triple_bets.bet_type',
                'triple_bets.award as bet_award',
                'triple_bets.status as bet_status',
                'triple_raffles.draw',
                'triple_raffles.triple_lottery_id',
                'tlu.name as lottery_name_user',
                'triple_lotteries.name as lottery_name',
                'triple_lotteries.id as lotto_id',
            ])
            ->limit(10000)
            ->get();

        $ticketsGrouped = [];

        foreach ($rows as $row) {
            $serial = $row->ticket_code;
            $lotteryName = $row->lottery_name_user ?? $row->lottery_name ?? 'Triples';

            if (!isset($ticketsGrouped[$serial])) {
                $createdAt = Carbon::parse($row->created_at)->timezone('America/Caracas');
                $active = $row->lotto_id ? $this->verifyCancelTripleDraws((int) $row->lotto_id) : 0;

                $ticketsGrouped[$serial] = [
                    'type'         => 'Triple',
                    'serial'       => $serial,
                    'lotto_id'     => $row->lotto_id,
                    'ticket_id'     => $row->ticket_id,
                    'lottery'      => [$lotteryName],
                    'lottery_name' => $lotteryName,
                    'combination'  => null,
                    'amount'       => (float) $row->total_amount,
                    'active'       => $active,
                    'date_bet'     => $createdAt->format('Y-m-d'),
                    'created_at'   => $row->created_at,
                    'hour_bet'     => $createdAt->format('H:i:s'),
                    'user_id'      => $row->user_id,
                    'position'     => null,
                    'paid'         => $row->paid_at ? 1 : 0,
                    'award'        => 0.0,
                    'prize'        => 0,
                    'draw'         => [],
                    'triple'       => [],
                    'plays'        => [],
                    'status'       => $row->ticket_status,
                    '_lotto_ids'   => [],
                    '_has_won'     => false,
                ];
            }

            if ($row->lotto_id && !in_array($row->lotto_id, $ticketsGrouped[$serial]['_lotto_ids'])) {
                $ticketsGrouped[$serial]['_lotto_ids'][] = $row->lotto_id;
                if ($ticketsGrouped[$serial]['active'] === 0) {
                    $ticketsGrouped[$serial]['active'] = $this->verifyCancelTripleDraws((int) $row->lotto_id);
                }
            }

            if ($lotteryName && !in_array($lotteryName, $ticketsGrouped[$serial]['lottery'])) {
                $ticketsGrouped[$serial]['lottery'][] = $lotteryName;
            }

            if ($row->draw !== null && $row->draw !== '' && !in_array($row->draw, $ticketsGrouped[$serial]['draw'])) {
                $ticketsGrouped[$serial]['draw'][] = $row->draw;
            }

            $ticketsGrouped[$serial]['award'] += floatval($row->bet_award ?? 0);

            if ($row->bet_status === 'won') {
                $ticketsGrouped[$serial]['_has_won'] = true;
            }

            if (!in_array($row->number, $ticketsGrouped[$serial]['triple'])) {
                $ticketsGrouped[$serial]['triple'][] = $row->number;
            }

            $ticketsGrouped[$serial]['plays'][] = [
                'number'       => $row->number,
                'amount'       => number_format((float) $row->bet_amount, 2, '.', ''),
                'bet_type'     => $row->bet_type,
                'draw'         => $row->draw,
                'lottery_name' => $lotteryName,
                'award'        => floatval($row->bet_award ?? 0),
                'status'       => $row->bet_status,
            ];
        }

        $allBets = array_map(function ($ticket) {
            if ($ticket['status'] === 'cancelled') {
                $ticket['prize'] = 2;
            } elseif ($ticket['status'] === 'won' || $ticket['_has_won'] || $ticket['award'] > 0) {
                $ticket['prize'] = 1;
            }

            if (count(array_unique($ticket['lottery'])) > 1) {
                $ticket['lottery_name'] = 'Multiple plays | Triples';
            } else {
                $ticket['lottery_name'] = $ticket['lottery'][0] ?? 'Triples';
            }

            $ticket['triple'] = implode(', ', $ticket['triple']);
            $ticket['amount'] = number_format($ticket['amount'], 2, '.', '');
            unset($ticket['_lotto_ids'], $ticket['_has_won'], $ticket['status']);

            return $ticket;
        }, array_values($ticketsGrouped));

        usort($allBets, function ($a, $b) {
            $dateTimeA = $a['date_bet'] . ' ' . $a['hour_bet'];
            $dateTimeB = $b['date_bet'] . ' ' . $b['hour_bet'];
            return strcmp($dateTimeB, $dateTimeA);
        });

        $allBets = array_slice($allBets, 0, 1000);

        return response()->json([
            'success' => !empty($allBets),
            'data'    => $allBets,
        ]);
    }

}
