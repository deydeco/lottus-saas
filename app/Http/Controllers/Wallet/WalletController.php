<?php
namespace App\Http\Controllers\Wallet;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use App\Models\Cashier;

class WalletController extends Controller
{
    public function getBalance(): JsonResponse {
    $balance = Cashier::query()
        ->where('user_id', Auth::user()->id)
        ->selectRaw("
            SUM(
                CASE
                    -- Sumar montos cuando:
                    -- 1. Es un 'Deposit', 'Refund', 'Transfer', 'Credit', o 'Recharge' y el status es 1 (Credited), 4 (Blocked) o 5 (Deferred)
                    WHEN type_operation IN ('Deposit', 'Refund', 'Transfer', 'Credit', 'Recharge', 'Mobile Payment')
                         AND status IN (1, 4, 5) THEN amount
                    -- 2. Es un 'Withdrawal' y el status es 1, 4, 5 (se descuenta)
                    WHEN type_operation = 'Withdrawal' AND status IN (1, 4, 5) THEN -amount
                    -- De lo contrario, no suma/reduce nada
                    ELSE 0
                END
            ) as total_balance
        ")
        ->first()
        ->total_balance ?? 0;
    return response()->json(['balance' => (float) $balance]);
    }

    public function verifyBalance($myDiscount = ['amount' => 0]): JsonResponse {

        $balance = $this->getBalance();
        $response = false;
        $amountBet = (float) ($myDiscount['amount'] ?? 0);
        $balanceCurrent = $balance->getData();

        if($amountBet <= $balanceCurrent->balance) {
            $response = true;
        }

        return response()->json([
            'success' => $response,
            'discount' => $myDiscount['amount'],
            'balance' => $balance,
            'balanceCurrent' => $balanceCurrent->balance
        ]);
    }

    public function discount($data): JsonResponse {

        $balance = $this->verifyBalance(['amount' => $data['amount']]);
        $response = false;

        if($balance->getData()->success) {

            $response = true;
            $cashier = new Cashier;
            $cashier->user_id = Auth::user()->id;
            $cashier->amount = $data['amount'];
            $cashier->coin =$data['coin'];
            $cashier->concept =$data['concept'];
            $cashier->reference =$data['reference'];
            $cashier->status =$data['status'];
            $cashier->module =$data['module'];
            $cashier->date_deposit =$data['date_deposit'];
            $cashier->entity_sender =$data['entity_sender'];
            $cashier->entity_receiver =$data['entity_receiver'];
            $cashier->type_operation =$data['type_operation'];
            $cashier->note =$data['note'];
            $cashier->description =$data['description'];
            $cashier->save();
        }

        return response()->json([
            'success' => $response,
            'discount' => $data['amount'],
            'balance' => $balance
        ]);
    }
}
