<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('triple_tickets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('ticket_code')->unique(); // Guardará la secuencia: '100001', '100002', etc.
            $table->decimal('total_amount', 10, 2);
            $table->string('status')->default('active'); // Estados: 'active', 'cancelled', 'won'
            $table->timestamp('paid_at')->nullable(); // Guardará la fecha/hora en que se paga al ganador
            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('triple_tickets');
    }
};
