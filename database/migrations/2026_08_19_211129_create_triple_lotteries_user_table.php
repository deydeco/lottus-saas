<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('triple_lotteries_user', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('triple_lottery_id');
            $table->string('name');
            $table->boolean('is_active')->default(true);
            $table->string('logo');
            $table->decimal('minimum_bet', 12, 2);
            $table->decimal('maximum_bet', 12, 2);
            $table->decimal('awards_triple', 12, 2);
            $table->decimal('awards_terminal', 12, 2);
            $table->decimal('awards_termina_aprox', 12, 2);
            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
        });
    }

    public function down(): void {
        Schema::dropIfExists('triple_lotteries_user');
    }
};
