<?php

use Illuminate\Support\Facades\Http;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;
use Carbon\Carbon;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Comando 1: Se ejecuta a las :10 de cada hora, entre las 7am y las 9pm
// Schedule::command('app:update-animals-result')
//     ->hourlyAt(10) // Ejecuta exactamente en el minuto 10 de cada hora
//     // ->everyMinute() // cada minuto, solo para pruebas
//     ->between('07:00', '21:00'); // Limita el rango de 7am a 9pm


Artisan::command('telegram:send-once', function () {
    // Si la ruta utiliza GET:
    $response = Http::get(url('notification/telegram-send'));

    $this->info('Notificación enviada. Respuesta status: ' . $response->status());
})->purpose('Ejecuta la ruta notification/telegram-send una sola vez');


Schedule::command('app:update-animals-result')
    ->cron('8,17,22,27,38,47,52,57 * * * *') // Se ejecuta en el minuto 10, 15, 35 y en el 40
    ->between('07:00', '21:00')
    ->timezone('America/Caracas');

Schedule::command('app:update-animals-rr-result')
    ->cron('9,18,23,27,39,48,53,58 * * * *') // Se ejecuta en el minuto 10, 15, 35 y en el 40
    ->between('07:00', '21:00')
    ->timezone('America/Caracas');

// Se ejecuta una sola vez al día a las 7:10 AM
Schedule::command('app:update-animals-result', ['', 'ayer'])
    ->dailyAt('08:45');
Schedule::command('app:update-animals-rr-result', ['', 'ayer'])
    ->dailyAt('08:45');
Schedule::command('app:triples-result', ['ayer'])
    ->dailyAt('08:05');

// Comando 2: Se ejecuta a las :15 de cada hora, entre las 7am y las 9pm
// Schedule::command('app:ticket-winner')
//     ->hourlyAt(15) // Ejecuta exactamente en el minuto 15 de cada hora
//     ->between('07:00', '21:00'); // Limita el rango de 7am a 9pm

Schedule::command('app:ticket-winner')
    ->cron('10,13,20,22,40,43,50,55 * * * *') // Se ejecuta en el minuto 15, 20, 40, y en el 45
    ->between('08:00', '21:00')
    ->timezone('America/Caracas');

Schedule::command('app:triples-result')
    ->cron('5,10,18,20,35,40,48 * * * *')
    ->between('08:00', '23:30')
    ->timezone('America/Caracas');

Schedule::command('app:check-winners')
    ->cron('0,16,30,46 * * * *')
    ->between('08:00', '23:30')
    ->timezone('America/Caracas');


Schedule::command('app:winning-pools-tickets')
    ->cron('15 18-22 * * *') // Cada 30 minutos, comenzando a las xx:15 y xx:45
    ->between('20:00', '23:00') // Limita el rango de 8:15pm a 11:15pm
    ->timezone('America/Caracas');
