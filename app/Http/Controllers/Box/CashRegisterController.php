<?php

namespace App\Http\Controllers\Box;

use App\Http\Controllers\Controller;
use App\Models\CashRegister;
use App\Models\Operator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Exception;

class CashRegisterController extends Controller
{
    /**
     * Obtener los operadores vinculados al usuario autenticado.
     * NOTA: Para acceder desde frontend, la ruta es /box/operators,
     * no /user/operators.
     */
    public function getOperators(Request $request): JsonResponse
    {
        // Aclaración: Si recibes "The route user/operators could not be found."
        // es porque la ruta correcta definida es /box/operators,
        // ve routes/web.php: Route::get('/box/operators', ...

        $operators = Operator::where('user_id', $request->user()->id)
            ->where('status', 'active')
            ->select(['id', 'name', 'username'])
            ->get();

        return response()->json($operators);
    }

    /**
     * Obtener el estado actual de la caja del usuario.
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

            // Hay que evitar llamar a una relación que no exista en el modelo CashRegister.
            // En vez de with('operator'), hacemos el join manualmente para obtener los datos del operador.
            $activeRegister = CashRegister::where('user_id', $user->id)
                ->where('status', 'open')
                ->first();

            if (!$activeRegister) {
                return response()->json([
                    'is_open' => false,
                    'message' => 'No hay ninguna caja abierta.'
                ]);
            }

            // Buscar información del operador asociada (puede venir null)
            $operator = null;
            if ($activeRegister->operator_id) {
                $operatorModel = Operator::select('id', 'name', 'username')
                    ->where('id', $activeRegister->operator_id)
                    ->first();
                $operator = $operatorModel ? [
                    'id' => $operatorModel->id,
                    'name' => $operatorModel->name,
                    'username' => $operatorModel->username
                ] : null;
            }

            // Devolver solo los campos relevantes más el operador (si existe)
            $cash_register = $activeRegister->toArray();
            $cash_register['operator'] = $operator;

            return response()->json([
                'is_open' => true,
                'cash_register' => $cash_register
            ]);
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

        // 1. Verificar si el usuario principal ya posee una caja abierta
        $hasOpenRegister = CashRegister::where('user_id', $request->user()->id)
            ->where('status', 'open')
            ->exists();

        if ($hasOpenRegister) {
            return response()->json([
                'message' => 'Ya tienes una caja activa abierta.'
            ], 422);
        }

        // 2. Validar los datos recibidos desde la vista React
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
            'opened_at'        => Carbon::now(),
            'status'          => 'open',
            'notes'           => ($validated['notes'] ?? '') . " | Turno: " . $validated['turno'],
        ]);

        // 5. Retornar la respuesta adaptable al frontend React
        return response()->json([
            'message'        => 'Caja abierta con éxito.',
            'id'             => $cashRegister->id,
            'initial_amount' => $cashRegister->opening_balance,
            'operator'       => [
                'id'       => $operator->id,
                'name'     => $operator->name,
                'username' => $operator->username,
            ],
            'movimientos'    => [],
            'cash_register'  => $cashRegister
        ], 201);
    }

    /**
     * Cerrar la caja activa.
     */
    public function close(Request $request): JsonResponse
    {
        if (!$request->isMethod('post')) {
            return response()->json(['message' => 'Método no permitido.'], 405);
        }

        $cashRegister = CashRegister::where('user_id', $request->user()->id)
            ->where('status', 'open')
            ->first();

        if (!$cashRegister) {
            return response()->json([
                'message' => 'No hay ninguna caja abierta para cerrar.'
            ], 404);
        }

        try {
            $validated = $request->validate([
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

        // Lógica de cálculo acumulado (Modificar según se integren ventas/premios)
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
}
