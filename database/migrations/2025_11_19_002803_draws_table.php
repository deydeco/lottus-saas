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
        Schema::create('draws', function (Blueprint $table) {
            $table->id('id');
            $table->integer('lotto_id');
            $table->integer('number_draws');
            $table->string('description', 40)->nullable();
            $table->time('hours');
            $table->integer('active');
            $table->timestamps();
            $table->primary(['id','lotto_id','hours']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('draws');
    }
};
