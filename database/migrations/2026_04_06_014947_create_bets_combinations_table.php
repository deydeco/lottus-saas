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
        Schema::create('bets_combinations', function (Blueprint $table) {
            $table->id();
            // $table->integer('user_id')->unsigned(); // Clave Foránea a la tabla de Usuarios
            $table->foreignId('user_id')
                    ->constrained('users') // Se conecta a la tabla 'users'
                    ->onDelete('cascade');
            $table->string('lottery', 60)->index(); // Índice simple en 'nombre'
            $table->json('combination');
            $table->decimal('amount', 12, 2);
            $table->string('serial')->index();
            $table->date('date_bet')->index(); // Índice simple en 'fecha'
            $table->time('hour_bet');
            $table->integer('position')->nullable();
            $table->integer('paid')->default(0);
            $table->decimal('award', 12, 2)->default(0.00);
            $table->integer('prize')->default(0);
            $table->decimal('base_amount_factor', 12, 2)->default(0.25);
            $table->index(['lotto_id', 'user_id']);
            $table->timestamps();
            $table->engine = 'InnoDB';
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bets_combinations');
    }
};
