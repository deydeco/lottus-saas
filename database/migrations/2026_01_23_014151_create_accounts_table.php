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
        Schema::create('accounts', function (Blueprint $table) {
            $table->id();

            // Campos solicitados
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('account_number')->nullable(); // Único para evitar duplicados
            $table->string('bank_name');
            $table->string('email')->nullable();
            $table->string('identification'); // Cédula o RIF
            $table->boolean('mobile_payment')->default(false); // ¿Acepta pago móvil?
            $table->string('phone')->nullable();
            $table->string('titular');
            $table->string('type')->nullable(); // Ejemplo: Corriente, Ahorro
            $table->string('status')->default(true); // Ejemplo: active, inactive
            $table->string('third_party_account')->default(false); // Ejemplo: active, inactive

            $table->timestamps(); // Crea created_at y updated_at
            $table->unique(['user_id', 'bank_name', 'account_number', 'email']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('accounts');
    }
};
