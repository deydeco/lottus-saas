<?php

namespace App\Http\Controllers\Triples;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Operators\OperatorTransactionController;
use App\Models\TripleLottery;
use App\Models\TripleTicket;
use App\Models\TripleBet;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TripleLotteryController extends Controller
{
    /**
     * Obtener todas las loterías con sus sorteos.
     */
    public function index()
    {
        // Ahora puedes comparar directamente con el formato 'H:i:s'
        $now = now()->setTimezone('America/Caracas');
        $horaLimite = $now->copy()->addMinutes(10)->format('H:i:s');

        // Nunca dejar que pase de las 23:30:00
        if ($horaLimite > '23:30:00') {
            $horaLimite = '23:30:00';
        }

        // Filtrar por draw_time > hora límite y sorteos activos
        $lotteries = TripleLottery::with(['raffles' => function ($query) use ($horaLimite) {
            $query->where('is_active', 1)
                  ->where('draw_time', '>', $horaLimite);
        }])->get();

        return response()->json($lotteries);
    }

    /**
     * Obtener resumen de ventas del día y tickets agrupados por lotería (Solo del usuario autenticado).
     */
    public function getDailySummary(Request $request)
    {
        $userId = $request->user()->id;

        // Obtener todos los tickets creados hoy por el usuario autenticado
        $ticketsToday = TripleTicket::where('user_id', $userId)
            ->whereDate('created_at', now()->today())
            ->where('status', '!=', 'cancelled')
            ->with(['bets'])
            ->get();

        // Preparar ids de raffle requeridos
        $raffleIds = [];
        foreach ($ticketsToday as $ticket) {
            foreach ($ticket->bets as $bet) {
                if (!in_array($bet->triple_raffle_id, $raffleIds)) {
                    $raffleIds[] = $bet->triple_raffle_id;
                }
            }
        }
        // Obtener los raffles y loterías relacionadas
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
            // Clonar el ticket y agregar los datos de draw_time y draw a cada bet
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

                // Estructurar Resumen Diario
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

                // Agrupar Tickets por Lotería, usando ticketWithBets
                if (!isset($ticketsByLottery[$lotteryName])) {
                    $ticketsByLottery[$lotteryName] = [];
                }

                // Evitar duplicar el ticket en el array de la lotería
                $exists = collect($ticketsByLottery[$lotteryName])->contains('id', $ticket->id);
                if (!$exists) {
                    $ticketsByLottery[$lotteryName][] = $ticketWithBets;
                }
            }
        }

        // Formatear raffles de objeto a array para el JSON del frontend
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
            // 1. Generar código numérico incremental (inicia en 100001)
            $lastTicketCode = TripleTicket::max('ticket_code');

            if (!$lastTicketCode || !is_numeric($lastTicketCode)) {
                $nextCode = 100001;
            } else {
                $nextCode = (int) $lastTicketCode + 1;
            }

            // 2. Calcular total del ticket
            $totalAmount = array_reduce($request->bets, function ($acc, $bet) {
                return $acc + $bet['amount'];
            }, 0);

            // 3. Crear el ticket asociado al usuario
            $ticket = TripleTicket::create([
                'user_id' => $userId,
                'ticket_code' => (string) $nextCode,
                'total_amount' => $totalAmount,
                'status' => 'active',
            ]);

            // 4. Crear las apuestas (bets)
            foreach ($request->bets as $betData) {
                TripleBet::create([
                    'triple_ticket_id' => $ticket->id,
                    'triple_raffle_id' => $betData['triple_raffle_id'],
                    'bet_type' => $betData['bet_type'],
                    'number' => $betData['number'],
                    'amount' => $betData['amount'],
                ]);
            }

            // Corrección: OperatorTransactionController::store espera un objeto Request, no un array.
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
            // Setear el usuario autenticado para el request falso (solo si es necesario)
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

        // Ya que bets.raffle.lottery no existe, hacemos un with solo('bets') y cargamos manualmente
        $ticket = TripleTicket::where('user_id', $userId)
            ->where('ticket_code', $request->code)
            ->with(['bets'])
            ->first();

        if (!$ticket) {
            return response()->json(['message' => 'Ticket no encontrado o no pertenece a tu usuario.'], 404);
        }

        // Cargar los raffles y loterías relacionadas a las apuestas del ticket manualmente
        if ($ticket->bets->isNotEmpty()) {
            // Buscar todos los raffle ids de las bets
            $raffleIds = $ticket->bets->pluck('triple_raffle_id')->unique()->toArray();
            $raffles = [];
            if (!empty($raffleIds)) {
                $raffles = \App\Models\TripleRaffle::with('lottery')
                    ->whereIn('id', $raffleIds)
                    ->get()
                    ->keyBy('id');
            }
            // Añadir info de raffle y lottery a cada apuesta en la respuesta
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

        // Cargar manualmente bets con raffle y lottery, como en el searchTicket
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

        // Cargar manualmente bets con raffle y lottery, igual que en cancelTicket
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
}
