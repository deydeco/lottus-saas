<?php

namespace App\Providers;

use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;
use Laravel\Socialite\Facades\Socialite;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (
            $this->app->environment('production')
            || request()->header('x-forwarded-proto') === 'https'
        ) {
            URL::forceScheme('https');
            Vite::useStyleTagAttributes(fn () => ['rel' => 'stylesheet']);
        }

        Vite::prefetch(concurrency: 3);

        // ESTE BLOQUE DE CÓDIGO FUERZA EL REGISTRO DEL DRIVER 'microsoft'
        if (\class_exists(Socialite::class)) {
            // Utilizamos el nombre 'microsoft' para que coincida con tu config/services.php
            Socialite::extend('microsoft', function ($app) {
                return $app['Laravel\Socialite\Contracts\Factory']->buildProvider(
                    \SocialiteProviders\Microsoft\Provider::class,
                    $app['config']['services.microsoft']
                );
            });
        }
    }
}
