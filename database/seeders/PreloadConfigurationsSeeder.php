<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class PreloadConfigurationsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $configurations = [
            [
                'id' => 1,
                'action' => 'MAX_BET',
                'value_numeric' => 10.00,
                'value_string' => null,
                'description' => 'Maximum bet per number',
                'status' => 1,
                'created_at' => '2026-01-30 14:37:32',
                'updated_at' => null,
            ],
            [
                'id' => 2,
                'action' => 'MIN_BET',
                'value_numeric' => 0.10,
                'value_string' => null,
                'description' => 'Minimum bet per number',
                'status' => 1,
                'created_at' => '2026-01-30 14:37:50',
                'updated_at' => null,
            ],
            [
                'id' => 3,
                'action' => 'MIN_DEPOSIT',
                'value_numeric' => 0.50,
                'value_string' => null,
                'description' => 'Minimum deposit',
                'status' => 1,
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 4,
                'action' => 'MAX_DEPOSIT',
                'value_numeric' => 500.00,
                'value_string' => null,
                'description' => 'Maximum deposit',
                'status' => 1,
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 5,
                'action' => 'MIN_WITHDRAWAL',
                'value_numeric' => 2.50,
                'value_string' => null,
                'description' => 'Minimum withdrawal',
                'status' => 1,
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 6,
                'action' => 'MAX_WITHDRAWAL',
                'value_numeric' => 500.00,
                'value_string' => null,
                'description' => 'Maximum withdrawal',
                'status' => 1,
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 7,
                'action' => 'PAYOUT_MULTIPLIER',
                'value_numeric' => 30.00,
                'value_string' => null,
                'description' => 'Payout multiplier',
                'status' => 1,
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 8,
                'action' => 'MIN_THRESHOLD_USD',
                'value_numeric' => 5.00,
                'value_string' => null,
                'description' => 'Minimum threshold usd',
                'status' => 1,
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 9,
                'action' => 'COVERAGE_REQUIRED',
                'value_numeric' => 0.80,
                'value_string' => null,
                'description' => 'Coverage required 80%',
                'status' => 1,
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
        ];

        foreach ($configurations as $config) {
            DB::table('configurations')->updateOrInsert(['id' => $config['id']], $config);
        }
    }
}
