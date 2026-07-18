<?php

namespace App\Services;

use App\Models\Bets;
use App\Models\Configuration;

class BetBalancerService
{
    /**
     * Valida si una apuesta puede realizarse con base en la lógica de gestión de riesgo.
     *
     * @param int $drawId
     * @param string $animalNumber
     * @param float $betAmount
     * @return array
     */
    public function validateBet(int $lottoId, int $drawId, string $dateBet, string $animalNumber, float $betAmount): array
    {
        // Obtener configuraciones relevantes
        $configRows = Configuration::whereIn('action', [
            'MIN_THRESHOLD_USD',
            'PAYOUT_MULTIPLIER',
            'COVERAGE_REQUIRED'
        ])->get();

        $config = [];
        foreach ($configRows as $row) {
            $config[$row->action] = $row->value_numeric;
        }

        // Validar existencia de configuraciones requeridas
        if (
            !isset($config['MIN_THRESHOLD_USD']) ||
            !isset($config['PAYOUT_MULTIPLIER']) ||
            !isset($config['COVERAGE_REQUIRED'])
        ) {
            return [
                'allowed' => false,
                'message' => "Configuraciones no encontradas para control de apuestas.",
            ];
        }

        // 1. Obtener el total apostado para el sorteo actual (todas las jugadas en total)
        $totalPool = Bets::where('draw_id', $drawId)->sum('amount');

        // 2. Obtener el total actual apostado para el animal específico
        $currentAnimalTotal = Bets::where('lotto_id', $lottoId)
            ->where('draw_id', $drawId)
            ->where('date_bet', $dateBet)
            ->where('number', $animalNumber)
            ->sum('amount');

        $newAnimalTotal = $currentAnimalTotal + $betAmount;
        $potentialPayout = $newAnimalTotal * $config['PAYOUT_MULTIPLIER'];

        // 3. Chequeo de umbral: permitir sin restricciones si la suma es menor al mínimo
        if ($newAnimalTotal < $config['MIN_THRESHOLD_USD']) {
            return ['allowed' => true];
        }

        /**
         * Lógica de balanceo:
         * El pozo debe cubrir al menos el porcentaje configurado (p.ej., 80%)
         * de lo que se podría pagar por este número.
         * (totalPool + nuevaApuesta) >= (potencialPayout * COVERAGE_REQUIRED)
         */
        $updatedTotalPool = $totalPool + $betAmount;
        $requiredCoverage = $potentialPayout * $config['COVERAGE_REQUIRED'];

        if ($updatedTotalPool < $requiredCoverage) {
            // Calcular cuánto puede apostar realmente sin sobrepasar el límite
            $maxAllowedAmount = ($updatedTotalPool / ($config['PAYOUT_MULTIPLIER'] * $config['COVERAGE_REQUIRED'])) - $currentAnimalTotal;
            // Si ya llegó al tope, retornar 0 como máximo disponible
            $maxAllowedAmount = max(0, $maxAllowedAmount);

            return [
                'allowed' => false,
                'message' => "Límite de riesgo alcanzado para este número. Apuesta máxima permitida: $".number_format($maxAllowedAmount, 2),
                'max_available' => round($maxAllowedAmount, 2)
            ];
        }

        return ['allowed' => true];
    }
}
