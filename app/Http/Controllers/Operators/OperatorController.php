<?php

namespace App\Http\Controllers\Operators;

use App\Http\Controllers\Controller;
use App\Models\Operator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class OperatorController extends Controller
{
    /**
     * Listar todos los operadores del administrador autenticado.
     */
    public function index(Request $request)
    {
        $operators = Operator::where('user_id', $request->user()->id)->get();
        return response()->json($operators);
    }

    /**
     * Crear un nuevo operador.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name'     => 'required|string|max:255',
            'username' => 'required|string|max:255|unique:operators,username',
            'password' => 'required|string|min:6',
            'status'   => 'required|string',
        ]);

        $operator = Operator::create([
            'user_id'  => $request->user()->id,
            'name'     => $request->name,
            'username' => $request->username,
            'password' => Hash::make($request->password), // Encriptar contraseña
            'status'   => $request->status,
        ]);

        return response()->json([
            'message'  => 'Operador creado exitosamente',
            'operator' => $operator
        ], 201);
    }

    /**
     * Actualizar un operador existente.
     */
    public function update(Request $request, $id)
    {
        $operator = Operator::where('user_id', $request->user()->id)->findOrFail($id);

        $request->validate([
            'name'     => 'required|string|max:255',
            'username' => 'required|string|max:255|unique:operators,username,' . $operator->id,
            'password' => 'nullable|string|min:6',
            'status'   => 'required|string',
        ]);

        $operator->name = $request->name;
        $operator->username = $request->username;
        $operator->status = $request->status;

        if ($request->filled('password')) {
            $operator->password = Hash::make($request->password);
        }

        $operator->save();

        return response()->json([
            'message'  => 'Operador actualizado exitosamente',
            'operator' => $operator
        ]);
    }

    /**
     * Eliminar un operador.
     */
    public function destroy(Request $request, $id)
    {
        $operator = Operator::where('user_id', $request->user()->id)->findOrFail($id);
        $operator->delete();

        return response()->json([
            'message' => 'Operador eliminado exitosamente'
        ]);
    }
}
