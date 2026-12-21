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
        Schema::create('bets', function (Blueprint $table) {
            $table->id();
            $table->integer('lotto_id')->unsigned(); // Clave Foránea a la tabla de Loterías
            $table->integer('draw_id')->unsigned(); // Clave Foránea a la tabla de Sorteos
            $table->string('draw', 10);
            $table->string('number', 3)->index(); // Índice simple en 'numero'
            $table->string('name', 50)->index(); // Índice simple en 'nombre'
            $table->decimal('amount', 12, 2);
            $table->date('date_bet')->index(); // Índice simple en 'fecha'
            $table->time('hour_bet');
            $table->foreignId('user_id')
                    ->constrained('users') // Se conecta a la tabla 'users'
                    ->onDelete('cascade');
            $table->string('serial')->index();
            $table->integer('nticket');
            $table->integer('prize')->default(0)->comment('Aqui se colocara  0/1 si es un ticket ganador o no');
            $table->decimal('award', 12, 2)->comment('Aqui se colocará el premio si el numero es ganador, y sera multiplicado por el monto de apuesta');
            $table->integer('paid')->default(0)->comment('Aqui se colocara  0/1 si es un ticket pagado o no');
            $table->index(['lotto_id', 'draw_id', 'user_id']);
            $table->timestamps();
            $table->engine = 'InnoDB';
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bets');
    }
};
