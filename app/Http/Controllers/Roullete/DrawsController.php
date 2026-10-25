<?php

namespace App\Http\Controllers\Roullete;

use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Lottery;
use App\Models\Draw;
use App\Models\WinningNumber;
use Carbon\Carbon;
use App\Traits\UtilsTrait;

class DrawsController extends Controller
{
    use UtilsTrait;
    public function listDraw(Request $request): JsonResponse
    {
        $timeDraw = Carbon::now('America/Caracas');
        $dateCurrent = $timeDraw->format('Y-m-d H:i:s');
        $today = $timeDraw->format('Y-m-d');
        // $currentTime = $timeDraw->format('H:i:s');
        $currentTime = env('TIME_TO_DRAW') ? env('TIME_TO_DRAW') : $timeDraw->format('H:i:s');
        $timeOutBets = intval(env('TIME_TO_CLOSE_BET'));
        $hourCurrent = Carbon::createFromTimeString($currentTime)->addMinutes($timeOutBets)->format('H:i:s');

        $type_lotto = $request->input('type');
        $refresh = $request->input('refresh');
        // Realizar una sola consulta con join para obtener tanto los draws como el folder de la lotería
        $lists = Draw::where('draws.lotto_id', $type_lotto)
            ->where('draws.active', 1)
            ->leftJoin('lotteries', 'draws.lotto_id', '=', 'lotteries.id')
            ->select('draws.*', 'lotteries.folder')
            ->get();

        // Extraer 'folder' de la primera fila si existe
        $lotteryFolder = $lists->first()->folder ?? null;
        $winner = [];
        foreach ($lists as $key => $value) {
            $value->is_blocked = 0;
            $winner = WinningNumber::where('lotto_id', $type_lotto)
                ->where('draw_id', $value->number_draws)
                ->where('date_draw', $today)
                ->first();
            if ($value->hours < $hourCurrent) {
                $value->active = 0;
            }

            if ($winner) {
                $value->winner = $this->fixNumber($winner->number);
                $value->name_winner = $winner->name;
            } else {
                $value->winner = 'Waiting';
                $value->name_winner = 'Waiting';
            }
        }

        if($lists && count($lists) > 0) {
            // Consultar la tabla lotteries_activations para saber si algún draw está desactivado para el usuario
            $user_id = auth()->id();
            if (!$user_id) {
                $user_id = $request->input('user_id');
            }

            // Obtenemos todas las desactivaciones del usuario para estos draws y lotería
            $drawIds = $lists->pluck('id')->toArray();

            $deactivatedDraws = \DB::table('lotteries_activations')
                ->where('user_id', $user_id)
                ->where('lotto_id', $type_lotto)
                ->whereIn('draw_id', $drawIds)
                ->whereNull('animal_id')
                ->get(['draw_id']);

            $deactivatedDrawsLookup = [];
            foreach ($deactivatedDraws as $entry) {
                $deactivatedDrawsLookup[$entry->draw_id] = true;
            }
            foreach ($lists as $draw) {
                if (isset($deactivatedDrawsLookup[$draw->id])) {
                    $draw->is_blocked = 1;
                } else {
                    // Solo se mantiene como 1 si no estaba previamente deshabilitado por hora
                    if ($draw->is_blocked != 1) {
                        $draw->is_blocked = 0;
                    }
                }
            }

            return response()->json([$lists, 'success' => true, 'total' => count($lists)]);
        }
        return response()->json(['success' => false, 'message' => 'There are no draws available for this agency']);
    }

    public function listActiveDraws(Request $request): JsonResponse
    {
        $lotto_id = $request->input('idLotteryBet');
        $this->listActiveDrawsInt($lotto_id);
    }

    public function listActiveDrawsInt($lotto_id, $limit = null, $order = 'ASC'): JsonResponse
    {

        // Obtener solo los sorteos activos
        $activeDraws = Draw::where('draws.lotto_id', $lotto_id)
            ->where('draws.active', 1)
            ->when($limit, function ($query) use ($limit) {
                return $query->limit($limit);
            })
            ->orderBy('id', $order)
            ->get();

        // Ordenar los sorteos activos por el id de forma ascendente, por si acaso la consulta previa no lo garantiza
        $activeDraws = $activeDraws->sortBy('id')->values();

        if ($activeDraws && count($activeDraws) > 0) {
            return response()->json([
                'success' => true,
                'draws' => $activeDraws,
                'total' => count($activeDraws)
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'No hay sorteos activos para esta lotería.'
        ]);
    }
}
