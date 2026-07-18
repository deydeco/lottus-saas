<?php

namespace App\Http\Controllers\Cashier;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Wallet\WalletController;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Models\User;
use App\Models\Cashier;
use App\Models\Account;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;

class WithdrawalsController extends Controller
{
    public function history(Request $request): JsonResponse {
        $message = '';
        $list = Cashier::where('user_id', Auth::user()->id)
        ->where('type_operation', 'Withdrawal')
        ->orderBy('id', 'desc')->limit(500)->get();
        if(count($list) == 0) {
            $message = 'It currently has no activity';
            return response()->json(['success' => false, 'data' => [], 'message' => $message]);
        }
        return response()->json(['success' => true, 'data' => $list, 'message' => $message]);
    }

    public function add(Request $request): JsonResponse {
        $message = 'The payment was successfully added';
        $send = $request->input('send');
        $receive = $request->input('receive');
        $reference = $request->input('reference');

        $cashier = Cashier::where('reference', $reference)
        ->where('entity_sender', $send)->first();
        if($cashier) {
            $message = 'The payment could not be processed because it already exists, please verify the details.';
            return response()->json(['success' => false, 'message' => $message]);
        }
        try {

            $fileName = null;
            $supportFile = $request->file('supportImage') ?? $request->file('support_image');
            if (!$supportFile) {
                $supportFiles = $request->allFiles();
                foreach ($supportFiles as $key => $file) {
                    if ($file instanceof \Illuminate\Http\UploadedFile && $file->isValid()) {
                        $supportFile = $file;
                        break;
                    }
                }
            }

            if ($supportFile && $supportFile->isValid()) {
                $destinationPath = public_path('img/paymentSupport');
                if (!file_exists($destinationPath)) {
                    mkdir($destinationPath, 0755, true);
                }
                $fileName = uniqid('support_') . '.' . $supportFile->getClientOriginalExtension();
                $supportFile->move($destinationPath, $fileName);
            }

            $request->merge(['supportImageFileName' => $fileName]);
            $cashier = new Cashier;
            $cashier->user_id = Auth::user()->id;
            $cashier->amount = $request->input('amount');
            $cashier->coin = $request->input('coin');
            $cashier->concept = $request->input('concept');
            $cashier->reference = $request->input('reference');
            $cashier->status = $request->has('status') ? $request->input('status') : 0;
            $cashier->module = $request->input('module');
            $cashier->date_deposit = $request->input('dateDeposit');
            $cashier->entity_sender = $request->input('send');
            $cashier->entity_receiver = $request->input('receive');
            $cashier->type_operation = $request->input('operation');
            $cashier->note = $request->input('note');
            $cashier->image = $request->input('supportImageFileName');
            $cashier->description = $request->input('description');
            $cashierRegister = $cashier->save();

            if($cashierRegister) {
                return response()->json(['success' => true, 'message' => $message]);
            }else {
                $message = 'The payment could not be processed because it already exists, please verify the details.';
                return response()->json(['success' => false, 'message' => $message]);
            }
        } catch (\Throwable $th) {
            $message = 'The payment could not be processed because it already exists, please verify the details.';
            return response()->json([
                'success' => false,
                'message' => $message,
                'error' => $th->getMessage(),
                'trace' => $th->getTraceAsString()
            ]);
        }
    }

    public function getAccount(Request $request): JsonResponse {
        $message = '';
        $list = Account::where('user_id', Auth::user()->id)->get();
        if(count($list) == 0) {
            $message = 'It currently has no activity';
            return response()->json(['success' => false, 'data' => [], 'message' => $message]);
        }
        return response()->json(['success' => true, 'data' => $list, 'message' => $message]);
    }

    private function listAccount() {
        $list = Account::where('user_id', Auth::user()->id)->get();
        return  $list;
    }

    public function addAccount(Request $request): JsonResponse {
        $message = 'Account successfully registered.';

        $userId = Auth::user()->id;
        $email = filter_var($request->input('email'), FILTER_VALIDATE_EMAIL);
        $account_number = $request->input('accountNumber');
        $identification = $request->input('identification');
        $bank_name = $request->input('bankNameText');
        $mobile_payment = $request->input('mobilePayment') ? 1 : 0;
        $phone = $request->input('phone');
        $titular = $request->input('titular');
        $type = $request->input('type') ?? 'Wallet';
        $status = $request->has('status') ? $request->input('status') : 1;
        $third_party_account = $request->has('thirdPartyAccount') && $request->input('thirdPartyAccount') == 1 ? $request->input('thirdPartyAccount') : 0;

        $validationAccount = null;
        if (in_array($bank_name, ['Binance', 'Paypal'])) {
            if ($email && is_numeric($userId)) {
                $validationAccount = Account::where('user_id', $userId)
                    ->where('email', $email)
                    ->where('bank_name', $bank_name)
                    ->first();
                if($validationAccount) {
                    return response()->json(['success' => false, 'data' => [], 'message' => 'The account was not registered because it already exists.']);
                }
            }
        } else {
            if(substr($account_number, 0, 4) == substr($bank_name, 0, 4) ) {
            $validationAccount = Account::where('user_id', $userId)
                    ->where('account_number', $account_number)
                    ->where('bank_name', $bank_name)
                    ->first();
                if($validationAccount) {
                    return response()->json(['success' => false, 'data' => [], 'message' => 'The account was not registered because it already exists.']);
                }
            } else {
                return response()->json(['success' => false, 'data' => [], 'message' => 'The account was not registered; the account number does not belong to the bank.']);
            }
        }

        $account = new Account;
        $account->user_id = $userId;
        $account->account_number = $account_number;
        $account->bank_name = $bank_name;
        $account->email = $email == 0 ? null : $email;
        $account->identification = $identification;
        $account->mobile_payment = $mobile_payment ? 1 : 0;
        $account->phone = $phone;
        $account->titular = $titular;
        $account->type = $type ?? 'Wallet';
        $account->status = $request->has('status') ? $status : 1;
        $account->third_party_account = $request->has('thirdPartyAccount') ? $third_party_account : 0;
        $accountRegister = $account->save();

        if($accountRegister) {
            return response()->json(['success' => true, 'data' => $this->listAccount(), 'message' => $message]);
        }else {
            $message = 'The account could not be successfully registered, please verify the details.';
            return response()->json(['success' => false, 'data' => [], 'message' => $message]);
        }
    }

