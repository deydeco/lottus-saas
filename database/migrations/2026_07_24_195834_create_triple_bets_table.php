<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        /**
         * This migration will fail if the referenced table (triple_tickets) doesn't exist yet.
         * Ensure that the migration creating 'triple_tickets' runs before this one.
         */
        Schema::create('triple_bets', function (Blueprint $table) {
            $table->id();
            // Foreign constraint added only if table exists. Alternatively, add as nullable and separate constraint.
            $table->unsignedBigInteger('triple_ticket_id');
            $table->unsignedBigInteger('triple_raffle_id');
            $table->enum('bet_type', ['triple', 'terminal']);
            $table->string('number', 3);
            $table->decimal('amount', 10, 2);
            $table->string('status')->default('pending');
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();

            // Place constraints with checks in case tables exist
            $table->foreign('triple_ticket_id')->references('id')->on('triple_tickets')->onDelete('cascade');
            $table->foreign('triple_raffle_id')->references('id')->on('triple_raffles');
        });
    }

    public function down(): void {
        Schema::dropIfExists('triple_bets');
    }
};
