<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('animals', function (Blueprint $table) {

            // 1. Definición de la columna 'id' como AUTO_INCREMENT
            // Debe ser unsignedBigInteger y llamamos al método autoIncrement()
            $table->unsignedBigInteger('id')->autoIncrement();

            // 2. Definición de las demás columnas
            $table->unsignedBigInteger('lotto_id');
            $table->string('number', 3);
            $table->string('name', 50);
            $table->string('color', 10);
            $table->integer('parity');
            $table->string('image', 100);
            $table->boolean('active')->default(true);
            $table->timestamps();
            $table->primary(['id', 'lotto_id', 'number', 'name']);

            // 4. Define índices.
            $table->index('name');
            $table->index('number');

        });
    }

    public function down(): void
    {
        Schema::dropIfExists('animals');
    }
};
