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
        Schema::table('triple_lotteries', function (Blueprint $table) {
            $table->decimal('minimum_bet', 12, 2)->nullable()->after('logo');
            $table->decimal('maximum_bet', 12, 2)->nullable()->after('minimum_bet');
            $table->decimal('awards_triple', 12, 2)->nullable()->after('maximum_bet');
            $table->decimal('awards_terminal', 12, 2)->nullable()->after('awards_triple');
            $table->decimal('awards_termina_aprox', 12, 2)->nullable()->after('awards_terminal');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('triple_lotteries', function (Blueprint $table) {
            $table->dropColumn('minimum_bet');
            $table->dropColumn('maximum_bet');
            $table->dropColumn('awards_triple');
            $table->dropColumn('awards_terminal');
            $table->dropColumn('awards_termina_aprox');
        });
    }
};
