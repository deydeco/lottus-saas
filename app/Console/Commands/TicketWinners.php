<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\WinningNumber;
use App\Models\Bets;
use App\Models\Configuration;
use App\Models\Lottery;
use Carbon\Carbon;
use App\Http\Controllers\Cashier\DepositsController;
use App\Traits\UtilsTrait;

class TicketWinners extends Command
    {
    use UtilsTrait;
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:ticket-winners {date?}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Command description';

    /**
     * Execute the console command.
     */
    public function handle()
    {

        $date = $this->argument('date');
        $lotteries = Lottery::get();

        $deposits = new DepositsController;

        $now = Carbon::now('America/Caracas');
        $currentDate = $date != null ? $date : $now->format('Y-m-d');
        $winners = WinningNumber::where('date_draw', $currentDate)->orderBy('lotto_id', 'ASC')->orderBy( 'draw_id', 'ASC')->get();
        $result = [];
        $found = [];
        $multiplier = 10;
        foreach ($winners as $key => $value) {
            $drawId = \App\Models\Draw::where('lotto_id', $value->lotto_id)
                ->where('number_draws', $value->draw_id)
                ->value('id');
            $number = $this->fixNumber($value->number);
            $updated = 0;
            if ($drawId) {
                $multiplier = 0;
                foreach ($lotteries as $lottery) {
                    if ($lottery->id == $value->lotto_id) {
                        $multiplier = (float) $lottery->awards;
                        break;
                    }
                }

                $updated = Bets::where([
                        ['lotto_id', '=', $value->lotto_id],
                        ['draw_id', '=', $drawId],
                        ['number', '=', $number],
                        ['date_bet', '=', $currentDate],
                        ['prize', '=', 0],
                    ])->update([
                        'prize' => 1,
                        // 'paid' => 1,
                        'award' => \DB::raw("amount * {$multiplier}")
                    ]);
            }

            $request = Bets::where('lotto_id', $value->lotto_id)
                ->where('draw_id', $drawId)
                ->where('number', $number)
                ->where('date_bet', $currentDate)
                ->where('prize', 1)->get();
            // Se debe crear un registro de depósito para cada ticket ganador, "amount * {$multiplier}" para acreditarlo en la billetera.
            if ($updated > 0 && $request->count() > 0) {
                $deposits->addDepositTicketWinner($request);
            }

            $found[] = [
                'lotto_id' => $value->lotto_id,
                'draw_id' => $value->draw_id,
                'number' => $number,
                'updated' => $updated,
            ];
            if ($updated == 1)
                $result[] = $updated;

        }
        $totalGanadores = count($result);
        $mensaje = "Reporte de ganadores del día:\n";
        $mensaje .= "Total de ganadores: {$totalGanadores}\n";
        // $mensaje .= "Multiplicador aplicado: {$multiplier}\n";
        $mensaje .= "Detalle:\n";
        foreach ($found as $ganador) {
            $mensaje .= "- Lotería ID: {$ganador['lotto_id']}, Sorteo ID: {$ganador['draw_id']}, Número: {$ganador['number']}, Actualizados: {$ganador['updated']}\n";
        }
        $this->info($mensaje);
    }
}
