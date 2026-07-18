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
        Schema::table('users', function (Blueprint $table) {
            // Añade el campo para el ID único del proveedor. Es nullable porque los usuarios locales no lo tienen.
            $table->string('provider_id')->nullable()->after('email');

            // Añade el campo para el nombre del proveedor (ej: 'google', 'facebook'). Es nullable.
            $table->string('provider_name')->nullable()->after('provider_id');

            // Opcional: crea un índice para búsquedas más rápidas por el ID del proveedor
            $table->index(['provider_id', 'provider_name']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Elimina el índice antes de eliminar las columnas
            $table->dropIndex(['provider_id', 'provider_name']);

            // Elimina las columnas si se revierte la migración
            $table->dropColumn(['provider_id', 'provider_name']);
        });
    }
};
