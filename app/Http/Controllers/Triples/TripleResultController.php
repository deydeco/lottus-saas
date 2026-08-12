<?php

namespace App\Http\Controllers\Triples;

use App\Http\Controllers\Controller;
use App\Models\TripleResult;
use App\Models\TripleLottery;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Carbon\Carbon;

class TripleResultController extends Controller
{
    /**
     * Devuelve la lista de loterías registradas
     */
    public function getLotteries(): JsonResponse
    {
        $lotteries = TripleLottery::select('id', 'name', 'status')
            ->where('status', true)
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
     */
    public function getResults(Request $request): JsonResponse
    {
        // 1. Validar formato de la fecha opcional
        $request->validate([
            'date' => 'nullable|date_format:Y-m-d',
        ]);

        // 2. Obtener solo el string 'Y-m-d' en hora de Caracas si no enviaron fecha
        $date = $request->query('date')
            ?? Carbon::now('America/Caracas')->format('Y-m-d');

        // 3. Obtener las loterías
        $lotteries = \App\Models\TripleLottery::select('id', 'name', 'logo')
            ->get()
            ->keyBy('name');

        // 4. Filtrar directamente por el string de fecha 'Y-m-d'
        // Al usar where('result_date', $date) evitas cualquier desfase de zona horaria de MySQL
        $results = TripleResult::whereIn('lottery_name', $lotteries->keys())
            ->where('result_date', $date)
            ->orderBy('lottery_name', 'asc')
            ->orderBy('draw_time', 'asc')
            ->get();

        // 5. Agrupar por nombre de lotería
        $groupedResults = $results->groupBy('lottery_name')->map(function ($items, $lotteryName) use ($lotteries) {
            $sortedItems = $items->values();
            $logo = $lotteries[$lotteryName]->logo ?? null;

            return [
                'lottery_name' => $lotteryName,
                'logo'         => $logo,
                'result_date'  => $sortedItems->first()?->result_date?->format('Y-m-d') ?? $sortedItems->first()?->result_date,
                'draws'        => $sortedItems->map(function ($item) {
                    return [
                        'id'             => $item->id,
                        'draw'           => $item->draw,
                        'draw_time'      => $item->draw_time,
                        'winning_number' => $item->winning_number,
                        'zodiac_sign'    => $item->zodiac_sign,
                        'result_date'    => $item->result_date instanceof \DateTimeInterface
                                            ? $item->result_date->format('Y-m-d')
                                            : $item->result_date,
                    ];
                })->values(),
            ];
        })->sortBy('lottery_name')->values();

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
