<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\JsonResponse;
use App\Models\Operator;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;


class AuthenticatedSessionController extends Controller
{
    /**
     * Display the login view.
     */
    public function create(): Response
    {
        return Inertia::render('Auth/Login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => session('status'),
        ]);
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'email' => 'required|string', // Puede ser email de usuario o username de operador
            'password' => 'required|string',
        ]);

        $loginField = $request->input('email');
        $password = $request->input('password');

        // 1. Intentar buscar si es un Operador
        $operator = Operator::where('username', $loginField)->orWhere('name', $loginField)->first();

        if ($operator) {
            // Validar si el operador está activo (1 = Activo, 0 = Inactivo)
            if ($operator->status !== 'active') {
                return back()->withErrors([
                    'email' => 'Tu cuenta de operador está inactiva.',
                ]);
            }

            // Validar contraseña del operador
            if (Hash::check($password, $operator->password)) {
                // Autenticamos al usuario administrador asociado al operador
                Auth::loginUsingId($operator->user_id);

                $request->session()->regenerate();

                // Guardamos el tipo de usuario y el objeto completo del operador en la sesión
                $request->session()->put('user_type', 'operador');
                $request->session()->put('operator', $operator);

                return redirect()->intended(route('dashboard', absolute: false));
            }
        }

        // 2. Si no es operador, flujo normal de usuario (Customer)
        $loginRequest = LoginRequest::createFrom($request);

        try {
            $loginRequest->authenticate();
        } catch (\Illuminate\Validation\ValidationException $e) {
            return back()->withErrors([
                'email' => 'Estas credenciales no coinciden con nuestros registros.',
            ]);
        }

        $request->session()->regenerate();

        // Limpiamos cualquier sesión previa de operador y asignamos customer
        $request->session()->forget('operator');
        $request->session()->put('user_type', 'customer');

        return redirect()->intended(route('dashboard', absolute: false));
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }


    public function share1(Request $request): array
    {
        return array_merge(parent::share($request), [
            'auth' => [
                'user' => Auth::user(),
                'user_type' => session('user_type'),
                'operator' => session('operator'), // Aquí viajan todos los datos de la tabla operators
            ],
        ]);
    }

   public function share(Request $request): JsonResponse
    {
        return array_merge(parent::share($request), [

            'auth' => [
                'user' => Auth::user(),
                'user_type' => session('user_type'),
                'operator' => session('operator'), // Aquí viajan todos los datos de la tabla operators
            ],
        ]);
    }
}
