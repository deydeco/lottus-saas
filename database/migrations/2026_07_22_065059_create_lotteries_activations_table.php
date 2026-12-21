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
        Schema::create('lotteries_activations', function (Blueprint $table) {
            $table->id();
             $table->foreignId('user_id')
                ->constrained('users')
                ->onDelete('cascade');
            $table->foreignId('lotto_id')
                ->constrained('lotteries')
                ->onDelete('cascade');
            $table->integer('draw_id')->nullable();
            $table->integer('animal_id')->nullable();
            $table->datetime('date_to');
            $table->boolean('deactivated_lottery')->default(false);
            $table->boolean('deactivated_draw')->default(false);
            $table->boolean('deactivated_number')->default(false);

            // Indexes & possible foreign keys (add as needed)
            $table->index('user_id');
            $table->index('lotto_id');
            $table->index('draw_id');
            $table->index('animal_id');

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lotteries_activations');
    }
};
