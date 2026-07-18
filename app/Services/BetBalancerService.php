<?php

namespace App\Services;

use App\Models\Bets;
use App\Models\BetsTemp;
use App\Models\Lottery;
use App\Models\Configuration;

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
        $lottery = Lottery::find($lottoId);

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
            ->sum('amount');

        // Sumar lo apostado actual para el número en temporal, para el mismo sorteo y fecha
        $currentAnimalTotalTemp = BetsTemp::where('lotto_id', $lottoId)
            ->where('draw_id', $drawId)
            ->where('date_bet', $dateBet)
            ->where('number', $animalNumber)
            ->sum('amount');

        $currentAnimalTotal = $currentAnimalTotalBets + $currentAnimalTotalTemp;

        $newAnimalTotal = $currentAnimalTotal + $betAmount;

        // Chequeo estricto por máximo permitido por número de la lotería
        if ($newAnimalTotal > (float)$lottery->maximum_bet) {
            // Calcular cuánto puede apostar todavía
            $maxAvailable = max(0, (float)$lottery->maximum_bet - $currentAnimalTotal);
            return [
                'allowed' => false,
                'message' => "Ha alcanzado el máximo permitido para el número {$animalNumber} en este sorteo. Puede apostar máximo: $" . number_format($maxAvailable, 2),
                'max_available' => round($maxAvailable, 2)
            ];
        }

        return ['allowed' => true];
    }
}
