<?php

namespace App\Http\Controllers\Box;

use App\Http\Controllers\Controller;
use App\Models\CashRegister;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;

class CashRegisterController extends Controller
{
    /**
     * Obtener el estado actual de la caja del usuario.
     */
    public function currentStatus(Request $request): JsonResponse
    {
        $activeRegister = CashRegister::where('user_id', $request->user()->id)
            ->where('status', 'open')
            ->first();

        if (!$activeRegister) {
            return response()->json([
                'is_open' => false,
                'message' => 'No hay ninguna caja abierta.'
            ]);
        }

        return response()->json([
            'is_open' => true,
            'cash_register' => $activeRegister
        ]);
    }

    /**
     * Mostrar la vista/formulario para abrir la caja.
     * Este método sólo debe aceptar GET y retornar la vista Blade necesaria,
     * o el contenido html/jsx mediante Inertia si corresponde.
     * Si NO se usa una página de apertura por GET y todo es mediante SPA/AJAX,
     * este método puede omitirse.
     */
    public function openForm(Request $request)
    {
        // Si usas InertiaJS, típicamente:
        // return Inertia::render('Box/OpenCashRegister');

        // O si retornas un blade:
        // return view('box.open-cash-register');

        // Para este ejemplo retornamos solo un 405 si se intenta llegar aquí vía GET:
        return response()->json([
            'message' => 'Método GET no permitido para abrir caja. Use POST en /cash-register/open.'
        ], 405);
    }

    /**
     * Abrir la caja (POST).
     */
    public function open(Request $request): JsonResponse
    {
        // Solo acepta método POST, pero reforzamos por seguridad.
        if (!$request->isMethod('post')) {
            return response()->json([
                'message' => 'Método no permitido.'
            ], 405);
        }

        // Verificar si ya tiene una caja abierta
        $hasOpenRegister = CashRegister::where('user_id', Auth::user()->id)
            ->where('status', true)
            ->exists();

        if ($hasOpenRegister) {
            return response()->json([
                'message' => 'Ya tienes una caja abierta activa.'
            ], 422);
        }

        // Manejar errores de validación de forma personalizada
        try {
            $validated = $request->validate([
                'initial_amount' => ['required', 'numeric', 'min:0'],
                'notes' => ['nullable', 'string', 'max:500'],
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            $errors = $e->validator->errors()->toArray();
            $message = $e->validator->errors()->first('initial_amount') ?: 'Error de validación.';
            return response()->json([
                'message' => $message,
                'errors' => $errors
            ], 422);
        }

        $cashRegister = CashRegister::create([
            'user_id' => $request->user()->id,
            'opening_balance' => $validated['initial_amount'],
            'opened_at' => Carbon::now(),
            'status' => 'open',
            'notes' => $validated['notes'] ?? null,
        ]);

        return response()->json([
            'message' => 'Caja abierta con éxito.',
            'cash_register' => $cashRegister
        ], 201);
    }

    /**
     * Cerrar la caja activa.
     */
    public function close(Request $request): JsonResponse
    {
        // Solo acepta método POST, pero reforzamos por seguridad.
        if (!$request->isMethod('post')) {
            return response()->json([
                'message' => 'Método no permitido.'
            ], 405);
        }

        // Buscar la caja abierta del usuario autenticado y con estado 'open'
        $cashRegister = CashRegister::where('user_id', $request->user()->id)
            ->where('status', 'open')
            ->first();

        if (!$cashRegister) {
            return response()->json([
                'message' => 'No hay ninguna caja abierta para cerrar.'
            ], 404);
        }

        // Validación de los datos de cierre
        try {
            $validated = $request->validate([
                'declared_cash' => ['required', 'numeric', 'min:0'],
                'declared_mobile_payment' => ['required', 'numeric', 'min:0'],
                'notes' => ['nullable', 'string', 'max:500'],
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            $errors = $e->validator->errors()->toArray();
            $message = $e->validator->errors()->first('closing_balance_real') ?: 'Error de validación.';
            return response()->json([
                'message' => $message,
                'errors' => $errors
            ], 422);
        }

        // Por defecto el balance de sistema podría ser igual al balance de apertura
        // hasta que la lógica de apuestas/premios esté implementada
        $systemCalculatedBalance = $cashRegister->opening_balance;

        // Calcular diferencia entre lo reportado realmente y lo que el sistema espera
        $difference = ($validated['declared_cash'] + $validated['declared_mobile_payment']) - $systemCalculatedBalance;

        $cashRegister->update([
            'closing_balance_system' => $systemCalculatedBalance,
            'closing_balance_real' => ($validated['declared_cash'] + $validated['declared_mobile_payment']),
            'difference' => $difference,
            'closed_at' => now(),
            'status' => 'closed',
            'notes' => $validated['notes'] ? ($cashRegister->notes . " | Cierre: " . $validated['notes']) : $cashRegister->notes,
        ]);

        return response()->json([
            'message' => 'Caja cerrada correctamente.',
            'cash_register' => $cashRegister
        ]);
    }
}
