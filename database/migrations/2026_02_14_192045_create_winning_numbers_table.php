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
        Schema::create('winning_numbers', function (Blueprint $table) {
            $table->id();

            // Definición de columnas con índices
            $table->integer('lotto_id')->index();
            $table->integer('draw_id')->index();
            $table->string('number', 30)->index();

            $table->time('hour_draw');
            $table->string('name', 30);
            $table->date('date_draw');
            $table->time('hour');

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('winning_numbers');
    }
};
