<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cash_registers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete(); // Cajero

            // Montos
            $table->decimal('opening_balance', 12, 2); // Saldo inicial
            $table->decimal('closing_balance_system', 12, 2)->default(0.00); // Saldo calculado según apuestas/premios
            $table->decimal('closing_balance_real', 12, 2)->nullable(); // Saldo reportado por el cajero al cerrar
            $table->decimal('difference', 12, 2)->default(0.00); // Descuadre (+ o -)

            // Tiempos
            $table->timestamp('opened_at');
            $table->timestamp('closed_at')->nullable();

            // Estado y observaciones
            $table->enum('status', ['open', 'closed'])->default('open');
            $table->text('notes')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cash_registers');
    }
};