    public function deleteAccount(Request $request): JsonResponse {
        $message = 'Account successfully deleted.';
        $id = $request->id;
        $removeAccount = Account::where('user_id', Auth::user()->id)->where('id', $id)->delete();
        if($removeAccount) {
            return response()->json(['success' => true, 'data' => $this->listAccount(), 'message' => $message]);
        } else {
            $message = 'The account could not be successfully deleted, please verify the details.';
            return response()->json(['success' => false, 'data' => [], 'message' => $message]);
        }
    }


    public function withdrawalToAccount(Request $request): JsonResponse {

        $message = 'The withdrawal was successfully generated';
        $account_id = $request->input('account_id');
        $info_account = $request->input('info_account');
        $amount = $request->input('amount');
        $bank_name = $request->input('bank_name');
        $userId = Auth::user()->id;
        $dateCurrent = Carbon::now('America/Caracas');
        $dateNow = $dateCurrent->format('Y-m-d H:i:s');

        $info_withdrawal =
        "<ul><li>". ($info_account['bank_name'] ?? '') . "</li>" .
            "<li>". ($info_account['account_number'] ?? '') . "</li>" .
            "<li>" . (
                $info_account['type'] == 'Checking'
                    ? 'Checking / Corriente'
                    : ($info_account['type'] == 'Saving'
                        ? 'Saving / Ahorro'
                        : 'Wallet / Billetera')
            ) . "</li>" .
            "<li>". ($info_account['titular'] ?? '') . "</li>" .
            "<li>". ($info_account['identification'] ?? '') . "</li>" .
            "<li>". ($info_account['phone'] ?? '') . "</li>" .
            "<li class='text-blue-700'>". ($info_account['mobile_payment'] == 1 ? 'I have mobile payment / Tengo pago movíl' : '') . "</li>" .
            "<li class='text-blue-700'>". ($info_account['third_party_account'] == 0 ? 'Own account / Cuenta propia' : 'The account belongs to a third party / La cuenta pertenece a un tercero') . "</li>" .
            "<li>". ($info_account['email'] ?? '') . "</li></ul>";
        try {
            $walletController = new WalletController;
            $balanceResponse = $walletController->getBalance();
            $balanceData = $balanceResponse->getData();
            $currentBalance = isset($balanceData->balance) ? (float)$balanceData->balance : 0;
            if ($currentBalance < $amount) {
                $message = 'Insufficient balance to process the withdrawal.';
                return response()->json(['success' => false, 'message' => $message]);
            }
            if ($amount <= 0) {
                $message = 'The amount to be withdrawn must be equal to or greater than the minimum allowed.';
                return response()->json(['success' => false, 'message' => $message]);
            }
            $cashier = new Cashier;
            $cashier->user_id = $userId;
            $cashier->amount = $amount;
            $cashier->coin = 'USD';
            $cashier->concept = 'Withdrawal';
            $cashier->reference = 'No reference';
            $cashier->status = 0;
            $cashier->module = 'Withdrawals';
            $cashier->date_deposit = $dateNow;
            $cashier->entity_sender = 'From my Lottus account';
            $cashier->entity_receiver = $bank_name;
            $cashier->type_operation = 'Withdrawal';
            $cashier->note = 'Debit';
            $cashier->image = null;
            $cashier->description = $info_withdrawal;
            $cashierRegister = $cashier->save();

            if($cashierRegister) {
                return response()->json(['success' => true, 'message' => $message]);
            }else {
                $message = 'The withdrawal could not be processed because it already exists; please verify the details.';
                return response()->json(['success' => false, 'message' => $message]);
            }
        } catch (\Throwable $th) {
            $message = 'The withdrawal could not be processed because it already exists; please verify the details.';
            return response()->json([
                'success' => false,
                'message' => $message,
                'error' => $th->getMessage(),
                'trace' => $th->getTraceAsString()
            ]);
        }
    }
}
