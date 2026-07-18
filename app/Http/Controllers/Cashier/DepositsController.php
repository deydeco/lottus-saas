<?php

namespace App\Http\Controllers\Cashier;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Api\ExchangeRateController;
use Illuminate\Http\Request;
use App\Http\Requests\StoreCasherRequest;
use Illuminate\Http\JsonResponse;
use App\Models\User;
use App\Models\Configuration;
use App\Models\Cashier;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
class DepositsController extends Controller
{

    protected $rateConfig;

    public function __construct()
    {
        $configRows = Configuration::where('action', 'RATE_BCV')->first();
        $this->rateConfig = isset($configRows) ? json_decode($configRows->value_string) : null;
    }

    public function history(Request $request): JsonResponse {
        $rate = $this->rateConfig;

        $message = '';
        $list = Cashier::where('user_id', Auth::user()->id)->orderBy('id', 'desc')->limit(500)->get();
        if(count($list) == 0) {
            $message = 'It currently has no activity';
            return response()->json(['success' => false, 'data' => [], 'message' => $message, 'rate' => $rate]);
        }
        return response()->json(['success' => true, 'data' => $list, 'message' => $message, 'rate' => $rate]);
    }

    public function add(StoreCasherRequest $request): JsonResponse {
        $validated = $request->validated();
        $message = 'The payment was successfully added!';
        $send = $request->input('send');
        $receive = $request->input('receive');
        $reference = $request->input('reference');
        $amount = floatval($request->input('amount'));
        $coin = $request->input('coin');
        $rate = $this->rateConfig;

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

            // Aplicar la fórmula de equivalencia a USD, similar a AddPay.jsx (347-353):

            $rateUSD = isset($rate->tableChange->bcv->usd) ? floatval($rate->tableChange->bcv->usd) : 1;
            $rateEUR = isset($rate->tableChange->bcv->eur) ? floatval($rate->tableChange->bcv->eur) : 1;

            // Calcular el monto en USD según la moneda seleccionada
            if ($amount && $coin === "USD") {
                $equivalentUSD = round($amount, 2);
            } elseif ($amount && $coin === "EUR") {
                $equivalentUSD = round($amount * ($rateEUR / $rateUSD), 2);
            } elseif ($amount && $coin === "VES") {
                $equivalentUSD = round($amount / $rateUSD, 2);
            } else {
                $equivalentUSD = 0.00;
            }


            $request->merge(['supportImageFileName' => $fileName]);
            $cashier = new Cashier;
            $cashier->user_id = Auth::user()->id;
            $cashier->amount = $equivalentUSD; // monto generado por la conversion de divisas, solo depositos
            $cashier->coin = 'USD';
            $cashier->concept = $request->input('concept');
            $cashier->reference = $request->input('reference');
            $cashier->status = $request->has('status') ? $request->input('status') : 0;
            $cashier->module = $request->input('module');
            $cashier->date_deposit = $request->input('dateDeposit');
            $cashier->entity_sender = $request->input('send');
            $cashier->entity_receiver = $request->input('receive');
            $cashier->type_operation = $request->input('operation');
            $cashier->note = $request->input('note') . ' | reference amount: ' . $request->input('amount') . ' ' . $request->input('coin');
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

    public function addDepositTicketWinner($infoBets): JsonResponse {
        $now = Carbon::now('America/Caracas');
        $currentDate = $now->format('Y-m-d');

        // $infoBets puede ser un objeto único o una colección/lista de objetos
        if ($infoBets instanceof \Illuminate\Support\Collection || is_array($infoBets)) {
            foreach ($infoBets as $bet) {
                $this->createDepositFromBet($bet, $currentDate);
            }
            \Log::info('Option IF: ' . json_encode($infoBets, JSON_PRETTY_PRINT));
        } else {
            $this->createDepositFromBet($infoBets, $currentDate);
            \Log::info('Option IELSE: ' . json_encode($infoBets, JSON_PRETTY_PRINT));
        }
        return response()->json(['success' => true]);
    }

    /**
     * Crea un registro de depósito para un ticket ganador individual.
     */
    private function createDepositFromBet($bet, $currentDate)
    {
        // Si se usa en consola, Auth::user() será null
        $userId = Auth::check() && Auth::user() ? Auth::user()->id : (isset($bet->user_id) ? $bet->user_id : null);

        if (!$userId) {
            // Opcionalmente podrías lanzar una excepción o registrar el error
            return false;
        }
        $cashier = new Cashier;
        $cashier->user_id = $userId;
        $cashier->amount = $bet->award; // monto generado por la conversion de divisas, solo depositos
        $cashier->coin = 'USD';
        $cashier->concept = 'Recharge';
        $cashier->reference = 'tkt-' . $bet->serial . '-' . $bet->lotto_id . $bet->draw_id . $bet->nticket;
        $cashier->status = 1;
        $cashier->module = 'Bets';
        $cashier->date_deposit = $currentDate;
        $cashier->entity_sender = 'Lottus';
        $cashier->entity_receiver = 'Lottus-client';
        $cashier->type_operation = 'Recharge';
        $cashier->note = 'Winner';
        $cashier->image = null;
        $cashier->description = 'Winner with: ' . $bet->number . ' - ' . $bet->name;
        return $cashier->save();
    }

}
