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
        Schema::create('banks', function (Blueprint $table) {
            $table->id(); // Autoincremental
            $table->string('bank_name', 200);
            $table->string('type_account', 30);
            $table->string('account_number', 40)->nullable();
            $table->string('phone', 20)->nullable();
            $table->string('email', 100)->nullable();
            $table->string('titular', 100);
            $table->string('identification', 20);
            $table->boolean('mobile_payment')->default(false);
            $table->string('status')->default(true);
            $table->string('observation', 400);
            $table->timestamps();
            $table->unique(['bank_name', 'account_number', 'email']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('banks');
    }
};
