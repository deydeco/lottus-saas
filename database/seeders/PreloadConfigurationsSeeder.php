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
                'created_at' => '2026-01-30 18:37:32',
                'updated_at' => null,
            ],
            [
                'id' => 2,
                'action' => 'MIN_BET',
                'value_numeric' => 0.10,
                'value_string' => null,
                'description' => 'Minimum bet per number',
                'status' => 1,
                'created_at' => '2026-01-30 18:37:50',
                'updated_at' => null,
            ],
            [
                'id' => 3,
                'action' => 'MIN_DEPOSIT',
                'value_numeric' => 0.50,
                'value_string' => null,
                'description' => 'Minimum deposit',
                'status' => 1,
                'created_at' => '2026-02-07 00:18:35',
                'updated_at' => '2026-02-07 00:18:35',
            ],
            [
                'id' => 4,
                'action' => 'MAX_DEPOSIT',
                'value_numeric' => 500.00,
                'value_string' => null,
                'description' => 'Maximum deposit',
                'status' => 1,
                'created_at' => '2026-02-07 00:18:35',
                'updated_at' => '2026-02-07 00:18:35',
            ],
            [
                'id' => 5,
                'action' => 'MIN_WITHDRAWAL',
                'value_numeric' => 2.50,
                'value_string' => null,
                'description' => 'Minimum withdrawal',
                'status' => 1,
                'created_at' => '2026-02-07 00:18:35',
                'updated_at' => '2026-02-07 00:18:35',
            ],
            [
                'id' => 6,
                'action' => 'MAX_WITHDRAWAL',
                'value_numeric' => 500.00,
                'value_string' => null,
                'description' => 'Maximum withdrawal',
                'status' => 1,
                'created_at' => '2026-02-07 00:18:35',
                'updated_at' => '2026-02-07 00:18:35',
            ],
            [
                'id' => 7,
                'action' => 'PAYOUT_MULTIPLIER',
                'value_numeric' => 30.00,
                'value_string' => null,
                'description' => 'Payout multiplier',
                'status' => 1,
                'created_at' => '2026-02-07 00:18:35',
                'updated_at' => '2026-02-07 00:18:35',
            ],
            [
                'id' => 8,
                'action' => 'MIN_THRESHOLD_USD',
                'value_numeric' => 500.00,
                'value_string' => null,
                'description' => 'Minimum threshold usd',
                'status' => 1,
                'created_at' => '2026-02-07 00:18:35',
                'updated_at' => '2026-02-07 00:18:35',
            ],
            [
                'id' => 9,
                'action' => 'COVERAGE_REQUIRED',
                'value_numeric' => 5.00,
                'value_string' => null,
                'description' => 'Coverage required 80%',
                'status' => 1,
                'created_at' => '2026-02-07 00:18:35',
                'updated_at' => '2026-02-07 00:18:35',
            ],
            [
                'id' => 10,
                'action' => 'RATE_BCV',
                'value_numeric' => 0.00,
                // Use a properly encoded valid JSON string for value_string
                'value_string' => json_encode([
                    [
                        "idi" => null,
                        "dateCurrent" => "2026-07-20 00:00:00",
                        "tableChange" => [
                            "bcv" => [
                                "eur" => 843.19976838,
                                "usd" => 736.9339
                            ],
                            "bdv" => [
                                "eur" => null,
                                "usd" => null
                            ]
                        ]
                    ]
                ]),
                'description' => null,
                'status' => 1,
                'created_at' => '2026-02-07 00:18:46',
                'updated_at' => '2026-07-18 00:49:04',
            ],
            [
                'id' => 11,
                'action' => 'AMOUNT_BETS_COMBINATION',
                'value_numeric' => 5.00,
                'value_string' => null,
                'description' => 'Value bets combination',
                'status' => 1,
                'created_at' => '2026-02-07 00:18:35',
                'updated_at' => '2026-02-07 00:18:35',
            ],
            [
                'id' => 21,
                'action' => 'AMOUNT_AWARD_COMBINATION_BASE',
                'value_numeric' => 50.00,
                'value_string' => null,
                'description' => 'Value award combination base (BASE(USD) * RATE_BCV)',
                'status' => 1,
                'created_at' => '2026-02-07 00:18:35',
                'updated_at' => '2026-02-07 00:18:35',
            ],
            [
                'id' => 22,
                'action' => 'AMOUNT_MIN_COMBINATION_BET',
                'value_numeric' => 0.25,
                'value_string' => null,
                'description' => 'Value minimun of bets',
                'status' => 1,
                'created_at' => '2026-02-07 00:18:35',
                'updated_at' => '2026-02-07 00:18:35',
            ],
        ];


        foreach ($configurations as $config) {
            DB::table('configurations')->updateOrInsert(['id' => $config['id']], $config);
        }
    }
}
