<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Laravel\Socialite\Facades\Socialite;
use Illuminate\Support\Facades\Auth;
use App\Models\User;

class SocialiteController extends Controller
{
    /**
     * Inicia la redirección al proveedor (Google, Facebook, Microsoft).
     */
    public function redirectToProvider($provider)
    {
        return Socialite::driver($provider)->stateless()->redirect();
    }

    /**
     * Maneja el callback del proveedor, autentica y genera el token.
     */
    public function handleProviderCallback($provider)
    {
        try {
            $userSocialite = Socialite::driver($provider)->stateless()->user();
            return $this->authenticateUser($userSocialite, $provider);
        } catch (\Exception $e) {
            return redirect(env('FRONTEND_URL') . '/login/login-error?msg=' . $e->getMessage());
        }
    }

    /**
     * Crea o actualiza el usuario y genera el token para la API (React).
     * * @param \Laravel\Socialite\Contracts\User $userSocialite
     * @param string $provider
     * @return \Illuminate\Http\RedirectResponse
     */
    public function authenticateUser($userSocialite, $provider)
    {
        if (empty($userSocialite->email)) {

            return redirect(env('FRONTEND_URL') . '/login/login-error?msg=email_required_by_provider');
        }

        $user = User::updateOrCreate([
            'provider_id' => $userSocialite->id,
            'provider_name' => $provider,
        ], [
            'name' => $userSocialite->name,
            'email' => $userSocialite->email,
            'password' => bcrypt(uniqid()),
        ]);

        Auth::login($user);
        $token = $user->createToken('social-auth-token')->plainTextToken;
        $frontendUrl = env('FRONTEND_URL') . '/login' . '?token=' . $token . '&provider=' . $provider;

        return redirect($frontendUrl);
    }
}
