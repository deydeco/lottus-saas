<?php

namespace App\Http\Controllers\Roullete;
use Illuminate\Http\JsonResponse;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Animal;

class AnimalsController extends Controller
{
    public function listAnimal(Request $request): JsonResponse
    {
        $type_lotto = $request->input('type');
        $draw_id = $request->input('draw_id'); // suponer que esto viene del request para precisión

        // Validar user_id: primero buscarlo de auth o del request, si ninguno devolver error
        $user_id = auth()->id();
        if (!$user_id) {
            $user_id = $request->input('user_id');
        }
        if (!$user_id) {
            return response()->json([
                'error' => 'User ID is required'
            ], 422);
        }

        $lists = Animal::where('lotto_id', $type_lotto)->get();

        // Consulta todos los bloques exactos (por user_id, lotto_id, draw_id y animal_id)
        $blockedAnimals = \DB::table('lotteries_activations')
            ->where('user_id', $user_id)
            ->where('deactivated_number', true)
            ->whereNotNull('animal_id')
            ->where('lotto_id', $type_lotto)
            ->when($draw_id, function($q) use ($draw_id) {
                $q->where('draw_id', $draw_id);
            })
            ->get(['animal_id', 'lotto_id', 'draw_id']);

        // Creamos un array indexado para coincidencias rápidas (animal_id + draw_id como clave si draw_id existe)
        $blockedLookup = [];
        foreach ($blockedAnimals as $blocked) {
            // Si draw_id existe, usar ambas como llave, si no, solo animal_id
            if ($draw_id !== null) {
                $blockedLookup[$blocked->animal_id . '-' . $blocked->draw_id] = true;
            } else {
                $blockedLookup[$blocked->animal_id] = true;
            }
        }

        $lists = $lists->map(function($animal) use ($blockedLookup, $draw_id) {
            if ($draw_id !== null) {
                // Si draw_id existe, buscar por combinación
                $key = $animal->id . '-' . $draw_id;
                $animal->active = isset($blockedLookup[$key]) ? 0 : 1;
            } else {
                // Si no hay draw_id, buscar por id único
                $key = $animal->id;
                $animal->active = isset($blockedLookup[$key]) ? 0 : 1;
            }
            return $animal;
        });

        return response()->json($lists);
    }

}
