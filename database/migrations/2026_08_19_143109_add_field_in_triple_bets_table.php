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
        Schema::table('triple_bets', function (Blueprint $table) {
            $table->decimal('award', 12, 2)->nullable()->after('bet_type');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('triple_bets', function (Blueprint $table) {
            $table->dropColumn('award');
        });
    }
};
