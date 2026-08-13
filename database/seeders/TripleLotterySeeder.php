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
                'name' => 'TRIPLE TÁCHIRA A',
                'raffles' => ['01:15 PM','04:45 PM','10:10 PM'],
                'logo' => 'logo_tripletachira',
                'minimum_bet' => 50,
                'maximum_bet' => 2000,
                'awards_triple' => 600,
                'awards_terminal' => 60,
                'awards_termina_aprox' => 10,
            ],
            [
                'name' => 'TRIPLE TÁCHIRA B',
                'raffles' => ['01:15 PM','04:45 PM','10:10 PM'],
                'logo' => 'logo_tripletachira',
                'minimum_bet' => 50,
                'maximum_bet' => 2000,
                'awards_triple' => 600,
                'awards_terminal' => 60,
                'awards_termina_aprox' => 10,
            ],
            [
                'name' => 'TRIPLE POPULAR',
                'raffles' => ['09:00 AM','10:00 AM','11:00 AM','12:00 PM','01:00 PM','02:00 PM','03:00 PM','04:00 PM','05:00 PM','06:00 PM','07:00 PM','08:00 PM','09:00 PM'],
                'logo' => 'logo_triplepopular',
                'minimum_bet' => 50,
                'maximum_bet' => 2000,
                'awards_triple' => 600,
                'awards_terminal' => 60,
                'awards_termina_aprox' => 10,
            ],
            [
                'name' => 'CHANCE EN LÍNEA A',
                'raffles' => ['09:00 AM','10:00 AM','11:00 AM','12:00 PM','01:00 PM','02:00 PM','03:00 PM','04:00 PM','05:00 PM','06:00 PM','07:00 PM'],
                'logo' => 'logo_triplechance',
                'minimum_bet' => 50,
                'maximum_bet' => 2000,
                'awards_triple' => 600,
                'awards_terminal' => 60,
                'awards_termina_aprox' => 10,
            ],
            [
                'name' => 'CHANCE EN LÍNEA B',
                'raffles' => ['09:00 AM','10:00 AM','11:00 AM','12:00 PM','01:00 PM','02:00 PM','03:00 PM','04:00 PM','05:00 PM','06:00 PM','07:00 PM'],
                'logo' => 'logo_triplechance',
                'minimum_bet' => 50,
                'maximum_bet' => 2000,
                'awards_triple' => 600,
                'awards_terminal' => 60,
                'awards_termina_aprox' => 10,
            ],
            [
                'name' => 'TRIPLE FÁCIL',
                'raffles' => ['08:00 AM','09:00 AM','10:00 AM','11:00 AM','12:00 PM','01:00 PM','02:00 PM','03:00 PM','04:00 PM','05:00 PM','06:00 PM','07:00 PM'],
                'logo' => 'logo_triplefacil',
                'minimum_bet' => 50,
                'maximum_bet' => 2000,
                'awards_triple' => 600,
                'awards_terminal' => 60,
                'awards_termina_aprox' => 10,
            ],
            [
                'name' => 'EL ARREJUNTAO A',
                'raffles' => ['10:00 AM','01:00 PM','04:00 PM','07:00 PM','11:00 PM'],
                'logo' => 'logo_tripleelarrejuntao',
                'minimum_bet' => 50,
                'maximum_bet' => 2000,
                'awards_triple' => 600,
                'awards_terminal' => 60,
                'awards_termina_aprox' => 10,
            ],
            [
                'name' => 'EL ARREJUNTAO B',
                'raffles' => ['10:00 AM','01:00 PM','04:00 PM','07:00 PM','11:00 PM'],
                'logo' => 'logo_tripleelarrejuntao',
                'minimum_bet' => 50,
                'maximum_bet' => 2000,
                'awards_triple' => 600,
                'awards_terminal' => 60,
                'awards_termina_aprox' => 10,
            ],
        ];

        foreach ($data as $lotteryData) {
            // Actualiza o crea la Lotería Triple y sus campos, sobrescribiendo los valores si ya existen
            $lottery = TripleLottery::updateOrCreate(
                [
                    'name' => $lotteryData['name'],
                    'logo' => $lotteryData['logo'],
                ],
                [
                    'is_active' => true,
                    'minimum_bet' => $lotteryData['minimum_bet'],
                    'maximum_bet' => $lotteryData['maximum_bet'],
                    'awards_triple' => $lotteryData['awards_triple'],
                    'awards_terminal' => $lotteryData['awards_terminal'],
                    'awards_termina_aprox' => $lotteryData['awards_termina_aprox'],
                ]
            );

            // Asocia los sorteos a la lotería
            foreach ($lotteryData['raffles'] as $raffleDisplayTime) {
                // Convertir '03:00 PM' => '15:00:00'
                $drawTime = \Carbon\Carbon::createFromFormat('h:i A', $raffleDisplayTime)->format('H:i:s');

                TripleRaffle::updateOrCreate(
                    [
                        'triple_lottery_id' => $lottery->id,
                        'draw_time' => $drawTime,
                        'draw' => $raffleDisplayTime
                    ],
                    ['is_active' => true]
                );
            }
        }
    }
}
