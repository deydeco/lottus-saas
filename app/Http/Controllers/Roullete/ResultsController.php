<?php

namespace App\Http\Controllers\Roullete;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Models\WinningNumber;
use Carbon\Carbon;

class ResultsController extends Controller
{
    public function resultAnimals(Request $request): JsonResponse {
        $now = Carbon::now('America/Caracas');
        $currentDate = isset($request->current_date) && empty($request->current_date) ? $now->toDateString() : $request->current_date;
        $result = WinningNumber::where('date_draw', $currentDate)
        ->join('lotteries AS L', 'winning_numbers.lotto_id', '=', 'L.id')
        ->select('L.name AS lottery','L.folder AS folder', 'winning_numbers.*')->get();
        return response()->json(['success' => true, 'data'=>$result]);
    }
}
