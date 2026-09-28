<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use App\Traits\UtilsTrait;

use Exception;

class AnimalAdmissionController extends Controller
{
    use UtilsTrait;

    public function __construct() {
        $this->configureLotteryUser();
    }
    /**
     * Obtiene la lista de loterías activas para el manager de animalitos,
     * adjuntando los sorteos correspondientes a cada lotería.
     * Útil para cargar al inicio y mostrar el selector de loterías en el frontend.
     * Siempre responde con JSON.
     */
    public function getActiveLotteries(Request $request)
    {
        try {
            $userId = Auth::user()->id;
            // Obtener todas las loterías
            $lotteries = DB::table('lotteries_configuration_user')
                ->where('user_id', $userId)
                ->orderBy('lotteries_id', 'asc')
                ->get();

            $lotteryIds = $lotteries->pluck('lotteries_id');

            // Obtener todos los sorteos de todas las loterías de un solo query
            $draws = DB::table('draws')
                ->whereIn('lotto_id', $lotteryIds)
                ->orderBy('id', 'asc')
                ->get();

            // Obtener las activaciones/desactivaciones (operan como "bloqueos") desde 'lotteries_activations'
            $activations = DB::table('lotteries_activations')
                ->where('user_id', $userId)
                ->whereIn('lotto_id', $lotteryIds)
                ->get();

            // Mapeos para acceso rápido
            $lotteryActivationMap = [];
            $drawActivationMap = [];

            foreach ($activations as $activation) {
                // la tabla tiene: user_id, lotto_id, draw_id, animal_id, date_to, deactivated_lottery, deactivated_draw, deactivated_number, ...
                // Si draw_id y animal_id son nulos => entrada de lotería
                if (is_null($activation->draw_id) && is_null($activation->animal_id)) {
                    // Estado: si está desactivada (deactivated_lottery = true), lotteryActivationMap[id] = false
                    $lotteryActivationMap[$activation->lotto_id] = !$activation->deactivated_lottery;
                } elseif (!is_null($activation->draw_id) && is_null($activation->animal_id)) {
                    // Es activación específica de sorteo de una lotería
                    $drawActivationMap[$activation->lotto_id . '-' . $activation->draw_id] = !$activation->deactivated_draw;
                }
                // Si tuviera lógica de animal_id, iría aquí.
            }

            // Agrupar draws por lotería
            $drawsByLottery = $draws->groupBy('lotto_id');

            // Construir la respuesta
            $data = $lotteries->map(function ($lottery) use ($drawsByLottery, $lotteryActivationMap, $drawActivationMap) {
                $draws = isset($drawsByLottery[$lottery->lotteries_id]) ? $drawsByLottery[$lottery->lotteries_id] : collect();

                // Una loteria ESTA ACTIVA si ninguna entrada en loteries_activations indica desactivado, por defecto true
                $lotteryActive = array_key_exists($lottery->lotteries_id, $lotteryActivationMap) ? $lotteryActivationMap[$lottery->lotteries_id] : true;

                return [
                    'id'     => $lottery->lotteries_id,
                    'name'   => $lottery->name,
                    'folder' => $lottery->folder,
                    'active' => $lotteryActive,
                    'draws'  => $draws->map(function ($draw) use ($drawActivationMap, $lottery) {
                        // Un sorteo ESTA ACTIVO si ninguna entrada en loteries_activations indica desactivado, por defecto true
                        $key = $lottery->lotteries_id . '-' . $draw->id;
                        $drawActive = array_key_exists($key, $drawActivationMap) ? $drawActivationMap[$key] : true;
                        return [
                            'id'          => $draw->id,
                            'lottoId'     => $draw->lotto_id,
                            'description' => $draw->description,
                            'hours'       => $draw->hours,
                            'active'      => $drawActive,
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
     * Unifica la activación y desactivación personalizada de loterías, sorteos y animalitos para usuarios,
     * almacenando la personalización en una tabla 'lotteries_activations'.
     * Espera: user_id (obligatorio), lotto_id (nullable), draw_id (nullable), animal_id (nullable), date_to (obligatorio), is_active (boolean)
     * Solo responde con JSON.
     */
    public function setUserActivation(Request $request)
    {
        try {
            $request->validate([
                'lotto_id'  => 'nullable|integer|exists:lotteries,id',
                'draw_id'   => 'nullable|integer|exists:draws,id',
                'animal_id' => 'nullable|integer|exists:animals,id',
                'is_blocked' => 'required|boolean',
                'element'   => 'required|string|in:lottery,draw,number',
                // 'user_id'  => 'required|integer|exists:users,id',
                // 'date_to'  => 'nullable|date',
            ]);

            $userId = auth()->id();
            if (!$userId) {
                return response()->json([
                    'error' => 'Unauthorized',
                    'message' => 'Usuario no autenticado',
                ], 401);
            }

            $lottoId   = $request->input('lotto_id');
            $drawId    = $request->input('draw_id');
            $animalId  = $request->input('animal_id');
            $isBlocked = $request->input('is_blocked');
            $element   = $request->input('element');

            // date_to para la tabla, default 1 año si no envían
            $dateTo = $request->input('date_to');
            if (!$dateTo) {
                $dateTo = now()->addYear();
            }

            // Variables para deactivation según el elemento
            $deactivatedLottery = false;
            $deactivatedDraw = false;
            $deactivatedNumber = false;

            if ($element === 'lottery') {
                $deactivatedLottery = $isBlocked ? false : true;
            } elseif ($element === 'draw') {
                $deactivatedDraw = $isBlocked ? false : true;
            } elseif ($element === 'number') {
                $deactivatedNumber = $isBlocked ? false : true;
            }

            // Buscar registro actual para la combinación user/lotto/draw/animal según el elemento
            $query = DB::table('lotteries_activations')->where('user_id', $userId);

            if ($element === 'lottery') {
                $query->where('lotto_id', $lottoId)
                      ->whereNull('draw_id')
                      ->whereNull('animal_id');
            } elseif ($element === 'draw') {
                $query->where('lotto_id', $lottoId)
                      ->where('draw_id', $drawId)
                      ->whereNull('animal_id');
            } elseif ($element === 'number') {
                $query->where('lotto_id', $lottoId)
                      ->where('draw_id', $drawId)
                      ->where('animal_id', $animalId);
            }

            $activation = $query->first();

            $stored = false;
            // Si se está bloqueando (is_blocked = true), DEBE crear o actualizar el registro
            if (!$isBlocked) {
                $recordData = [
                    'user_id'              => $userId,
                    'lotto_id'             => $lottoId,
                    'draw_id'              => $drawId,
                    'animal_id'            => $animalId,
                    'date_to'              => $dateTo,
                    'deactivated_lottery'  => $deactivatedLottery,
                    'deactivated_draw'     => $deactivatedDraw,
                    'deactivated_number'   => $deactivatedNumber,
                    'updated_at'           => now(),
                ];

                if (!$activation) {
                    $recordData['created_at'] = now();
                    DB::table('lotteries_activations')->insert($recordData);
                } else {
                    DB::table('lotteries_activations')->where('id', $activation->id)->delete();
                }
                $stored = true;
            } else {
                // habilitar loteria, sorteos y numeros
                if($element == 'lottery') {
                    DB::table('lotteries_activations')->where('user_id', $userId)->where('lotto_id', $lottoId)->whereNull('draw_id')->whereNull('animal_id')->delete();
                } else if($element == 'draw') {
                    DB::table('lotteries_activations')->where('user_id', $userId)->where('lotto_id', $lottoId)->where('draw_id', $drawId)->whereNull('animal_id')->delete();
                } else if($element == 'number') {
                    DB::table('lotteries_activations')->where('user_id', $userId)->where('lotto_id', $lottoId)->where('draw_id', $drawId)->where('animal_id', $animalId)->delete();
                }
                $stored = false;
            }

            $response = [
                'user_id'              => $userId,
                'lotto_id'             => $lottoId,
                'draw_id'              => $drawId,
                'animal_id'            => $animalId,
                'date_to'              => $dateTo,
                'deactivated_lottery'  => $deactivatedLottery,
                'deactivated_draw'     => $deactivatedDraw,
                'deactivated_number'   => $deactivatedNumber,
                'stored'               => $stored, // true si insert/update, false si borrado
            ];

            return response()->json($response, 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error' => 'Validation error',
                'details' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Server error',
                'message' => 'An error occurred while updating activation. Please try again or contact support.',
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
            $drawId = $request->input('draw_id');

            // Obtener todos los animales para la lotería indicada
            $animals = DB::table('animals')
                ->where('lotto_id', $lottoId)
                ->orderByRaw('CAST(number AS UNSIGNED) ASC')
                ->get();

            // Consultar activaciones específicas por animal_id (para bloqueos de número)
            $animalActivations = DB::table('lotteries_activations')
                ->where('lotto_id', $lottoId)
                ->where('draw_id', $drawId)
                ->whereNotNull('animal_id')
                ->where('deactivated_number', true)
                ->get()
                ->keyBy('animal_id');

            $formattedData = $animals->map(function ($animal) use ($animalActivations) {
                // Consultar si el registro deactivado existe y está true
                $isNumberDeactivated =
                    isset($animalActivations[$animal->id]) &&
                    $animalActivations[$animal->id]->deactivated_number == true;

                return [
                    'id'                    => $animal->id,
                    'lotto_id'              => $animal->lotto_id,
                    'number'                => $animal->number,
                    'name'                  => $animal->name,
                    'color'                 => $animal->color,
                    'image'                 => $animal->image,
                    // Lo almacenado en lotteries_activations.deactivated_number: true = bloqueado (NO activo)
                    'deactivated_number'    => (bool) $isNumberDeactivated,
                    // Para compatibilidad frontend: isBlocked = !activo = deactivated_number
                    'isBlocked'             => (bool) $isNumberDeactivated,
                ];
            });

            return response()->json($formattedData, 200);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error' => 'Validation error',
                'details' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Error al obtener animalitos para el manager:', [
                'msg' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json([
                'error' => 'Server error',
                'message' => 'Unable to fetch animal matrix. Please try again or contact support.',
            ], 500);
        }
    }

}
