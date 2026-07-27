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

        // Obtener resultados filtrados por fecha y ordenados por nombre de lotería y draw_time (de menor a mayor hora)
        $results = TripleResult::where('result_date', $date)
            ->orderBy('lottery_name', 'asc')
            ->orderBy('draw_time', 'asc')
            ->get();

        // Obtener los logos y nombres de las loterías asociadas en un solo query para evitar múltiples consultas a la DB
        $lotteryInfo = \App\Models\TripleLottery::select('id', 'name', 'logo')->get()->keyBy('name');

        // Agrupar resultados por nombre de lotería y añadir logo
        $groupedResults = $results->groupBy('lottery_name')->map(function ($items, $lotteryName) use ($lotteryInfo) {
            // Ya los items vienen ordenados por draw_time desde la consulta, así que no es necesario ordenarlos de nuevo
            $sortedItems = $items->values();

            // Obtener el logo de la lotería por nombre
            $logo = $lotteryInfo[$lotteryName]->logo ?? null;
            return [
                'lottery_name' => $lotteryName,
                'logo'         => $logo,
                'draws'        => $sortedItems->map(function ($item) {
                    return [
                        'id'             => $item->id,
                        'draw'           => $item->draw, // <-- Agregado el valor de draw
                        'draw_time'      => $item->draw_time,
                        'winning_number' => $item->winning_number,
                        'zodiac_sign'    => $item->zodiac_sign,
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
