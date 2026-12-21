<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PreloadLotteriesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Se agregan/actualizan los registros de loterías según su 'id'
        $lotteries = [
            ['id' => 1, 'name' => 'Lotto Activo - Loteria de Cojedes', 'awards' => 30.00, 'draw' => 12, 'minimum_bet' => 50.00, 'maximum_bet' => 2000.00, 'image' => 'logo_lottoactivo.png', 'active' => 1, 'folder' => 'lottoactivo'],
            ['id' => 2, 'name' => 'La Granjita - Loteria de Aragua', 'awards' => 30.00, 'draw' => 12, 'minimum_bet' => 50.00, 'maximum_bet' => 2000.00, 'image' => 'logo_lagranjita.png', 'active' => 1, 'folder' => 'lagranjita'],
            ['id' => 3, 'name' => 'Ruleta Royal', 'awards' => 30.00, 'draw' => 13, 'minimum_bet' => 50.00, 'maximum_bet' => 2000.00, 'image' => 'logo_ruletaroyal.png', 'active' => 1, 'folder' => 'ruletaroyal'],
            ['id' => 4, 'name' => 'Selva Plus', 'awards' => 30.00, 'draw' => 12, 'minimum_bet' => 50.00, 'maximum_bet' => 2000.00, 'image' => 'logo_lotoselva.png', 'active' => 1, 'folder' => 'selvaplus'],
            ['id' => 5, 'name' => 'Guácharo Activo', 'awards' => 60.00, 'draw' => 12, 'minimum_bet' => 50.00, 'maximum_bet' => 2000.00, 'image' => 'logo_guacharoactivo.png', 'active' => 1, 'folder' => 'guacharoactivo'],
            ['id' => 6, 'name' => 'Loto Chaima', 'awards' => 40.00, 'draw' => 12, 'minimum_bet' => 50.00, 'maximum_bet' => 2000.00, 'image' => 'logo_lotochaima.png', 'active' => 1, 'folder' => 'lotochaima'],
        ];

        foreach ($lotteries as $lottery) {
            DB::table('lotteries')->updateOrInsert(
                ['id' => $lottery['id']],
                $lottery
            );
        }

    }
}
