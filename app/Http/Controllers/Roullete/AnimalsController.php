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
        $lists = Animal::where('lotto_id', $type_lotto)->get();
        return response()->json($lists);
    }

}
