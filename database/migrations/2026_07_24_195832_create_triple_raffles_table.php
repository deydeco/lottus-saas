<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('triple_raffles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('triple_lottery_id')->constrained('triple_lotteries')->onDelete('cascade');
            $table->time('draw_time');
            $table->string('draw'); // e.g. '10:00 AM'
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('triple_raffles');
    }
};
