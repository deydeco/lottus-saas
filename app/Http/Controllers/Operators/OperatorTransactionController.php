<?php

namespace App\Http\Controllers\Operators;

use App\Http\Controllers\Controller;
use App\Models\CashRegister;
use App\Models\OperatorTransaction;
use App\Models\Operator; // Import the Operator model
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class OperatorTransactionController extends Controller
{
    /**
     * Endpoint Principal: Obtener las ventas e historial del operador activo en la caja actual.
     */
    public function getActiveOperatorSales(Request $request): JsonResponse
    {
        // 1. Obtener la caja activa del usuario autenticado (sin relación operator)
        $activeRegister = CashRegister::where('user_id', $request->user()->id)
            ->where('status', 'open')
            ->first();

        // Valida que exista una caja activa y que tenga un operador asociado.
        if (!$activeRegister || !$activeRegister->operator_id) {
            return response()->json([
                'success' => false,
                'message' => __('No active operator registered to close the box.'),
            ], 404);
        }

        // Buscar el operador directamente por ID
        $operator = Operator::select('id', 'name', 'username')->find($activeRegister->operator_id);

        // 2. Consultar las transacciones del operador activo en la caja activa
        $query = OperatorTransaction::query()
            ->where('cash_register_id', $activeRegister->id)
            ->where('operator_id', $activeRegister->operator_id);

        // Obtener totales discriminados
        $totalVentas = (clone $query)->where('type', 'sale')->sum('amount');
        $totalVentasEfectivo = (clone $query)->where('type', 'sale')
            ->where('payment_method', 'cash')->sum('amount');
        $totalVentasPagoMovil = (clone $query)->where('type', 'sale')
            ->where('payment_method', 'mobile_payment')->sum('amount');

        // Consideramos tanto 'payout' como 'canceled' como dinero devuelto
        $totalPayout = (clone $query)->where('type', 'payout')->sum('amount');
        $totalCanceled = (clone $query)->where('type', 'canceled')->sum('amount');
        $totalPremiosPagados = $totalPayout + $totalCanceled;

        // Listado de historial de transacciones para la sesión actual
        $transactions = (clone $query)->orderBy('created_at', 'desc')->get();

        // Si no hay transacciones, devolver estructura vacía pero datos de resumen
        $responseData = [
            'operator' => $operator,
            'cash_register_id' => $activeRegister->id,
            'summary' => [
                'total_sales' => (float) $totalVentas,
                'sales_cash' => (float) $totalVentasEfectivo,
                'sales_mobile_payment' => (float) $totalVentasPagoMovil,
                'total_payouts' => (float) $totalPremiosPagados,
                'net_balance' => (float) ($totalVentas - $totalPremiosPagados),
            ],
            'transactions' => $transactions,
        ];

        if ($transactions->isEmpty()) {
            $responseData['transactions'] = [];
            $responseData['message'] = __('No transactions.');
        }

        return response()->json([
            'success' => true,
            'data' => $responseData
        ]);
    }

    /**
     * Registrar una nueva venta o pago de premio.
     */
    /**
     * Registrar una nueva venta o pago de premio.
     *
     * Permite ser llamado desde un controlador directamente (con un arreglo de datos)
     * o seguir funcionando desde una petición HTTP (Request).
     *
     * @param array|Request $data         Puede ser un array de datos validados o un Request.
     * @param \Illuminate\Contracts\Auth\Authenticatable|null $user  El usuario autenticado (opcional).
     * @param bool $raw                   Si se solicita la entidad o el JsonResponse (default true = Json).
     * @return JsonResponse|OperatorTransaction
     */
    public function store($data, $user = null, $raw = false)
    {

        // Permitir uso desde un Request o desde un array directo
        if ($data instanceof Request) {
            $validated = $data->validate([
                'type'           => ['required', 'in:sale,payout,canceled'],
                'payment_method' => ['required', 'in:cash,mobile_payment,transfer'],
                'ticket_code'    => ['required', 'string', 'max:50'],
                'amount'         => ['required', 'numeric', 'min:0.01'],
                'description'    => ['nullable', 'string', 'max:255'],
            ]);
            $usuario = Auth::user() ?: $data->user();
        } else {
            // Array simple recibido desde otro método
            // (Debe incluir al menos todos los campos requeridos, incluida la instancia de usuario)
            $validated = [
                'type'           => $data['type']           ?? null,
                'payment_method' => $data['payment_method'] ?? null,
                'ticket_code'    => $data['ticket_code']    ?? null,
                'amount'         => $data['amount']         ?? null,
                'description'    => $data['description']    ?? null,
            ];
            $usuario = $user;
        }

        if (!$usuario) {
            if ($data instanceof Request) {
                // Caso petición, responder como antes
                return response()->json(['message' => 'Usuario no autenticado'], 422);
            }
            throw new \InvalidArgumentException('Debe proveerse el usuario autenticado.');
        }


        // Verificar la caja abierta
        $activeRegister = CashRegister::where('user_id', $usuario->id)
            ->where('status', 'open')
            ->first();

        if (!$activeRegister || !$activeRegister->operator_id) {

            $response = [
                'message' => 'No se puede registrar la transacción sin una caja abierta.'
            ];

            // Normalizar a un array tipo Request si viene en ese formato
            if (is_array($data)) {
                // Si fue invocado internamente, arrojar excepción para manejo externo
                throw new \Exception($response['message']);
            } else {
                // Petición HTTP Request
                return response()->json($response, 422);
            }
        }

        $transaction = OperatorTransaction::create([
            'user_id'          => $usuario->id,
            'operator_id'      => $activeRegister->operator_id,
            'cash_register_id' => $activeRegister->id,
            'type'             => $validated['type'],
            'payment_method'   => $validated['payment_method'],
            'ticket_code'      => $validated['ticket_code'],
            'amount'           => $validated['amount'],
            'description'      => $validated['description'] ?? null,
        ]);

        // Permitir retornar el objeto puro o el JsonResponse como antes
        if ($data instanceof Request || !$raw) {
            return response()->json([
                'message'     => 'Transacción registrada correctamente.',
                'transaction' => $transaction
            ], 201);
        }
        return $transaction;
    }


    public function addSaleOperator($transactionData) {
        $registerTransaction = new OperatorTransactionController;
        $fakeRequest = new \Illuminate\Http\Request();
        $fakeRequest->replace($transactionData);
        // Corregido: Se elimina el uso de $request no definido
        // Se asume que OperatorTransactionController::store puede funcionar sólo con los datos en $fakeRequest
        $result = $registerTransaction->store($fakeRequest);
        // Si store retorna una respuesta con success true, lo reflejamos
        if (method_exists($result, 'getData')) {
            $data = $result->getData();
            if (isset($data->success) && $data->success === true) {
                return true;
            }
        }
        return false;
    }
}
