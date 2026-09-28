<?php

namespace App\Http\Controllers\Roullete;

use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Lottery;
use App\Models\LotteryConfigurationUser;

class LotteriesController extends Controller
{
    public function listLottery(Request $request): JsonResponse {
        $user_id = auth()->id() ?? $request->input('user_id');

        $lists = LotteryConfigurationUser::where('active', 1)->where('user_id', $user_id)->get();

        // Obtenemos las loterías desactivadas
        $deactivatedLotteries = \DB::table('lotteries_activations')
            ->where('user_id', $user_id)
            ->where('deactivated_lottery', 1)
            ->pluck('lotto_id')
            ->toArray();

        // Transformamos cada elemento asignando lotteries_id a la clave id
        $formattedLists = $lists->map(function ($lottery) use ($deactivatedLotteries) {
            $data = $lottery->toArray();

            // Asignamos el valor de lotteries_id a la propiedad/clave id
            $data['id'] = $lottery->lotteries_id;
            $data['is_blocked'] = in_array($lottery->lotteries_id, $deactivatedLotteries) ? 1 : 0;

            return $data;
        });

        return response()->json($formattedLists);
    }

    public function updateLottery(Request $request, $id): JsonResponse
    {
        $request->validate([
            'awards' => 'required|numeric|min:0',
            'minimum_bet' => 'required|numeric|min:0',
            'maximum_bet' => 'required|numeric|min:0',
        ]);
        // Buscamos el registro por la clave id
        $lotteryConfig = LotteryConfigurationUser::where('lotteries_id', (int)$id);

        // Actualizamos los campos recibidos
        $resp = $lotteryConfig->update([
            'awards' => $request->input('awards'),
            'minimum_bet' => $request->input('minimum_bet'),
            'maximum_bet' => $request->input('maximum_bet'),
        ]);
        if ($resp) {
            return response()->json([
                'message' => 'Lotería actualizada con éxito',
                'data' => $lotteryConfig,
                'success' => true
            ]);
        }
        return response()->json([
            'message' => 'No fue posible actualizar la informacion de la lotería',
            'data' => $lotteryConfig,
            'success' => false
        ]);
    }
}
