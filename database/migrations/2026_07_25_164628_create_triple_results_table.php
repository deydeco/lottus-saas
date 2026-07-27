<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('triple_results', function (Blueprint $table) {
            $table->id();
            $table->string('lottery_name');  // Ej: TRIPLE TÁCHIRA A, CHANCE EN LÍNEA A, etc.
            $table->foreignId('lottery_id')->constrained('triple_lotteries')->onDelete('cascade');
            $table->time('draw_time');
            $table->string('draw');     // Ej: 01:00 PM, 04:30 PM, 07:00 PM
            $table->string('winning_number');// Ej: 123
            $table->string('zodiac_sign')->nullable(); // Para el signo o elemento si aplica (Ej: Leo, Tauro)
            $table->date('result_date');     // Fecha del resultado
            $table->timestamps();

            // Índice para evitar duplicar el mismo resultado en la misma fecha y hora
            $table->unique(['lottery_name', 'draw_time', 'result_date']);
        });
    }

    public function down(): void {
        Schema::dropIfExists('triple_results');
    }
};
