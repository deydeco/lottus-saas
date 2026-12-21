<?php

namespace App\Http\Controllers\Box;

use App\Http\Controllers\Controller;
use App\Models\CashRegister;
use App\Models\Operator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Exception;

class CashRegisterController extends Controller
{
    /**
     * Obtener los operadores vinculados al usuario autenticado.
     */
    public function getOperators(Request $request): JsonResponse
    {
        $operators = Operator::where('user_id', $request->user()->id)
            ->where('status', 'active')
            ->select(['id', 'name', 'username'])
            ->get();

        return response()->json($operators);
    }

    /**
     * Devuelve el operador activo actualmente utilizado por el usuario autenticado.
     * Puede ser llamado desde otros controladores.
     * Retorna el objeto Operator o null si no hay operador activo.
     *
     * @param \Illuminate\Contracts\Auth\Authenticatable|int|null $user El usuario autenticado o su ID (opcional, intenta con auth user si es null)
     * @return Operator|null
     */
    public static function getActiveOperator($user = null)
    {
        // Si se pasa id, buscar el usuario actual
        if (is_numeric($user)) {
            $userId = $user;
        } elseif ($user && isset($user->id)) {
            $userId = $user->id;
        } else {
            $user = auth()->user();
            $userId = $user ? $user->id : null;
        }

        if (!$userId) {
            return null;
        }

        // Buscar la última caja abierta para este usuario, y tomar su operador_id
        $register = CashRegister::where('user_id', $userId)
            ->where('status', 'open')
            ->orderByDesc('id')
            ->first();

        if (!$register || !$register->operator_id) {
            return null;
        }

        // Devolver el operador activo
        return Operator::where('id', $register->operator_id)->where('status', 'active')->first();
    }


