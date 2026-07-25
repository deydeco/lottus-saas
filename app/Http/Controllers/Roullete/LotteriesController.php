<?php

namespace App\Http\Controllers\Roullete;

use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Lottery;

class LotteriesController extends Controller
{
    public function listLottery(Request $request): jsonResponse {
        $lists = Lottery::where('active', 1)->get();

        $user_id = auth()->id();
        if (!$user_id) {
            $user_id = $request->input('user_id');
        }

        $lotteryIds = $lists->pluck('id')->toArray();

        // Obtenemos todas las desactivaciones del usuario para estas loterías
        $deactivatedLotteries = \DB::table('lotteries_activations')
            ->where('user_id', $user_id)
            ->where('deactivated_lottery', 1)
            ->whereNull('deactivated_draw')
            ->whereNull('deactivated_number')
            ->whereIn('lotto_id', $lotteryIds)
            ->pluck('lotto_id')
            ->toArray();

        // Filtramos para omitir los registros activos o los que existan en la tabla lotteries_activations
        $lists = $lists->filter(function ($lottery) use ($deactivatedLotteries) {
            // Omitimos el registro si está en la lista de desactivaciones
            return !in_array($lottery->id, $deactivatedLotteries) && $lottery->active == 1;
        })->values();
        return response()->json($lists);
    }
}
