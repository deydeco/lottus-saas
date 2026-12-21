<?php

namespace App\Http\Controllers\Roullete;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Models\WinningNumber;
use App\Models\Bets; // <-- THIS IS CORRECT, THE MODEL IS App\Models\Bets, NOT Bet
use App\Models\Draw;
use App\Models\Lottery;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;

class ResultsController extends Controller
{
    public function resultAnimals(Request $request): JsonResponse
    {
        $now = Carbon::now('America/Caracas');
        // Si current_date está vacío o no definido, usar la fecha actual
        $currentDate = (isset($request->current_date) && !empty($request->current_date))
            ? $request->current_date
            : $now->toDateString();

        // Obtener los resultados de los ganadores para la fecha
        $winners = WinningNumber::where('date_draw', $currentDate)
            ->orderBy('lotto_id')
            ->orderBy('draw_id')
            ->orderBy('hour_draw')
            ->get();

        // Para cada resultado, obtener el number_draw desde la tabla draws,
        // y la info de la lotería (nombre y folder), y el total de ganadores
        $data = $winners->map(function ($winner) use ($currentDate) {
            // Obtener info del draw
            $draw = Draw::where('lotto_id', $winner->lotto_id)
                ->where('number_draws', $winner->draw_id)
                ->first();
            $number_draw = $draw ? $draw->number_draws : null;

            // Obtener info de la lotería
            $lottery = Lottery::where('id', $winner->lotto_id)->first();
            $lottery_name = $lottery ? $lottery->name : '';
            $lottery_folder = $lottery ? $lottery->folder : '';

            // Obtener cantidad de apuestas ganadoras para este sorteo y lotería
            $winnersCount = Bets::where('date_bet', $currentDate)
                ->where('prize', 1)
                ->where('number', str_pad($winner->number, 2, '0', STR_PAD_LEFT))
                ->where('draw_id', $draw ? $draw->id : 0)
                ->where('lotto_id', $winner->lotto_id)
                ->count();

            return (object)[
                'id' => $winner->id,
                'lottery' => $lottery_name,
                'folder' => $lottery_folder,
                'lotto_id' => $winner->lotto_id,
                'draw_id' => $winner->draw_id,
                'number' => $winner->number,
                'date_draw' => $winner->date_draw,
                'hour_draw' => $winner->hour_draw,
                'number_draw' => $number_draw,
                'winners' => $winnersCount
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $data
        ]);
    }
}
