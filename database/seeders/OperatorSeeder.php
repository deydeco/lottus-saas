<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use App\Models\Operator;

class OperatorSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $operators = [
            [
                'user_id'  => 3,
                'name'     => 'Operador Mañana - Pedro',
                'username' => 'operador1',
                'password' => Hash::make('lottus2026'),
                'status'   => 'active',
            ],
            [
                'user_id'  => 3,
                'name'     => 'Operador Tarde - Maria',
                'username' => 'operador2',
                'password' => Hash::make('lottus2026'),
                'status'   => 'active',
            ],
            [
                'user_id'  => 3,
                'name'     => 'Operador Noche - Jose',
                'username' => 'operador3',
                'password' => Hash::make('lottus2026'),
                'status'   => 'active',
            ],
        ];

        foreach ($operators as $operatorData) {
            // updateOrCreate evita duplicados si corres el seeder varias veces
            Operator::updateOrCreate(
                ['username' => $operatorData['username']],
                $operatorData
            );
        }
    }
}
