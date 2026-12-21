<?php

namespace App\Services;

use App\Models\Bets;
use App\Models\BetsTemp;
use App\Models\Animal;
use App\Models\Lottery;
use App\Models\LotteryConfigurationUser;
use App\Models\LotteryActivation;
use App\Models\Configuration;
use Illuminate\Support\Facades\Auth;

class BetBalancerService
{
    /**
     * Valida si una apuesta puede realizarse, evitando superar el máximo configurado por número.
     *
     * @param int $lottoId
     * @param int $drawId
     * @param string $dateBet
     * @param string $animalNumber
     * @param float $betAmount
     * @return array
     */
    public function validateBet(int $lottoId, int $drawId, string $dateBet, string $animalNumber, float $betAmount): array
    {
        // Obtener la lotería y su máximo por jugador
        $lottery = LotteryConfigurationUser::where('lotteries_id', $lottoId)->first();

        if(!$lottery || !isset($lottery->maximum_bet)) {
            return [
                'allowed' => false,
                'message' => "No se pudo encontrar el máximo a apostar para la lotería seleccionada.",
            ];
        }

        // Sumar lo apostado actual para el número exacto, sorteo y fecha en Bets
        $currentAnimalTotalBets = Bets::where('lotto_id', $lottoId)
            ->where('draw_id', $drawId)
            ->where('date_bet', $dateBet)
            ->where('number', $animalNumber)
            ->where('user_id', Auth::user()->id)
            ->sum('amount');

        // Sumar lo apostado actual para el número en temporal, para el mismo sorteo y fecha
        $currentAnimalTotalTemp = BetsTemp::where('lotto_id', $lottoId)
            ->where('draw_id', $drawId)
            ->where('date_bet', $dateBet)
            ->where('number', $animalNumber)
            ->where('user_id', Auth::user()->id)
            ->sum('amount');

        $numberAnimal = Animal::where('number', $animalNumber)->where('lotto_id', $lottoId)->first();
        $numberActivate = LotteryActivation::where('lotto_id', $lottoId)
            ->where('draw_id', $drawId)
            ->where('user_id', Auth::user()->id)
            ->where('animal_id', $numberAnimal->id)->first();

        if ($numberActivate) {
            return [
                'allowed' => false,
                'message' => "No hay disponibilidad para el número {$animalNumber} en este sorteo, es posible que este bloqueado.",
                'max_available' => 0
            ];
        }

        $currentAnimalTotal = $currentAnimalTotalBets + $currentAnimalTotalTemp;

        $newAnimalTotal = $currentAnimalTotal + $betAmount;

        // Permite agregar lo máximo disponible, pero si el disponible es 0, muestra mensaje de no disponibilidad
        $maxAvailable = max(0, (float)$lottery->maximum_bet - $currentAnimalTotal);
        if ($newAnimalTotal > (float)$lottery->maximum_bet) {
            if ($maxAvailable <= 0) {
                return [
                    'allowed' => false,
                    'message' => "No hay disponibilidad para el número {$animalNumber} en este sorteo.",
                    'max_available' => 0
                ];
            } else {
                return [
                    'allowed' => true,
                    'partial' => true,
                    'message' => "Solo puede apostar un máximo de $" . number_format($maxAvailable, 2) . " para el número {$animalNumber} en este sorteo, fue ajustado automáticamente.",
                    'max_available' => round($maxAvailable, 2)
                ];
            }
        }


        return ['allowed' => true];
    }
}
