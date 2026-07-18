<?php

namespace App\Http\Controllers\Cashier;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Models\Bank;

class BanksController extends Controller
{
    public function getAccountBank(Request $request): JsonResponse {
        $message = '';
        $list = Bank::where('status', 1)->get();
        if(count($list) == 0) {
            $message = 'It currently has no activity';
            return response()->json(['success' => false, 'data' => [], 'message' => $message]);
        }
        return response()->json(['success' => true, 'data' => $list, 'message' => $message]);
    }
}
