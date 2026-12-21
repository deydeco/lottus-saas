<?php

namespace App\Console\Commands;

use App\Models\Lottery;
use App\Models\Draw;
use App\Models\WinningNumber;
use App\Http\Controllers\NotificationsResultController;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use App\Traits\UtilsTrait;
use Carbon\Carbon;

class UpdateAnimalsResult extends Command
{
    use UtilsTrait;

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
    protected $description = 'Actualiza los resultados de las loterías de animalitos vía web scraping';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $search = $this->argument('search');
        $date = $this->argument('date');
        $now = Carbon::now('America/Caracas');
        $yesterday = null;
        if ($date == 'ayer') {
            $date = $now->yesterday()->format('Y-m-d');
            $yesterday = 'ayer';
        } else {
            $date = $date != null ? $date : $now->format('Y-m-d');
        }
        $lotteries = [];
        $availableLottery = null;

        if (empty($search) || ($search && preg_match('/\d{2}\/\d{2}\/\d{4}/', $search)) || ($date && preg_match('/\d{2}\/\d{2}\/\d{4}/', $date))) {
            $availableLottery = Lottery::where('active', 1)->get();
            foreach ($availableLottery as $value) {
                $lotteries[$value->folder] = $value->id;
            }
        } else {
            $singleLottery = Lottery::where('folder', $search)->first();
            if ($singleLottery) {
                $lotteries[$singleLottery->folder] = $singleLottery->id;
                $availableLottery = collect([$singleLottery]);
            } else {
                $this->info('Lotería no disponible');
                return;
            }
        }

        $scraper = new \App\Services\ScraperAnimalService;

        foreach ($lotteries as $key => $lot) {

            $resultados = $scraper->scrapeAnimals($key, $search, $date, $yesterday);

            foreach ($resultados as $res) {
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

                // Buscar el sorteo asociado por lotería y hora
                $tableDraw = Draw::where('lotto_id', $lotto_id)
                    ->where('hours', $hourFormatted)
                    ->first();

                // Si no existe la configuración del horario para esa lotería, registramos un log y continuamos
                if (!$tableDraw) {
                    // Log::warning('No se encontró el sorteo en la DB para la hora especificada', [
                    //     'lotto_id' => $lotto_id,
                    //     'hour' => $hourFormatted
                    // ]);
                    continue;
                }

                // Verificar si ya existe el resultado registrado
                $numberExits = WinningNumber::where('lotto_id', $lotto_id)
                    ->where('draw_id', $tableDraw->number_draws)
                    ->where('date_draw', $res['fecha'])
                    ->where('number', $res['numero'])
                    ->first();

                // Validar que $hourFormatted tiene un valor válido antes de guardar
                if ($hourFormatted && $hourFormatted !== '00:00:00') {
                    WinningNumber::updateOrCreate(
                        [
                            'lotto_id'  => $lotto_id,
                            'draw_id'   => $tableDraw->number_draws,
                            'date_draw' => $res['fecha'],
                            'hour_draw' => $hourFormatted,
                        ],
                        [
                            'number' => $res['numero'],
                            'name'   => $res['animal'],
                            'hour'   => $hourFormatted,
                        ]
                    );

                    if (!$numberExits) {
                        $lotteryName = '';
                        if ($availableLottery) {
                            $lotteryModel = $availableLottery->firstWhere('id', $lotto_id);
                            $lotteryName = $lotteryModel ? $lotteryModel->name : '';
                        }

                        $number = $res['animal'] . " (" . $res['numero'] . ")";
                        $draw = $this->formatDate($res['fecha'], 'es') . " / " . $hourFormatted;

                        $message = [
                            'type'        => 'result-animal',
                            'type_bets'   => 'Animalitos',
                            'lottery'     => $lotteryName,
                            'draw'        => $draw,
                            'lotto_id'    => $lotto_id,
                            'number'      => $number,
                            'only_number' => $res['numero'],
                        ];

                        $notifyTelegram = new NotificationsResultController;
                        $notifyTelegram->sendAlertTelegram($message);
                    }
                } else {
                    // Log::warning('No se pudo guardar el resultado por hora inválida', [
                    //     'lottery'        => $key,
                    //     'res'            => $res,
                    //     'hour_original'  => $hourOriginal,
                    //     'hour_formatted' => $hourFormatted,
                    // ]);
                }
            }
        }

        $this->info('Resultados actualizados correctamente.');
    }
}
