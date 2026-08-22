<?php

namespace App\Http\Controllers\Triples;

use App\Http\Controllers\Controller;
use App\Models\TripleResult;
use App\Models\TripleLotteryUser;
use App\Models\TripleTicket;
use App\Models\TripleBet;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;

class TripleResultController extends Controller
{
    /**
     * Devuelve la lista de loterías registradas
     */
    public function getLotteries(): JsonResponse
    {
        $lotteries = TripleLotteryUser::select('id', 'name', 'status')
            ->where('status', true)
            ->where('user_id', Auth::user()->id)
            ->get();

        return response()->json([
            'success' => true,
            'data'    => $lotteries,
        ]);
    }

    /**
     * Devuelve los resultados agrupados por lotería.
     * Permite filtrar por fecha mediante query param: ?date=YYYY-MM-DD
     * Usa la zona horaria de Caracas
     *
     * Devuelve también explícitamente si hay al menos un ganador para cada sorteo (draw).
     * Ejemplo de resultado de draw:
     * 7:00 PM - 422  --> tiene ganador si winners>0
     */

    /**
     * Corrige el formato de hora de "07:00 PM" a "7:00 PM"
     * Si la hora ya está sin cero inicial o en otro formato, la retorna igual.
     */
    protected function fixHourFormat($hour)
    {
        // Busca un formato tipo "07:00 AM/PM" o "08:00 PM" etc.
        // Regex: ^0?(\d{1,2}:\d{2}\s*[AP]M)$
        return preg_replace('/^0(\d:\d{2}\s*[AP]M)$/i', '$1', $hour);
    }

