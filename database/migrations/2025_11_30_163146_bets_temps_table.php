<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('bets_temps', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('lotto_id'); // Clave Foránea a la tabla de Loterías
            $table->unsignedInteger('draw_id'); // Clave Foránea a la tabla de Sorteos
            $table->string('draw', 10);
            $table->time('hour_draw');
            $table->string('number', 3)->index(); // Índice simple en 'numero'
            $table->string('name', 50)->index(); // Índice simple en 'nombre'
            $table->decimal('amount', 12, 2);
            $table->date('date_bet')->index(); // Índice simple en 'fecha'
            $table->time('hour_bet');
            $table->foreignId('user_id')
                  ->constrained('users')
                  ->onDelete('cascade');
            $table->foreignId('operator_id')
                  ->constrained('operators')
                  ->onDelete('cascade');
            $table->index(['lotto_id', 'draw_id', 'user_id', 'operator_id']);
            $table->timestamps();
            $table->engine = 'InnoDB';
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bets_temps');
    }
};
