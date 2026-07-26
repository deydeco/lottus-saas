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

        // Usar la zona horaria de Caracas
        $caracasTz = 'America/Caracas';

        // Validar formato de fecha opcional
        $request->validate([
            'date' => 'nullable|date_format:Y-m-d',
        ]);

        // Si no envía fecha, usamos el día de hoy en Caracas
        $date = $request->query('date');
        if (!$date) {
            $date = Carbon::now($caracasTz)->format('Y-m-d');
        }

        // Obtener resultados filtrados por fecha
        $results = TripleResult::where('result_date', $date)
            ->orderBy('lottery_name')
            ->orderBy('draw_time')
            ->get();

        // Agrupar resultados por nombre de lotería
        $groupedResults = $results->groupBy('lottery_name')->map(function ($items, $lotteryName) {
            return [
                'lottery_name' => $lotteryName,
                'draws'        => $items->map(function ($item) {
                    return [
                        'id'             => $item->id,
                        'draw_time'      => $item->draw_time,
                        'winning_number' => $item->winning_number,
                        'zodiac_sign'    => $item->zodiac_sign,
                    ];
                })->values(),
            ];
        })->values();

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
    {        dd($request->input());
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
