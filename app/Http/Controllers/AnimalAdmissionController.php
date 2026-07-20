<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Exception;

class AnimalAdmissionController extends Controller
{
    /**
     * Obtiene la lista de loterías activas para el manager de animalitos.
     * Útil para cargar al inicio y mostrar el selector de loterías en el frontend.
     * Siempre responde con JSON.
     */
    public function getActiveLotteries(Request $request)
    {
        try {
            // Asumimos que la tabla 'lotteries' tiene la columna 'is_active'
            // Si necesitas otro criterio, ajusta la condición
            $lotteries = DB::table('lotteries')
                ->where('active', true)
                ->orderBy('id', 'asc')
                ->get();

            // Formatear para el frontend: solo campos importantes
            $data = $lotteries->map(function ($lottery) {
                return [
                    'id'   => $lottery->id,
                    'name' => $lottery->name,
                    'folder' => $lottery->folder,
                ];
            });

            return response()->json($data, 200);

        } catch (Exception $e) {
            Log::error('Error al obtener las loterías activas:', [
                'msg'   => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            // Responder exactamente como se indica en la instrucción
            return response()->json([
                "error" => "Server error",
                "message" => "Unable to fetch active lotteries. Please try again or contact support."
            ], 500);
        }
    }

    /**
     * Obtiene la matriz completa de animalitos filtrada por una lotería específica.
     * Responde SIEMPRE con JSON válido — nunca HTML.
     */
    public function getLotteryAnimals(Request $request)
    {
        try {
            // 1. Validar que se reciba el identificador de la lotería
            $request->validate([
                'lotto_id' => 'required|integer'
            ]);

            $lottoId = $request->input('lotto_id');

            // 2. Consultar la tabla aplicando un ordenamiento numérico natural (0, 00, 01, 02...)
            $animals = DB::table('animals')
                ->where('lotto_id', $lottoId)
                ->orderByRaw('CAST(number AS UNSIGNED) ASC')
                ->get();

            // 3. Mapear la colección con propiedades estrictamente en inglés para el componente React
            $formattedData = $animals->map(function ($animal) {
                return [
                    'id'        => $animal->id,
                    'lottoId'   => $animal->lotto_id,
                    'number'    => $animal->number,
                    'name'      => $animal->name,
                    'color'     => $animal->color,
                    'image'     => $animal->image,
                    'isBlocked' => (bool) ($animal->active ?? false),
                ];
            });

            return response()->json($formattedData, 200);
        } catch (\Illuminate\Validation\ValidationException $e) {
            // Validación fallida: enviar error JSON explícito
            return response()->json([
                'error' => 'Validation error',
                'details' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('Error al obtener animalitos para el manager:', [
                'msg' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json([
                'error' => 'Server error',
                'message' => 'Unable to fetch animal matrix. Please try again or contact support.',
            ], 500);
        }
    }

    /**
     * Alterna el estado de bloqueo o desbloqueo de un animalito específico en una lotería.
     * Solo responde con JSON, nunca HTML.
     */
    public function toggleAnimalStatus(Request $request)
    {

        try {
            // 1. Validar los parámetros de entrada requeridos para la operación
            $request->validate([
                'lotto_id'   => 'required|integer',
                'number'     => 'required|string|max:3',
                'is_blocked' => 'required|boolean'
            ]);

            $lottoId   = $request->input('lotto_id');
            $number    = $request->input('number');
            $isBlocked = $request->input('is_blocked');
            // 2. Ejecutar la actualización
            $rowsAffected = DB::table('animals')
            ->where('lotto_id', $lottoId)
            ->where('number', $number)
            ->update([
                'active' => $isBlocked,
                'updated_at' => now()
                ]);

            // 3. Retornar respuesta estructurada según el éxito de la transacción
            if ($rowsAffected) {
                return response()->json([
                    'success' => true,
                    'message' => 'Admission status synchronized successfully.'
                ], 200);
            }

            return response()->json([
                'success' => false,
                'message' => 'Target animal record could not be found or updated.'
            ], 404);

        } catch (\Illuminate\Validation\ValidationException $e) {
            // Validación fallida: enviar error JSON explícito
            return response()->json([
                'success' => false,
                'error' => 'Validation error',
                'details' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('Error al alternar estado de animalito:', [
                'msg' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json([
                'success' => false,
                'error' => 'Server error',
                'message' => 'An error occurred while updating animal status. Please try again or contact support.',
            ], 500);
        }
    }
}
