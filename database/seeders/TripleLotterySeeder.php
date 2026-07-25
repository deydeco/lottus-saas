<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\TripleLottery;
use App\Models\TripleRaffle;

class TripleLotterySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Definición de las loterías y sus respectivos sorteos/horarios
        $data = [
            [
                'name' => 'Triple Táchira A',
                'raffles' => ['10:10 PM'],
            ],
            [
                'name' => 'Triple Táchira B',
                'raffles' => ['10:10 PM'],
            ],
            [
                'name' => 'Triple Chance A',
                'raffles' => ['06:00 PM', '08:00 PM'],
            ],
            [
                'name' => 'Triple Chance B',
                'raffles' => ['06:00 PM', '08:00 PM'],
            ],
        ];

        foreach ($data as $lotteryData) {
            // Crea o busca la Lotería Triple
            $lottery = TripleLottery::firstOrCreate(
                ['name' => $lotteryData['name']],
                ['is_active' => true]
            );

            // Asocia los sorteos a la lotería
            foreach ($lotteryData['raffles'] as $time) {
                TripleRaffle::firstOrCreate(
                    [
                        'triple_lottery_id' => $lottery->id,
                        'draw_time' => $time,
                    ],
                    ['is_active' => true]
                );
            }
        }
    }
}
