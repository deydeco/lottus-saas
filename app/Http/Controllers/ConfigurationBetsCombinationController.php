<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Lottery;
use App\Models\ConfigurationBetsCombination;
use Illuminate\Support\Facades\Auth;

class ConfigurationBetsCombinationController extends Controller
{
    // GET: Obtener todos los registros
    public function index()
    {
        $data = ConfigurationBetsCombination::where('user_id', Auth::user()->id)
            ->get()
            ->map(function ($item) {
                $lottery = Lottery::find($item->lotto_id);
                $item->lottery_name = $lottery ? $lottery->name : null;
                $item->folder = $lottery ? $lottery->folder : null;
                return $item;
            });

        return response()->json([
            'success' => true,
            'data' => $data
        ]);
    }

    // GET: Obtener un registro por ID
    public function show($id)
    {
        $item = ConfigurationBetsCombination::find($id);

        if (!$item) {
            return response()->json([
                'success' => false,
                'message' => 'Registro no encontrado'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $item
        ]);
    }

    // PUT: Actualizar los campos seleccionados
    public function update(Request $request, $id)
    {
        $item = ConfigurationBetsCombination::find($id);

        if (!$item) {
            return response()->json([
                'success' => false,
                'message' => 'Registro no encontrado'
            ], 404);
        }

        // Validación de los campos que permites modificar
        $validated = $request->validate([
            'base_amount_factor' => 'required|numeric',
            'amount_award_base'  => 'required|numeric',
            'percentage_home'    => 'required|numeric',
            'percentage4'        => 'required|numeric',
            'percentage5'        => 'required|numeric',
            'percentage6'        => 'required|numeric',
            'active'             => 'required|integer|in:0,1',
            'numbers'            => 'required|integer',
            'note'               => 'nullable|string',
        ]);

        $item->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Configuración actualizada correctamente',
            'data' => $item
        ]);
    }
}
