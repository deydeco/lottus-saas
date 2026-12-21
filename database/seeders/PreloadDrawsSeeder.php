<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PreloadDrawsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Usamos la fachada DB para insertar múltiples registros
        DB::table('draws')->truncate();
        DB::table('draws')->insert([
            // lotto_id = 1 (Lotto Activo)
            ['id' => 1, 'lotto_id' => 1, 'number_draws' => 1, 'description' => '8 Am', 'hours' => '08:00:00', 'active' => 1],
            ['id' => 2, 'lotto_id' => 1, 'number_draws' => 2, 'description' => '9 Am', 'hours' => '09:00:00', 'active' => 1],
            ['id' => 3, 'lotto_id' => 1, 'number_draws' => 3, 'description' => '10 Am', 'hours' => '10:00:00', 'active' => 1],
            ['id' => 4, 'lotto_id' => 1, 'number_draws' => 4, 'description' => '11 Am', 'hours' => '11:00:00', 'active' => 1],
            ['id' => 5, 'lotto_id' => 1, 'number_draws' => 5, 'description' => '12 Pm', 'hours' => '12:00:00', 'active' => 1],
            ['id' => 6, 'lotto_id' => 1, 'number_draws' => 6, 'description' => '1 Pm', 'hours' => '13:00:00', 'active' => 1],
            ['id' => 7, 'lotto_id' => 1, 'number_draws' => 7, 'description' => '2 Pm', 'hours' => '14:00:00', 'active' => 1],
            ['id' => 8, 'lotto_id' => 1, 'number_draws' => 8, 'description' => '3 Pm', 'hours' => '15:00:00', 'active' => 1],
            ['id' => 9, 'lotto_id' => 1, 'number_draws' => 9, 'description' => '4 Pm', 'hours' => '16:00:00', 'active' => 1],
            ['id' => 10, 'lotto_id' => 1, 'number_draws' => 10, 'description' => '5 Pm', 'hours' => '17:00:00', 'active' => 1],
            ['id' => 11, 'lotto_id' => 1, 'number_draws' => 11, 'description' => '6 Pm', 'hours' => '18:00:00', 'active' => 1],
            ['id' => 12, 'lotto_id' => 1, 'number_draws' => 12, 'description' => '7 Pm', 'hours' => '19:00:00', 'active' => 1],

            // lotto_id = 2 (La Granjita)
            ['id' => 13, 'lotto_id' => 2, 'number_draws' => 1, 'description' => '8 Am', 'hours' => '08:00:00', 'active' => 1],
            ['id' => 14, 'lotto_id' => 2, 'number_draws' => 2, 'description' => '9 Am', 'hours' => '09:00:00', 'active' => 1],
            ['id' => 15, 'lotto_id' => 2, 'number_draws' => 3, 'description' => '10 Am', 'hours' => '10:00:00', 'active' => 1],
            ['id' => 16, 'lotto_id' => 2, 'number_draws' => 4, 'description' => '11 Am', 'hours' => '11:00:00', 'active' => 1],
            ['id' => 17, 'lotto_id' => 2, 'number_draws' => 5, 'description' => '12 Pm', 'hours' => '12:00:00', 'active' => 1],
            ['id' => 18, 'lotto_id' => 2, 'number_draws' => 6, 'description' => '1 Pm', 'hours' => '13:00:00', 'active' => 1],
            ['id' => 19, 'lotto_id' => 2, 'number_draws' => 7, 'description' => '2 Pm', 'hours' => '14:00:00', 'active' => 1],
            ['id' => 20, 'lotto_id' => 2, 'number_draws' => 8, 'description' => '3 Pm', 'hours' => '15:00:00', 'active' => 1],
            ['id' => 21, 'lotto_id' => 2, 'number_draws' => 9, 'description' => '4 Pm', 'hours' => '16:00:00', 'active' => 1],
            ['id' => 22, 'lotto_id' => 2, 'number_draws' => 10, 'description' => '5 Pm', 'hours' => '17:00:00', 'active' => 1],
            ['id' => 23, 'lotto_id' => 2, 'number_draws' => 11, 'description' => '6 Pm', 'hours' => '18:00:00', 'active' => 1],
            ['id' => 24, 'lotto_id' => 2, 'number_draws' => 12, 'description' => '7 Pm', 'hours' => '19:00:00', 'active' => 1],

            // lotto_id = 3 (Ruleta Royal)
            // Nota: El registro 23 tiene una hours incorrecta (10:15:00 en lugar de 11:15:00), se corrige abajo.
            ['id' => 25, 'lotto_id' => 3, 'number_draws' => 1, 'description' => '8:30 Am', 'hours' => '08:30:00', 'active' => 1],
            ['id' => 26, 'lotto_id' => 3, 'number_draws' => 2, 'description' => '9:30 Am', 'hours' => '09:30:00', 'active' => 1],
            ['id' => 27, 'lotto_id' => 3, 'number_draws' => 3, 'description' => '10:30 Am', 'hours' => '10:30:00', 'active' => 1],
            ['id' => 28, 'lotto_id' => 3, 'number_draws' => 4, 'description' => '11:30 Am', 'hours' => '11:30:00', 'active' => 1],
            ['id' => 29, 'lotto_id' => 3, 'number_draws' => 5, 'description' => '12:30 Pm', 'hours' => '12:30:00', 'active' => 1],
            ['id' => 30, 'lotto_id' => 3, 'number_draws' => 6, 'description' => '1:30 Pm', 'hours' => '13:30:00', 'active' => 1],
            ['id' => 31, 'lotto_id' => 3, 'number_draws' => 7, 'description' => '2:30 Pm', 'hours' => '14:30:00', 'active' => 1],
            ['id' => 32, 'lotto_id' => 3, 'number_draws' => 8, 'description' => '3:30 Pm', 'hours' => '15:30:00', 'active' => 1],
            ['id' => 33, 'lotto_id' => 3, 'number_draws' => 9, 'description' => '4:30 Pm', 'hours' => '16:30:00', 'active' => 1],
            ['id' => 34, 'lotto_id' => 3, 'number_draws' => 10, 'description' => '5:30 Pm', 'hours' => '17:30:00', 'active' => 1],
            ['id' => 35, 'lotto_id' => 3, 'number_draws' => 11, 'description' => '6:30 Pm', 'hours' => '18:30:00', 'active' => 1],
            ['id' => 36, 'lotto_id' => 3, 'number_draws' => 12, 'description' => '7:30 Pm', 'hours' => '19:30:00', 'active' => 1],
            ['id' => 37, 'lotto_id' => 3, 'number_draws' => 13, 'description' => '8:30 Pm', 'hours' => '20:30:00', 'active' => 1],

            // lotto_id = 4 (Selva Plus)
            ['id' => 38, 'lotto_id' => 4, 'number_draws' => 1, 'description' => '8:15 Am', 'hours' => '08:15:00', 'active' => 1],
            ['id' => 39, 'lotto_id' => 4, 'number_draws' => 2, 'description' => '9:15 Am', 'hours' => '09:15:00', 'active' => 1],
            ['id' => 40, 'lotto_id' => 4, 'number_draws' => 3, 'description' => '10:15 Am', 'hours' => '10:15:00', 'active' => 1],
            ['id' => 41, 'lotto_id' => 4, 'number_draws' => 4, 'description' => '11:15 Am', 'hours' => '11:15:00', 'active' => 1],
            ['id' => 42, 'lotto_id' => 4, 'number_draws' => 5, 'description' => '12:15 Pm', 'hours' => '12:15:00', 'active' => 1],
            ['id' => 43, 'lotto_id' => 4, 'number_draws' => 6, 'description' => '1:15 Pm', 'hours' => '13:15:00', 'active' => 1],
            ['id' => 44, 'lotto_id' => 4, 'number_draws' => 7, 'description' => '2:15 Pm', 'hours' => '14:15:00', 'active' => 1],
            ['id' => 45, 'lotto_id' => 4, 'number_draws' => 8, 'description' => '3:15 Pm', 'hours' => '15:15:00', 'active' => 1],
            ['id' => 46, 'lotto_id' => 4, 'number_draws' => 9, 'description' => '4:15 Pm', 'hours' => '16:15:00', 'active' => 1],
            ['id' => 47, 'lotto_id' => 4, 'number_draws' => 10, 'description' => '5:15 Pm', 'hours' => '17:15:00', 'active' => 1],
            ['id' => 48, 'lotto_id' => 4, 'number_draws' => 11, 'description' => '6:15 Pm', 'hours' => '18:15:00', 'active' => 1],
            ['id' => 49, 'lotto_id' => 4, 'number_draws' => 12, 'description' => '7:15 Pm', 'hours' => '19:15:00', 'active' => 1],
            ['id' => 50, 'lotto_id' => 4, 'number_draws' => 13, 'description' => '8:15 Pm', 'hours' => '20:15:00', 'active' => 1],

            // lotto_id = 5 (Guacharo Activo)
            ['id' => 51, 'lotto_id' => 5, 'number_draws' => 1, 'description' => '8 Am', 'hours' => '08:00:00', 'active' => 1],
            ['id' => 52, 'lotto_id' => 5, 'number_draws' => 2, 'description' => '9 Am', 'hours' => '09:00:00', 'active' => 1],
            ['id' => 53, 'lotto_id' => 5, 'number_draws' => 3, 'description' => '10 Am', 'hours' => '10:00:00', 'active' => 1],
            ['id' => 54, 'lotto_id' => 5, 'number_draws' => 4, 'description' => '11 Am', 'hours' => '11:00:00', 'active' => 1],
            ['id' => 55, 'lotto_id' => 5, 'number_draws' => 5, 'description' => '12 Pm', 'hours' => '12:00:00', 'active' => 1],
            ['id' => 56, 'lotto_id' => 5, 'number_draws' => 6, 'description' => '1 Pm', 'hours' => '13:00:00', 'active' => 1],
            ['id' => 57, 'lotto_id' => 5, 'number_draws' => 7, 'description' => '2 Pm', 'hours' => '14:00:00', 'active' => 1],
            ['id' => 58, 'lotto_id' => 5, 'number_draws' => 8, 'description' => '3 Pm', 'hours' => '15:00:00', 'active' => 1],
            ['id' => 59, 'lotto_id' => 5, 'number_draws' => 9, 'description' => '4 Pm', 'hours' => '16:00:00', 'active' => 1],
            ['id' => 60, 'lotto_id' => 5, 'number_draws' => 10, 'description' => '5 Pm', 'hours' => '17:00:00', 'active' => 1],
            ['id' => 61, 'lotto_id' => 5, 'number_draws' => 11, 'description' => '6 Pm', 'hours' => '18:00:00', 'active' => 1],
            ['id' => 62, 'lotto_id' => 5, 'number_draws' => 12, 'description' => '7 Pm', 'hours' => '19:00:00', 'active' => 1],

            // lotto_id = 6 (Loto Chaima)
            ['id' => 63, 'lotto_id' => 6, 'number_draws' => 1, 'description' => '8 Am', 'hours' => '08:00:00', 'active' => 1],
            ['id' => 64, 'lotto_id' => 6, 'number_draws' => 2, 'description' => '9 Am', 'hours' => '09:00:00', 'active' => 1],
            ['id' => 65, 'lotto_id' => 6, 'number_draws' => 3, 'description' => '10 Am', 'hours' => '10:00:00', 'active' => 1],
            ['id' => 66, 'lotto_id' => 6, 'number_draws' => 4, 'description' => '11 Am', 'hours' => '11:00:00', 'active' => 1],
            ['id' => 67, 'lotto_id' => 6, 'number_draws' => 5, 'description' => '12 Pm', 'hours' => '12:00:00', 'active' => 1],
            ['id' => 68, 'lotto_id' => 6, 'number_draws' => 6, 'description' => '1 Pm', 'hours' => '13:00:00', 'active' => 1],
            ['id' => 69, 'lotto_id' => 6, 'number_draws' => 7, 'description' => '2 Pm', 'hours' => '14:00:00', 'active' => 1],
            ['id' => 70, 'lotto_id' => 6, 'number_draws' => 8, 'description' => '3 Pm', 'hours' => '15:00:00', 'active' => 1],
            ['id' => 71, 'lotto_id' => 6, 'number_draws' => 9, 'description' => '4 Pm', 'hours' => '16:00:00', 'active' => 1],
            ['id' => 72, 'lotto_id' => 6, 'number_draws' => 10, 'description' => '5 Pm', 'hours' => '17:00:00', 'active' => 1],
            ['id' => 73, 'lotto_id' => 6, 'number_draws' => 11, 'description' => '6 Pm', 'hours' => '18:00:00', 'active' => 1],
            ['id' => 74, 'lotto_id' => 6, 'number_draws' => 12, 'description' => '7 Pm', 'hours' => '19:00:00', 'active' => 1],
        ]);
    }
}
