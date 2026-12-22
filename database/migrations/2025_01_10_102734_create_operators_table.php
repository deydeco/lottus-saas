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
        Schema::create('operators', function (Blueprint $table) {
            $table->id();

            // Relación con el usuario principal / dueño de la caja
            $table->foreignId('user_id')
                  ->constrained('users')
                  ->onDelete('cascade');

            $table->string('name');                      // Nombre del Operador / Taquillero
            $table->string('username')->unique();        // Usuario de acceso para la sesión de apuestas
            $table->string('password');                  // Contraseña cifrada
            $table->enum('status', ['active', 'inactive'])->default('active');
            $table->timestamps();
        });

        // Opcional: Agregar operador a la tabla de aperturas de caja
        if (Schema::hasTable('cash_registers')) {
            Schema::table('cash_registers', function (Blueprint $table) {
                $table->foreignId('operator_id')->nullable()->constrained('operators')->nullOnDelete();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('cash_registers')) {
            Schema::table('cash_registers', function (Blueprint $table) {
                $table->dropForeign(['operator_id']);
                $table->dropColumn('operator_id');
            });
        }
        Schema::dropIfExists('operators');
    }
};