    /**
     * Obtener el estado actual de la caja para UN OPERADOR ESPECÍFICO en este equipo/navegador.
     * Ejemplo de consumo desde React: GET /box/status?operator_id=2
     *
     * CORREGIDO: Ahora sí toma en cuenta correctamente el estado cerrado y NO muestra caja como abierta tras el cierre.
     */
    public function currentStatus(Request $request): JsonResponse
    {
        try {
            $user = $request->user();
            if (!$user) {
                return response()->json([
                    'is_open' => false,
                    'message' => 'Usuario no autenticado.'
                ], 401);
            }

            $operatorId = $request->query('operator_id');

            if ($operatorId) {
                // Buscar la caja MÁS RECIENTE (no solo abierta), por usuario y operador
                $register = CashRegister::where('user_id', $user->id)
                    ->where('operator_id', $operatorId)
                    ->orderByDesc('id')
                    ->first();
            } else {
                // Buscar la caja MÁS RECIENTE (de cualquier operador)
                $register = CashRegister::where('user_id', $user->id)
                    ->orderByDesc('id')
                    ->first();
            }

            if (!$register) {
                return response()->json([
                    'is_open' => false,
                    'message' => 'No hay ninguna caja registrada para este operador/usuario.'
                ]);
            }

            // Cargar datos reducidos del operador si existe
            $operatorModel = null;
            if ($register->operator_id) {
                $operatorModel = Operator::select('id', 'name', 'username')
                    ->where('id', $register->operator_id)
                    ->first();
            }

            $cash_register = $register->toArray();
            $cash_register['operator'] = $operatorModel ? [
                'id'       => $operatorModel->id,
                'name'     => $operatorModel->name,
                'username' => $operatorModel->username
            ] : null;

            // Si la caja está ABIERTA
            if ($register->status === 'open') {
                return response()->json([
                    'is_open' => true,
                    'cash_register' => $cash_register
                ]);
            } else {
                // Si la caja está cerrada o con otro estado, NUNCA retornar como abierta
                return response()->json([
                    'is_open' => false,
                    'cash_register' => $cash_register,
                    'message' => 'No hay ninguna caja abierta para este operador.'
                ]);
            }
        } catch (Exception $e) {
            return response()->json([
                'is_open' => false,
                'message' => 'Error interno en el servidor: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Abrir la caja (POST) e iniciar sesión del operador.
     */
    public function open(Request $request): JsonResponse
    {
        if (!$request->isMethod('post')) {
            return response()->json(['message' => 'Método no permitido.'], 405);
        }

        // 1. Validar los datos recibidos desde la vista React
        try {
            $validated = $request->validate([
                'initial_amount'    => ['required', 'numeric', 'min:0'],
                'turno'             => ['required', 'string'],
                'operator_id'       => ['required', 'exists:operators,id'],
                'operator_username' => ['required', 'string'],
                'operator_password' => ['required', 'string'],
                'notes'             => ['nullable', 'string', 'max:500'],
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->validator->errors()->first() ?: 'Error de validación.',
                'errors'  => $e->validator->errors()->toArray()
            ], 422);
        }

        // 2. Verificar si ESTE OPERADOR ESPECÍFICO ya posee una caja abierta en cualquier equipo
        $operatorHasOpenRegister = CashRegister::where('operator_id', $validated['operator_id'])
            ->where('status', 'open')
            ->exists();

        if ($operatorHasOpenRegister) {
            return response()->json([
                'message' => 'El operador seleccionado ya tiene una caja abierta activa en otra sesión o equipo.'
            ], 422);
        }

        // 3. Buscar y Autenticar al Operador
        $operator = Operator::where('id', $validated['operator_id'])
            ->where('user_id', $request->user()->id)
            ->first();

        if (!$operator) {
            return response()->json([
                'message' => 'El operador seleccionado no está asociado a su cuenta.'
            ], 403);
        }

        if ($operator->status !== 'active') {
            return response()->json([
                'message' => 'El operador seleccionado se encuentra inactivo.'
            ], 422);
        }

        // Validar contraseña del operador
        if (!Hash::check($validated['operator_password'], $operator->password)) {
            return response()->json([
                'message' => 'Contraseña del operador incorrecta.'
            ], 401);
        }

        // 4. Registrar la Apertura de Caja
        $cashRegister = CashRegister::create([
            'user_id'         => $request->user()->id,
            'operator_id'     => $operator->id,
            'opening_balance' => $validated['initial_amount'],
            'opened_at'       => Carbon::now(),
            'status'          => 'open',
            'notes'           => $operator->name,
        ]);

        // 5. Retornar la respuesta
        return response()->json([
            'message'        => 'Caja abierta con éxito.',
            'id'             => $cashRegister->id,
            'initial_amount' => $cashRegister->opening_balance,
            'operator'       => [
                'id'       => $operator->id,
                'name'     => $operator->name,
                'username' => $operator->username,
            ],
            'movimientos'   => [],
            'cash_register'  => $cashRegister
        ], 201);
    }

    /**
     * Cerrar la caja activa del operador en sesión.
     */
    public function close(Request $request): JsonResponse
    {
        if (!$request->isMethod('post')) {
            return response()->json(['message' => 'Método no permitido.'], 405);
        }

        try {
            $validated = $request->validate([
                'operator_id'             => ['required', 'exists:operators,id'],
                'declared_cash'           => ['required', 'numeric', 'min:0'],
                'declared_mobile_payment' => ['required', 'numeric', 'min:0'],
                'notes'                   => ['nullable', 'string', 'max:500'],
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->validator->errors()->first() ?: 'Error de validación.',
                'errors'  => $e->validator->errors()->toArray()
            ], 422);
        }

        // Buscar la caja abierta correspondiente a ESTE usuario y ESTE operador
        $cashRegister = CashRegister::where('user_id', $request->user()->id)
            ->where('operator_id', $validated['operator_id'])
            ->where('status', 'open')
            ->first();

        if (!$cashRegister) {
            return response()->json([
                'message' => 'No hay ninguna caja abierta registrada para este operador.'
            ], 404);
        }

        // Lógica de cálculo acumulado
        $expectedCash = $cashRegister->opening_balance;
        $expectedPm   = 0;

        $difEfectivo = $validated['declared_cash'] - $expectedCash;
        $difPm       = $validated['declared_mobile_payment'] - $expectedPm;
        $difTotal    = $difEfectivo + $difPm;

        $cashRegister->update([
            'closing_balance_system' => $expectedCash + $expectedPm,
            'closing_balance_real'   => ($validated['declared_cash'] + $validated['declared_mobile_payment']),
            'difference'             => $difTotal,
            'closed_at'              => Carbon::now(),
            'status'                 => 'closed',
            'notes'                  => $validated['notes'] ? ($cashRegister->notes . " | Cierre: " . $validated['notes']) : $cashRegister->notes,
        ]);

        return response()->json([
            'message'          => 'Caja cerrada correctamente.',
            'expected_cash'    => $expectedCash,
            'expected_pm'      => $expectedPm,
            'declared_cash'    => (float) $validated['declared_cash'],
            'declared_pm'      => (float) $validated['declared_mobile_payment'],
            'difference_cash'  => $difEfectivo,
            'difference_pm'    => $difPm,
            'difference_total' => $difTotal,
            'notes'            => $validated['notes'] ?? '',
            'cash_register'    => $cashRegister
        ]);
    }

    /**
     * Obtiene el resumen y movimientos del turno activo o indicado.
     * GET /operator/active-sales
     */
    public function activeSales(Request $request): JsonResponse
    {
        $user = $request->user();
        $registerId = $request->query('cash_register_id');

        $register = CashRegister::where('user_id', $user->id)
            ->when($registerId, fn ($q) => $q->where('id', $registerId), fn ($q) => $q->orderByDesc('id'))
            ->first();

        if (!$register) {
            return response()->json([
                'success' => true,
                'data' => [
                    'cash_register_id' => null,
                    'operator' => null,
                    'summary' => null,
                    'transactions' => [],
                    'message' => 'No hay movimientos registrados.',
                ],
            ]);
        }

        $operator = $register->operator_id
            ? Operator::select('id', 'name', 'username')->find($register->operator_id)
            : null;

        // Si tienes relación o modelo de movimientos/tickets en tu turno, cárgalos aquí:
        // $transactions = collect([]);
        $transactions = method_exists($register, 'transactions')
            ? $register->transactions()->latest()->get()
            : collect([]);

        $salesCash = $transactions->where('type', 'sale')->where('payment_method', 'cash')->sum('amount');
        $salesMobile = $transactions->where('type', 'sale')->where('payment_method', 'mobile_payment')->sum('amount');
        $grossSales = $transactions->where('type', 'sale')->sum('amount');
        $totalPayouts = $transactions->whereIn('type', ['payout', 'egreso'])->sum('amount');
        $canceledMovs = $transactions->where('type', 'canceled');

        return response()->json([
            'success' => true,
            'data' => [
                'cash_register_id' => $register->id,
                'operator' => $operator,
                'summary' => [
                    'gross_sales' => (float) $grossSales,
                    'total_payouts' => (float) $totalPayouts,
                    'sales_cash' => (float) $salesCash,
                    'sales_mobile_payment' => (float) $salesMobile,
                    'canceled_count' => $canceledMovs->count(),
                    'canceled_amount' => (float) $canceledMovs->sum('amount'),
                ],
                'transactions' => $transactions,
                'message' => $transactions->isEmpty() ? 'No hay transacciones registradas.' : '',
            ],
        ]);
    }

    /**
     * Lista turnos para auditoría de administrador.
     * GET /box/shifts
     */
    public function shifts(Request $request): JsonResponse
    {
        $shifts = CashRegister::where('user_id', $request->user()->id)
            ->orderByDesc('id')
            ->limit(50)
            ->get()
            ->map(function ($reg) {
                $op = $reg->operator_id
                    ? Operator::select('id', 'name', 'username')->find($reg->operator_id)
                    : null;
                return [
                    'id' => $reg->id,
                    'operator_id' => $reg->operator_id,
                    'operator_name' => $op?->name ?? 'Operador',
                    'operator' => $op,
                    'opening_balance' => (float) $reg->opening_balance,
                    'difference' => (float) ($reg->difference ?? 0),
                    'status' => $reg->status,
                    'opened_at' => $reg->opened_at,
                    'closed_at' => $reg->closed_at,
                ];
            });

        return response()->json(['data' => $shifts]);
    }

    /**
     * Aprueba y audita un cierre pendiente.
     * POST /box/shifts/{id}/approve
     */
    public function approveShift(Request $request, int $id): JsonResponse
    {
        $register = CashRegister::where('user_id', $request->user()->id)
            ->where('id', $id)
            ->firstOrFail();

        $register->update([
            'status' => 'closed',
            'closed_at' => $register->closed_at ?? Carbon::now(),
        ]);

        return response()->json([
            'message' => 'Turno aprobado correctamente.',
            'cash_register' => $register,
        ]);
    }
}
