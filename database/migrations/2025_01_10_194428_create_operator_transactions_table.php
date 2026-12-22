<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('operator_transactions', function (Blueprint $table) {
            $table->id();

            // Relación con el usuario principal / dueño
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');

            // Relación con el operador que procesó la jugada o premio
            $table->foreignId('operator_id')->constrained('operators')->onDelete('cascade');

            // Relación con la caja activa
            $table->foreignId('cash_register_id')->nullable()->constrained('cash_registers')->nullOnDelete();

            // Tipo de transacción: 'sale' (Venta de ticket) o 'payout' (Pago de premio)
            $table->enum('type', ['sale', 'payout', 'canceled'])->default('sale');

            // Método de pago de la transacción
            $table->enum('payment_method', ['cash', 'mobile_payment', 'transfer'])->default('cash');

            // Código o correlativo del Ticket/Apuesta
            $table->string('ticket_code')->index();

            // Monto de la transacción
            $table->decimal('amount', 12, 2);

            // Detalle o descripción opcional (ej: 'Venta ticket #10293' o 'Pago premio #00231')
            $table->string('description')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('operator_transactions');
    }
};
