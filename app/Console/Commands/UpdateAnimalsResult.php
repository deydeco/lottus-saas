<?php

namespace App\Console\Commands;
use App\Models\Lottery;
use App\Models\Draw;
use App\Models\WinningNumber;
use Illuminate\Console\Command;

class UpdateAnimalsResult extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:update-animals-result {search?} {date?}';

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
        $search = $this->argument('search');
        $date = $this->argument('date');

        $lotteries = [];
        if (empty($search) || $search == null || $search == '' || ($search && preg_match('/\d{2}\/\d{2}\/\d{4}/', $search)) || ($date && preg_match('/\d{2}\/\d{2}\/\d{4}/', $date))) {
            $availableLottery = Lottery::where('active', 1)->get();
            foreach ($availableLottery as $key => $value) {
                $lotteries[$value->folder] = $value->id;
            }
        } else {
            $availableLottery = Lottery::where('folder', $search)->first();
            if($availableLottery) {
                $lotteries[$availableLottery->folder] = $availableLottery->id;
            } else {
                $this->info('Loteria no disponible');
            }
        }

        $scraper = new \App\Services\ScraperAnimalService;

        foreach ($lotteries as $key => $lot) {

            $resultados = $scraper->scrapeAnimals($key, $search, $date);

            foreach ($resultados as $res) {
                // Guardamos o actualizamos en la base de datos
                $lotto_id = $lot;
                $hourOriginal = $res['hora'];
                $hourFormatted = null;
                if (!empty($hourOriginal)) {
                    try {
                        $dt = \DateTime::createFromFormat('g:i A', $hourOriginal);
                        if ($dt) {
                            $hourFormatted = $dt->format('H:i:s');
                        }
                    } catch (\Exception $e) {
                        $hourFormatted = null;
                    }
                }
                $tableDraw = Draw::where('lotto_id', $lotto_id)
                ->where('hours', $hourFormatted)->first();

                // Validar que $hourFormatted tiene un valor válido antes de guardar
                if ($hourFormatted && $hourFormatted !== '00:00:00') {
                    \App\Models\WinningNumber::updateOrCreate(
                        [
                            'lotto_id'    => $lotto_id,
                            'draw_id'     => $tableDraw ? $tableDraw->number_draws : null,
                            'number'      => $res['numero'],
                            'hour_draw'   => $hourFormatted,
                            'name'        => $res['animal'],
                            'date_draw'   => $res['fecha'],
                            'hour'        => $hourFormatted,
                        ],
                        [
                            'number'      => $res['numero'],
                            'hour_draw'   => $hourFormatted,
                        ]
                    );
                } else {
                    // Opcional: puedes registrar en un log los casos en los que la hora no es válida
                    \Log::warning('No se pudo guardar el resultado por hora inválida', [
                        'lottery' => $lot,
                        'res'     => $res,
                        'hour_original' => $hourOriginal,
                        'hour_formatted' => $hourFormatted,
                    ]);
                }
                // dd($resultados, $res);
            }
        }
        $this->info('Resultados actualizados correctamente.');
    }
}
