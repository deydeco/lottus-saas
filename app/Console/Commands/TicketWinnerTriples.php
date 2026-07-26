<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Services\ScraperTriplesService;

class TicketWinnerTriples extends Command
{
    // Nombre de la clase/coincide con el nombre del archivo - Laravel busca el archivo según clase
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:triples-result {--date= : Fecha específica YYYY-MM-DD}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Extrae los resultados de las loterías configuradas desde TuAzar';

    /**
     * Execute the console command.
     */
    public function handle(ScraperTriplesService $scraper): int
    {
        $this->info('Iniciando extracción de resultados desde TuAzar...');

        $date = $this->option('date');
        $count = $scraper->scrapeAndStore($date);

        $this->info("¡Proceso completado! Se procesaron/actualizaron {$count} resultados.");

        return Command::SUCCESS;
    }
}
