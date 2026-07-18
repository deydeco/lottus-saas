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
        return response()->json($lists);
    }
}
