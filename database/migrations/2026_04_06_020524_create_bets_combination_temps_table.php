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
        Schema::create('bets_combination_temps', function (Blueprint $table) {
            $table->id();
            $table->integer('lotto_id')->unsigned(); // Clave Foránea a la tabla de Loterías
            $table->integer('draw_id')->unsigned(); // Clave Foránea a la tabla de Sorteos
            $table->string('draw', 10);
            $table->time('hour_draw');
            $table->string('number', 3)->index(); // Índice simple en 'numero'
            $table->string('name', 20)->index(); // Índice simple en 'nombre'
            $table->decimal('amount', 12, 2);
            $table->date('date_bet')->index(); // Índice simple en 'fecha'
            $table->time('hour_bet');
            $table->foreignId('user_id')
                ->constrained('users') // Se conecta a la tabla 'users'
                ->onDelete('cascade');
            $table->foreignId('operator_id')
                ->constrained('operators')
                ->onDelete('cascade');
            // Shorten the manually created composite index name to avoid SQL identifier length errors
            $table->index(
                ['lotto_id', 'draw_id', 'user_id', 'operator_id'],
                'bc_tmp_lotto_draw_user_op_idx'
            );
            $table->timestamps();
            $table->engine = 'InnoDB';
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bets_combination_temps');
    }
};
