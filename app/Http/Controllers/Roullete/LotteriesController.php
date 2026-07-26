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
            ->pluck('lotto_id')
            ->toArray();

        // Mapeamos cada lottery y agregamos la propiedad is_blocked
        $lists = $lists->map(function ($lottery) use ($deactivatedLotteries) {
            $lottery->is_blocked = in_array($lottery->id, $deactivatedLotteries) ? 1 : 0;
            return $lottery;
        })->values();

        return response()->json($lists);
    }
}
