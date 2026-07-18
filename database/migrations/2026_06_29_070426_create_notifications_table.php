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
        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('type', 32); // win, deposit, withdrawal, alert, etc.
            $table->string('title', 120);
            $table->text('description')->nullable();
            $table->string('image_url')->nullable(); // Imagen relacionada opcional
            $table->string('action_url')->nullable(); // Enlace de acción relevante opcional
            $table->string('time_label', 64)->nullable(); // Ej: "2 MIN AGO", útil si deseas guardar el string mostrado
            $table->boolean('read')->default(false);
            $table->boolean('clean_all')->default(false);
            $table->timestamps();

        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};
