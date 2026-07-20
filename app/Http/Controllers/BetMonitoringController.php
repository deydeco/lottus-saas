<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class BetMonitoringController extends Controller
{
    /**
     * Obtiene el ranking de los animalitos más jugados por lotería y período.
     */
    public function getMostPlayedNumbers(Request $request)
    {
        // 1. Validar los parámetros recibidos. Hace que ambos sean OPCIONALES, pero chequea dinámica según lo enviado.
        $periodoRules = ['nullable', 'string', 'in:hoy,semana'];
        $lottoRules = ['nullable', 'integer', 'exists:lotteries,id'];
        $validated = $request->validate([
            'lotto_id' => $lottoRules,
            'periodo'  => $periodoRules,
        ]);

        // 2. Asigna valores por defecto si no vienen del frontend
        $periodo = $request->input('periodo', 'hoy');
        $lottoId = $request->input('lotto_id', null);

        // 3. Calcula el rango verdaderamente dinámico de fechas
        $today = Carbon::today();

        if ($periodo === 'hoy') {
            $fechaInicio = $today->copy()->startOfDay();
            $fechaFin = $today->copy()->endOfDay();
        } elseif ($periodo === 'semana') {
            $fechaInicio = $today->copy()->startOfWeek();
            $fechaFin = $today->copy()->endOfDay();
        } else {
            // Por defecto: hoy
            $fechaInicio = $today->copy()->startOfDay();
            $fechaFin = $today->copy()->endOfDay();
        }

        // 4. Construir el query solo si se mandó una lotería (maneja el caso en que no hay filtro aún)
        $topAnimalitos = collect();
        $resumenFinanciero = (object) ['monto_total_loteria' => 0, 'ticket_promedio' => 0];
        $loteria = null;
        $cupoMaximo = 100000.00;

        if ($lottoId) {
            $topAnimalitos = DB::table('bets')
                ->select([
                    'number',
                    'name',
                    DB::raw('SUM(amount) as monto_total'),
                    DB::raw('COUNT(id) as total_tickets')
                ])
                ->where('lotto_id', $lottoId)
                ->whereBetween('date_bet', [$fechaInicio->toDateString(), $fechaFin->toDateString()])
                ->groupBy('number', 'name')
                ->orderByDesc('monto_total')
                ->take(15)
                ->get();

            // Extraer métricas globales de la lotería actual
            $resumenFinanciero = DB::table('bets')
                ->where('lotto_id', $lottoId)
                ->whereBetween('date_bet', [$fechaInicio->toDateString(), $fechaFin->toDateString()])
                ->select([
                    DB::raw('SUM(amount) as monto_total_loteria'),
                    DB::raw('AVG(amount) as ticket_promedio'),
                ])
                ->first() ?? (object) ['monto_total_loteria' => 0, 'ticket_promedio' => 0];

            // Cupo máximo de la lotería
            $loteria = DB::table('lotteries')->where('id', $lottoId)->first();
            $cupoMaximo = $loteria ? $loteria->maximum_bet : 100000.00;
        }

        $resultado = $topAnimalitos->map(function ($animal) use ($cupoMaximo) {
            return [
                'numero'      => $animal->number,
                'nombre'      => $animal->name,
                'montoActual' => (float) $animal->monto_total,
                'tickets'     => (int) $animal->total_tickets,
                'cupoMaximo'  => (float) $cupoMaximo,
            ];
        });

        // 5. Loterías "disponibles/visibles" (todas o solo con jugadas en el rango si existen jugadas)
        $loteriasConJugada = DB::table('bets')
            ->select('lotto_id')
            ->whereBetween('date_bet', [$fechaInicio->toDateString(), $fechaFin->toDateString()])
            ->groupBy('lotto_id')
            ->pluck('lotto_id'); // Devuelve array simple de ids

        if (count($loteriasConJugada) > 0) {
            // Si hay alguna lotería con jugada, mostrar solo esas.
            $loterias = DB::table('lotteries')
                ->whereIn('id', $loteriasConJugada)
                ->orderBy('name', 'asc')
                ->get(['id', 'name']);
        } else {
            // Si no hay jugada en el rango, mostrar todas las loterías registradas.
            $loterias = DB::table('lotteries')
                ->orderBy('name', 'asc')
                ->get(['id', 'name']);
        }

        return response()->json([
            'success' => true,
            'data'    => $resultado,
            'meta'    => [
                'montoTotalLoteria' => (float) ($resumenFinanciero->monto_total_loteria ?? 0),
                'ticketPromedio'    => (float) ($resumenFinanciero->ticket_promedio ?? 0),
                'loteriaNombre'     => $loteria ? $loteria->name : null
            ],
            'loterias' => $loterias,
        ], 200);
    }
}
