<?php

namespace App\Console\Commands;

use App\Models\TripleBet;
use App\Models\TripleRaffle;
use App\Models\TripleLotteryUser;
use App\Models\TripleResult;
use App\Models\TripleTicket;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

/**
 * NOTA IMPORTANTE:
 * Este comando se ejecuta desde consola, por lo que no existe un usuario autenticado.
 * Por eso, no se puede usar Auth::user()->id ni ninguna variable de sesión de usuario.
 * El user_id asociado a la apuesta debe estar accesible a través del modelo $bet o $ticket,
 * o debe ajustarse la lógica para obtenerlo correctamente.
 */

class CheckWinningTickets extends Command
{
    /**
     * El nombre y la firma del comando.
     *
     * @var string
     */
    protected $signature = 'app:check-winners';

    /**
     * Descripción del comando.
     *
     * @var string
     */
    protected $description = 'Verifica los tickets de las últimas 72 horas pendientes y marca los premios y jugadas ganadoras según los resultados registrados';

    /**
     * Ejecutar el comando.
     */
    public function handle(): int
    {
        $this->info('Iniciando verificación de tickets ganadores para las últimas 72 horas...');

        $now = Carbon::now();
        $startTime = $now->copy()->subHours(72);

        // Cargar tickets pendientes en el rango de las últimas 72 horas, junto con sus jugadas y el sorteo de cada jugada
        $pendingTickets = TripleTicket::whereIn('status', ['pending', 'active'])
            ->where('created_at', '>=', $startTime)
            ->with(['bets.raffle'])
            ->get();

        if ($pendingTickets->isEmpty()) {
            $this->info('No hay tickets pendientes por verificar en las últimas 72 horas.');
            return Command::SUCCESS;
        }

        $ticketsEvaluated = 0;
        $winningTickets = 0;

        foreach ($pendingTickets as $ticket) {
            $hasWinningBet = false;
            $allBetsEvaluated = true;

            DB::transaction(function () use ($ticket, &$hasWinningBet, &$allBetsEvaluated) {
                foreach ($ticket->bets as $bet) {
                    // Si la jugada ya fue procesada, omitimos el chequeo
                    if ($bet->status !== 'pending') {
                        if ($bet->status === 'won') {
                            $hasWinningBet = true;
                        }
                        continue;
                    }

                    $raffle = $bet->raffle;
                    if (!$raffle) {
                        $allBetsEvaluated = false;
                        continue;
                    }

                    // Buscar el resultado correspondiente a la lotería, hora/sorteo y fecha del ticket
                    $result = TripleResult::where('lottery_id', $raffle->triple_lottery_id)
                        ->where(function ($query) use ($raffle) {
                            $query->where('draw_time', $raffle->draw_time)
                                  ->orWhere('draw', $raffle->draw);
                        })
                        ->whereDate('result_date', $ticket->created_at->toDateString())
                        ->first();

                    if (!$result) {
                        // El resultado de esta jugada aún no ha sido cargado
                        $allBetsEvaluated = false;
                        continue;
                    }

                    // Evaluar si la jugada es ganadora
                    if ($bet->bet_type === 'triple' && $bet->number === $result->winning_number) {
                        // Exact triple match
                        $amountWinner = $this->calculateAward($bet, $ticket);
                        $bet->update(['status' => 'won', 'award' => $amountWinner]);
                        $hasWinningBet = true;

                    } elseif ($bet->bet_type === 'terminal') {
                        $terminalGanador = (int)substr($result->winning_number, -2);
                        $numeroJugado = (int)$bet->number;

                        if ($numeroJugado === $terminalGanador) {
                            // terminal exacto
                            $amountWinner = $this->calculateAward($bet, $ticket);
                            $bet->update(['status' => 'won', 'award' => $amountWinner]);
                            $hasWinningBet = true;
                        } elseif ($numeroJugado === ($terminalGanador + 1) || $numeroJugado === ($terminalGanador - 1)) {
                            // terminal aproximación
                            $amountWinner = $this->calculateAward($bet, $ticket, 'terminal_aprox');
                            $bet->update([
                                'status' => 'won',
                                'award' => $amountWinner,
                                'bet_type' => 'terminal_aprox' // Cambia el tipo solo si es aproximacion
                            ]);
                            $hasWinningBet = true;
                        } else {
                            $bet->update(['status' => 'lost', 'award' => 0]);
                        }

                    } else {

                        $bet->update(['status' => 'lost', 'award' => 0]);
                    }
                }

                // Actualizar estado general del ticket
                if ($hasWinningBet) {
                    $ticket->update(['status' => 'won']);
                } elseif ($allBetsEvaluated) {
                    // Si todas las jugadas del ticket ya salieron y ninguna ganó, se marca como perdido
                    $ticket->update(['status' => 'lost']);
                }
            });

            if ($hasWinningBet) {
                $winningTickets++;
            }
            $ticketsEvaluated++;
        }

        $this->info("Proceso completado. Tickets evaluados (últimas 72 horas): {$ticketsEvaluated} | Tickets ganadores: {$winningTickets}");

        return Command::SUCCESS;
    }


    public function calculateAward($bet, $ticket = null)
    {
        $lotteryUser = null;

        // Lógica: Intenta obtener el user_id desde la jugada o ticket asociado
        $userId = null;
        // Revisa si el bet tiene user_id
        if (isset($bet->user_id)) {
            $userId = $bet->user_id;
        }
        // De lo contrario, verifica si el ticket se pasó como argumento y tiene user_id
        elseif ($ticket && isset($ticket->user_id)) {
            $userId = $ticket->user_id;
        }
        // Si no, no es posible obtener un usuario en este contexto
        if (!$userId) {
            return 0;
        }

        $raffle = \App\Models\TripleRaffle::where('id', $bet->triple_raffle_id)
            ->first();

        $lotteryUser = \App\Models\TripleLotteryUser::where('triple_lottery_id', $raffle->triple_lottery_id)
            ->where('user_id', $userId)
           ->first();

        if (!$lotteryUser) {
            return 0;
        }

        // Calcular el premio dependiendo del tipo de apuesta
        if ($bet->bet_type === 'triple') {
            $awardMultiplier = $lotteryUser->awards_triple ?? 0;
        } elseif ($bet->bet_type === 'terminal') {
            $awardMultiplier = $lotteryUser->awards_terminal ?? 0;
        } elseif ($bet->bet_type === 'terminal_aprox') {
            $awardMultiplier = $lotteryUser->awards_termina_aprox ?? 0;
        } else {
            $awardMultiplier = 0;
        }

        return $bet->amount * $awardMultiplier;
    }
}
