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
        Schema::create('configuration_bets_combination', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                ->constrained('users') // Se conecta a la tabla 'users'
                ->onDelete('cascade');
            $table->foreignId('lotto_id')
                ->constrained('lotteries') // Se conecta a la tabla 'lotteries de animalitos'
                ->onDelete('cascade');
            $table->decimal('base_amount_factor', 12, 2)->default(0.25)->comment('Factor multiplicados para las combinaciones');
            $table->decimal('amount_award_base', 12, 2)->default(50)->comment('Monto base del premio basado en USD');
            $table->decimal('percentage_home', 12, 2)->default(10)->comment('Porcentaje de deduccion del premio');
            $table->decimal('percentage4', 12, 2)->default(0)->comment('Porcentaje de deduccion o premio para aciertos con 4 jugadas');
            $table->decimal('percentage5', 12, 2)->default(30)->comment('Porcentaje de deduccion o premio para aciertos con 5 jugadas');
            $table->decimal('percentage6', 12, 2)->default(60)->comment('Porcentaje de deduccion o premio para aciertos con 6 jugadas');
            $table->integer('active')->default(1);
            $table->integer('numbers')->default(38)->comment('Cantidad de numeros por loterias');
            $table->string('note', 500)->nullable()->comment('Agregar nota relacionada a la configuracion personalizada');
            $table->index(
                ['lotto_id', 'user_id'],
                'cbc_lotto_user_idx'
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
        Schema::dropIfExists('configuration_bets_combination');
    }
};
