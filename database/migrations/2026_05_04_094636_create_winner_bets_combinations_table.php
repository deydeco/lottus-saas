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
        Schema::create('winner_bets_combinations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                ->constrained('users')
                ->onDelete('cascade');
            $table->unsignedInteger('lotto_id');
            $table->foreign('lotto_id')
                ->references('id')
                ->on('lotteries')
                ->onDelete('cascade');
            $table->string('serial')->index()->unique();
            $table->integer('total_combinations');
            $table->dateTime('date_bet');
            $table->json('correct');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('winner_bets_combinations');
    }
};
