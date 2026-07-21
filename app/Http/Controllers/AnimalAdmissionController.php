<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Exception;

class AnimalAdmissionController extends Controller
{
    /**
     * Obtiene la lista de loterías activas para el manager de animalitos,
     * adjuntando los sorteos correspondientes a cada lotería.
     * Útil para cargar al inicio y mostrar el selector de loterías en el frontend.
     * Siempre responde con JSON.
     */
    public function getActiveLotteries(Request $request)
    {
        try {
            $lotteries = DB::table('lotteries')
                ->orderBy('id', 'asc')
                ->get();

            // Obtener todos los sorteos de todas las loterías de un solo query
            $drawsByLottery = DB::table('draws')
                ->whereIn('lotto_id', $lotteries->pluck('id'))
                ->orderBy('id', 'asc')
                ->get()
                ->groupBy('lotto_id');

            $data = $lotteries->map(function ($lottery) use ($drawsByLottery) {
                $draws = isset($drawsByLottery[$lottery->id]) ? $drawsByLottery[$lottery->id] : collect();
                return [
                    'id'     => $lottery->id,
                    'name'   => $lottery->name,
                    'folder' => $lottery->folder,
                    'active' => (bool) ($lottery->active ?? false),
                    'draws'  => $draws->map(function ($draw) {
                        return [
                            'id'          => $draw->id,
                            'lottoId'     => $draw->lotto_id,
                            'description' => $draw->description,
                            'hours'       => $draw->hours,
                            'active'      => (bool) ($draw->active ?? false),
                        ];
                    })->values(),
                ];
            });

            return response()->json($data, 200);

        } catch (Exception $e) {
            Log::error('Error al obtener las loterías:', [
                'msg'   => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json([
                "error" => "Server error",
                "message" => "Unable to fetch lotteries. Please try again or contact support."
            ], 500);
        }
    }

    /**
     * Obtiene la lista de sorteos relacionados a una lotería específica.
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function getDrawsForLottery(Request $request)
    {
        try {
            $request->validate([
                'lotto_id' => 'required|integer'
            ]);

            $lottoId = $request->input('lotto_id');

            $draws = DB::table('draws')
                ->where('lotto_id', $lottoId)
                ->orderBy('id', 'asc')
                ->get();

            $data = $draws->map(function ($draw) {
                return [
                    'id'         => $draw->id,
                    'lottoId'    => $draw->lotto_id,
                    'description'=> $draw->description,
                    'hours'      => $draw->hours,
                    'active'     => (bool) ($draw->active ?? false),
                ];
            });

            return response()->json($data, 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error' => 'Validation error',
                'details' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('Error al obtener sorteos:', [
                'msg' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json([
                'error' => 'Server error',
                'message' => 'Unable to fetch draws. Please try again or contact support.',
            ], 500);
        }
    }

    /**
     * Alterna el estado de bloqueo o desbloqueo de una lotería.
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function toggleLotteryStatus(Request $request)
    {
        try {
            $request->validate([
                'id'   => 'required|integer',
                'active'  => 'required|boolean'
            ]);

            $lottoId   = $request->input('id');
            $isActive  = $request->input('active');

            $rowsAffected = DB::table('lotteries')
                ->where('id', $lottoId)
                ->update([
                    'active' => $isActive,
                    'updated_at' => now()
                ]);

            if ($rowsAffected) {
                return response()->json([
                    'success' => true,
                    'message' => 'Lottery status updated successfully.'
                ], 200);
            }

            return response()->json([
                'success' => false,
                'message' => 'Target lottery could not be found or updated.'
            ], 404);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'error' => 'Validation error',
                'details' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('Error al alternar estado de lotería:', [
                'msg' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json([
                'success' => false,
                'error' => 'Server error',
                'message' => 'An error occurred while updating lottery status. Please try again or contact support.',
            ], 500);
        }
    }

    /**
     * Alterna el estado de bloqueo o desbloqueo de un sorteo específico.
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function toggleDrawStatus(Request $request)
    {
        try {
            $request->validate([
                'id'   => 'required|integer',
                'active' => 'required|boolean'
            ]);

            $drawId   = $request->input('id');
            $isActive = $request->input('active');

            $rowsAffected = DB::table('draws')
                ->where('id', $drawId)
                ->update([
                    'active' => $isActive,
                    'updated_at' => now()
                ]);

            if ($rowsAffected) {
                return response()->json([
                    'success' => true,
                    'message' => 'Draw status updated successfully.'
                ], 200);
            }

            return response()->json([
                'success' => false,
                'message' => 'Target draw could not be found or updated.'
            ], 404);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'error' => 'Validation error',
                'details' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('Error al alternar estado de sorteo:', [
                'msg' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json([
                'success' => false,
                'error' => 'Server error',
                'message' => 'An error occurred while updating draw status. Please try again or contact support.',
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
            $request->validate([
                'lotto_id' => 'required|integer'
            ]);

            $lottoId = $request->input('lotto_id');

            $animals = DB::table('animals')
                ->where('lotto_id', $lottoId)
                ->orderByRaw('CAST(number AS UNSIGNED) ASC')
                ->get();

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
            $request->validate([
                'lotto_id'   => 'required|integer',
                'number'     => 'required|string|max:3',
                'is_blocked' => 'required|boolean'
            ]);

            $lottoId   = $request->input('lotto_id');
            $number    = $request->input('number');
            $isBlocked = $request->input('is_blocked');

            $rowsAffected = DB::table('animals')
                ->where('lotto_id', $lottoId)
                ->where('number', $number)
                ->update([
                    'active' => $isBlocked,
                    'updated_at' => now()
                ]);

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
