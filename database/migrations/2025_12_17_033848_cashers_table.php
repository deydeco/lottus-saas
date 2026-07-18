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
        Schema::create('cashers', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->decimal('amount', 12, 2);
            $table->string('coin', 20);
            $table->string('reference', 100);
            $table->string('concept', 200)
                  ->comment('Reembolso, Deposito, Transferencia, Retiro, Credito, Recarga');
            $table->dateTime('date_deposit');
            $table->string('entity_sender', 200);
            $table->string('entity_receiver', 200);
            $table->string('type_operation', 50);
            $table->string('module', 200);
            $table->string('description', 500)->nullable();
            $table->string('note', 500)->nullable();
            $table->integer('status')
            ->comment('0 = Pendiente, 1 = acreditado, 2 = Debitado, 3 = Rechazado, 4 = Bloqueado, 5 = Diferido');
            $table->string('image', 100)->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('cashers');
    }
};
