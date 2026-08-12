<?php

namespace App\Http\Controllers\Triples;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Operators\OperatorTransactionController;
use App\Models\TripleLottery;
use App\Models\TripleTicket;
use App\Models\TripleBet;
use Illuminate\Http\Request;
use App\Traits\UtilsTrait;
use Illuminate\Support\Facades\DB;

class TripleLotteryController extends Controller
{
    use UtilsTrait;
    /**
     * Obtener todas las loterías con sus sorteos.
     */
    public function index()
    {
        $now = now()->setTimezone('America/Caracas');
        $horaLimite = $now->copy()->addMinutes(10)->format('H:i:s');

        if ($horaLimite > '23:30:00') {
            $horaLimite = '23:30:00';
        }

        $lotteries = TripleLottery::with(['raffles' => function ($query) use ($horaLimite) {
            $query->where('is_active', 1)->where('draw_time', '>', $horaLimite);
        }])->get();

        return response()->json($lotteries);
    }

    /**
     * Obtener resumen de ventas del día y tickets agrupados por lotería (Solo del usuario autenticado).
     */
    public function getDailySummary(Request $request)
    {
        $userId = $request->user()->id;

        $ticketsToday = TripleTicket::where('user_id', $userId)
            ->whereDate('created_at', now()->today())
            ->where('status', '!=', 'cancelled')
            ->with(['bets'])
            ->get();

        $raffleIds = [];
        foreach ($ticketsToday as $ticket) {
            foreach ($ticket->bets as $bet) {
                if (!in_array($bet->triple_raffle_id, $raffleIds)) {
                    $raffleIds[] = $bet->triple_raffle_id;
                }
            }
        }

        $raffleModels = [];
        if (!empty($raffleIds)) {
            $raffleModels = \App\Models\TripleRaffle::with('lottery')
                ->whereIn('id', $raffleIds)
                ->get()
                ->keyBy('id');
        }

        $dailySummary = [];
        $ticketsByLottery = [];
        $grandTotal = 0;

        foreach ($ticketsToday as $ticket) {
            $betsWithDrawData = [];
            foreach ($ticket->bets as $bet) {
                $betArray = $bet->toArray();
                $raffle = isset($raffleModels[$bet->triple_raffle_id]) ? $raffleModels[$bet->triple_raffle_id] : null;
                $betArray['draw_time'] = $raffle ? $raffle->draw_time : null;
                $betArray['draw'] = $raffle ? $raffle->draw : null;
                $betsWithDrawData[] = $betArray;
            }
            $ticketWithBets = $ticket->toArray();
            $ticketWithBets['bets'] = $betsWithDrawData;

            foreach ($ticket->bets as $bet) {
                $raffle = isset($raffleModels[$bet->triple_raffle_id]) ? $raffleModels[$bet->triple_raffle_id] : null;
                $lotteryName = $raffle && $raffle->lottery ? $raffle->lottery->name : 'Otra';
                $drawTime = $raffle ? $raffle->draw_time : 'N/A';
                $amount = (float) $bet->amount;

                $grandTotal += $amount;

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

                if (!isset($ticketsByLottery[$lotteryName])) {
                    $ticketsByLottery[$lotteryName] = [];
                }

                $exists = collect($ticketsByLottery[$lotteryName])->contains('id', $ticket->id);
                if (!$exists) {
                    $ticketsByLottery[$lotteryName][] = $ticketWithBets;
                }
            }
        }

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
            $fakeRequest = new \Illuminate\Http\Request();
            $fakeRequest->replace($transactionData);
            $fakeRequest->setUserResolver(function () use ($request) {
                return $request->user();
            });
            $registerTransaction->store($fakeRequest);

            DB::commit();

            return response()->json([
                'message' => 'Ticket creado con éxito',
                'ticket_code' => $ticket->ticket_code,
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
    public function viewTicket(Request $request)
    {
        $ticket_code = $request->input('ticket') ?? null;
        if (is_null($ticket_code)) {
            $ticket_code = $request->query('ticket_code');
        }
        if (!$ticket_code) {
            return response()->json([
                'success' => false,
                'ticket' => '',
                'message' => 'Ticket code es requerido.'
            ], 404);
        }
        $user = $this->languageUserSesion();
        $userId = $request->user()->id;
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
        $empresa = "LOTTUS-TRIPLES";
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
                'monto' => $monto,
                'prize' => isset($bet->prize) ? $bet->prize : 0,
            ];
            $jugadasPorGrupo[$key]['subtotal'] += $monto;
        }

        // Armar líneas del ticket
        $lines = [];
        $lines[] = "COPIA";
        $lines[] = "AGENCIA: {$empresa}";
        $lines[] = "Fecha: {$fecha} Hora: {$hora}";
        $lines[] = "SNº: {$sn} TNº: {$tn} NJº: {$nj}";
        $lines[] = "------------------------";
        // Ordenar los grupos para mostrar lotería y horario juntos
        $grupos = array_values($jugadasPorGrupo);
        usort($grupos, function($a, $b) {
            if ($a['lottery'] == $b['lottery']) {
                return strcmp($a['hora'], $b['hora']);
            }
            return strcmp($a['lottery'], $b['lottery']);
        });

        foreach ($grupos as $grupo) {

            $tituloGrupo = "***{$grupo['lottery']} - {$grupo['draw_name']}***";
            $lines[] = $tituloGrupo;
            $cont = 1;
            // Mostrar cada jugada alineada y tabulada
            foreach ($grupo['jugadas'] as $jugada) {
                $numero = $jugada['animal'];
                $zodiac = $jugada['zodiac'];
                $monto = $this->formatAmount($jugada['monto'], $user['language']);
                $lineajugada = sprintf(
                    "%-6s\t%-2s\t%-2s\t%2s",
                    // "%2d. %-7s\t%-10s\t%6s",
                    // $cont,
                    $numero,
                    'x',
                    $zodiac,
                    $monto
                );
                // Si es ganador
                if (isset($jugada['prize']) && $jugada['prize']) {
                    $lineajugada = "[*{$lineajugada}*]";
                }
                $lines[] = $lineajugada;
                $cont++;
            }
            $lines[] = "Subtotal: " . $this->formatAmount($grupo['subtotal'], $user['language']);
            $lines[] = "----------- | -----------";
            $lines[] = "";
        }
        $lines[] = "Total Venta: " . $this->formatAmount($totalVenta, $user['language']);
        $lines[] = "________________________";
        $lines[] = "VERIFIQUE SU TICKET";
        $lines[] = "Caduca a los 3 días";
        $ticketTxt = implode("\n", $lines);

        // Retornar ticket en texto plano y datos crudos
        return response()->json([
            'success' => true,
            'ticket' => $ticketTxt,
            'data'   => $ticket->toArray(),
            'user'   => $request->user()
        ]);
    }
}