    public function getResults(Request $request): JsonResponse
    {
        // Validar formato de la fecha opcional
        $request->validate([
            'date' => 'nullable|date_format:Y-m-d',
        ]);

        // Obtener la fecha a consultar en zona Caracas
        $date = $request->query('date') ?? Carbon::now('America/Caracas')->format('Y-m-d');

        // Traer todas las loterías activas (nombre, logo, id)
        $lotteries = TripleLotteryUser::select('id', 'name', 'logo')
            ->get()
            ->keyBy('name');

        // Obtener todos los resultados de ese día para esas loterías
        $results = TripleResult::whereIn('lottery_name', $lotteries->keys())
            ->where('result_date', $date)
            ->orderBy('lottery_name', 'asc')
            ->orderBy('draw_time', 'asc')
            ->get();

        // Mapeamos [loteria][draw] = numero_ganador
        $winningNumbersMap = [];
        foreach ($results as $r) {
            $winningNumbersMap[$r->lottery_name][$r->draw] = $r->winning_number;
        }

        $dateFrom = $date . ' 00:00:00';
        $dateTo = $date . ' 23:59:59';

        // Encontrar todos los tickets de ese día (NO solo los ganadores)
        $tickets = TripleTicket::whereBetween('created_at', [$dateFrom, $dateTo])
            ->where('status', 'won')
            ->where('user_id', Auth::user()->id)
            ->get(['id', 'status']);

        // Obtener las apuestas de TODOS LOS TICKETS en ese día, no solo status 'won' -- queremos mapear bien la relación ticket->bet ganador
        $ticketIds = $tickets->pluck('id')->toArray();
        $bets = TripleBet::with(['raffle.lottery'])
            ->whereIn('triple_ticket_id', $ticketIds)
            ->whereHas('raffle.lottery')
            ->get();

        // Mapear para encontrar cuáles son los tickets ganadores por resultado
        $winnersMap = []; // [lottery][draw][winning_number] => cantidad de bets ganadoras
        $ticketsWinnersMap = []; // [lottery][draw][winning_number] => [ticketId, ...]

        foreach ($bets as $bet) {
            $raffle = $bet->raffle;
            if (!$raffle) continue;
            $lottery = $raffle->lottery;
            if (!$lottery) continue;

            $lotteryName = $lottery->name;
            $draw = $this->fixHourFormat($raffle->draw);
            $betNumber = $bet->number;
            $ticketId = $bet->triple_ticket_id;

            // ¿El número apostado es el número GANADOR oficial?
            $expectedWinningNumber = $winningNumbersMap[$lotteryName][$draw] ?? null;
            if ($expectedWinningNumber !== null && $betNumber == $expectedWinningNumber) {
                // Sumar apuestas ganadoras
                if (!isset($winnersMap[$lotteryName][$draw][$expectedWinningNumber])) {
                    $winnersMap[$lotteryName][$draw][$expectedWinningNumber] = 1;

                } else {
                    $winnersMap[$lotteryName][$draw][$expectedWinningNumber]++;
                }

                // Mapear ticket ganador (solo una vez por resultado)
                if (!isset($ticketsWinnersMap[$lotteryName][$draw][$expectedWinningNumber])) {
                    $ticketsWinnersMap[$lotteryName][$draw][$expectedWinningNumber] = [];
                }
                // REGISTRA ticketId SOLO SI el ticket tiene status 'won'
                $ticketObj = $tickets->where('id', $ticketId)->first();
                if ($ticketObj && $ticketObj->status === 'won') {

                    $ticketsWinnersMap[$lotteryName][$draw][$expectedWinningNumber][$ticketId] = true;
                }
            }
        }

        // Agrupar resultados, añadiendo 'has_winner' por draw
        $groupedResults = $results
            ->groupBy('lottery_name')
            ->map(function ($items, $lotteryName) use ($lotteries, $winnersMap, $ticketsWinnersMap) {
                $sortedItems = $items->values();
                $logo = $lotteries[$lotteryName]->logo ?? null;

                return [
                    'lottery_name' => $lotteryName,
                    'logo'         => $logo,
                    'result_date'  => $sortedItems->first()?->result_date?->format('Y-m-d') ?? $sortedItems->first()?->result_date,
                    'draws'        => $sortedItems->map(function ($item) use ($winnersMap, $ticketsWinnersMap) {
                        $winnersCount = 0;
                        $winningTicketsCount = 0;
                        if (
                            isset($winnersMap[$item->lottery_name][$item->draw][$item->winning_number])
                        ) {
                            $winnersCount = $winnersMap[$item->lottery_name][$item->draw][$item->winning_number];
                        }
                        if (
                            isset($ticketsWinnersMap[$item->lottery_name][$item->draw][$item->winning_number])
                        ) {
                            $winningTicketsCount = count($ticketsWinnersMap[$item->lottery_name][$item->draw][$item->winning_number]);
                        }
                        return [
                            'id'                   => $item->id,
                            'draw'                 => $item->draw,
                            'draw_time'            => $item->draw_time,
                            'winning_number'       => $item->winning_number,
                            'zodiac_sign'          => $item->zodiac_sign,
                            'result_date'          => $item->result_date instanceof \DateTimeInterface
                                ? $item->result_date->format('Y-m-d')
                                : $item->result_date,
                            'winners'              => $winnersCount,
                            'winning_tickets'      => $winningTicketsCount, // cantidad de tickets ganadores
                            'has_winner'           => $winningTicketsCount > 0, // ¿existe al MENOS un ticket en status 'won' que haya acertado?
                        ];
                    })->values(),
                ];
            })
            ->sortBy('lottery_name')
            ->values();

        return response()->json([
            'success'     => true,
            'result_date' => $date,
            'count'       => $results->count(),
            'data'        => $groupedResults,
        ]);
    }

    /**
     * Devuelve los resultados de una lotería en particular
     * Permite filtrar por fecha: ?date=YYYY-MM-DD
     * Usa la zona horaria de Caracas
     */
    public function getByLottery(Request $request, string $lotteryName): JsonResponse
    {
        $caracasTz = 'America/Caracas';

        $request->validate([
            'date' => 'nullable|date_format:Y-m-d',
        ]);

        $date = $request->query('date');
        if (!$date) {
            $date = Carbon::now($caracasTz)->format('Y-m-d');
        }

        $results = TripleResult::where('lottery_name', urldecode($lotteryName))
            ->where('result_date', $date)
            ->orderBy('draw_time')
            ->get(['id', 'draw_time', 'winning_number', 'zodiac_sign', 'result_date']);

        return response()->json([
            'success'      => true,
            'lottery_name' => urldecode($lotteryName),
            'result_date'  => $date,
            'data'         => $results,
        ]);
    }
}
