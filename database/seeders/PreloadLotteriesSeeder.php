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
        DB::table('lotteries')->insert([
            ['id' => 1, 'name' => 'Lotto Activo - Loteria de Cojedes', 'awards' => 30.00, 'draw' => 10, 'minimum_bet' => 1.00, 'maximum_bet' => 120.00, 'image' => 'logo_lottoactivo.png', 'active' => 1, 'folder' => 'lottoactivo'],
            ['id' => 2, 'name' => 'La Granjita - Loteria de Aragua', 'awards' => 30.00, 'draw' => 12, 'minimum_bet' => 1.00, 'maximum_bet' => 120.00, 'image' => 'logo_lagranjita.png', 'active' => 1, 'folder' => 'lagranjita'],
            ['id' => 3, 'name' => 'Ruleta Royal', 'awards' => 30.00, 'draw' => 10, 'minimum_bet' => 1.00, 'maximum_bet' => 120.00, 'image' => 'logo_ruletaroyal.png', 'active' => 1, 'folder' => 'ruletaroyal'],
            ['id' => 4, 'name' => 'Selva Plus', 'awards' => 30.00, 'draw' => 10, 'minimum_bet' => 1.00, 'maximum_bet' => 120.00, 'image' => 'logo_lotoselva.png', 'active' => 1, 'folder' => 'selvaplus'],
            ['id' => 5, 'name' => 'Fauna Activa', 'awards' => 30.00, 'draw' => 10, 'minimum_bet' => 1.00, 'maximum_bet' => 120.00, 'image' => 'frutaactiva.png', 'active' => 0, 'folder' => 'frutaactiva'],
            ['id' => 6, 'name' => 'Jumanji', 'awards' => 30.00, 'draw' => 10, 'minimum_bet' => 1.00, 'maximum_bet' => 120.00, 'image' => 'jumanji.png', 'active' => 0, 'folder' => 'jumanji'],
            ['id' => 7, 'name' => 'Fruta Activa', 'awards' => 30.00, 'draw' => 10, 'minimum_bet' => 1.00, 'maximum_bet' => 120.00, 'image' => 'faunaactiva.png', 'active' => 0, 'folder' => 'faunaactiva'],
            ['id' => 8, 'name' => 'Lotto Leon', 'awards' => 30.00, 'draw' => 10, 'minimum_bet' => 1.00, 'maximum_bet' => 120.00, 'image' => 'lottoleon.png', 'active' => 0, 'folder' => 'lottoleon'],
            ['id' => 9, 'name' => 'Gran Animalito', 'awards' => 30.00, 'draw' => 10, 'minimum_bet' => 1.00, 'maximum_bet' => 120.00, 'image' => 'grananimalito.png', 'active' => 0, 'folder' => 'grananimalito'],
            ['id' => 10, 'name' => 'Apuesta Animal', 'awards' => 30.00, 'draw' => 10, 'minimum_bet' => 1.00, 'maximum_bet' => 120.00, 'image' => 'apuestaanimal.png', 'active' => 0, 'folder' => 'apuestaanimal'],
        ]);
    }
}
