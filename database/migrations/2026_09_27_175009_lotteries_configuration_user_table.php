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
        Schema::create('lotteries_configuration_user', function (Blueprint $table) {
            $table->id('id');
            $table->foreignId('lotteries_id')->constrained()->onDelete('cascade');
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('name', 40);
            $table->decimal('awards', 12, 2);
            $table->integer('draw');
            $table->decimal('minimum_bet', 12, 2);
            $table->decimal('maximum_bet', 12, 2);
            $table->string('image', 40);
            $table->integer('active')->default(0);
            $table->string('folder', 255)->nullable();
            $table->timestamps();
            $table->primary(['id', 'name']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lotteries_configuration_user');
    }
};
