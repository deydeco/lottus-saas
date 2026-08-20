<?php

namespace App\Console\Commands;

use App\Models\TripleBet;
use App\Models\TripleResult;
use App\Models\TripleTicket;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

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
                    if (($bet->bet_type === 'triple' && $bet->number === $result->winning_number) || ($bet->bet_type === 'terminal' && $bet->number === substr($result->winning_number, -2))) {
                        $bet->update(['status' => 'won', 'award' => 6000]);
                        $hasWinningBet = true;

                    } else {
                        $bet->update(['status' => 'lost', 'award' => 0]);
                    }
                }

                // Actualizar estado general del ticket
                if ($hasWinningBet) {
                    $ticket->update(['status' => 'won', 'award' => 6000 ]);
                } elseif ($allBetsEvaluated) {
                    // Si todas las jugadas del ticket ya salieron y ninguna ganó, se marca como perdido
                    $ticket->update(['status' => 'lost', 'award' => 0]);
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
}
