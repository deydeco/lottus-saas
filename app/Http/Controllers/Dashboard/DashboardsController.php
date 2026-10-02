<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use App\Models\Draw;
use App\Models\Bets;
use App\Models\BetsCombination;
use App\Models\WinningNumber;
use App\Models\Lottery;
use App\Models\Animal;
use App\Traits\UtilsTrait;

class DashboardsController extends Controller
{
    use UtilsTrait;

    public function __construct() {
        $this->configureLotteryUser();
    }

    // public function getDashboard(Request $request): JsonResponse {
    //     $userId = Auth::user()->id;
    //     $dateCurrent = $request->input('date_current');

    //     // Obtener el rango de tiempo permitido para apuestas activas: 7 AM a 9 PM del día actual

    //     $today = (isset($dateCurrent) && !empty($dateCurrent)) ? $dateCurrent : Carbon::today('America/Caracas');

    //     // $startTime = Carbon::now('America/Caracas'); // Tomar la hora actual
    //     $startTime = $today; // Tomar la hora actual

    //     $endTime = $today->copy()->setTime(21, 0, 0);    // 9:00 PM

    //     $activeDrawIds = Draw::whereTime('hours', '>=', $startTime->format('H:i:s'))->pluck('id');

    //     $activeBets = Bets::where('user_id', $userId)
    //         ->whereDate('date_bet', $today)
    //         ->whereIn('draw_id', $activeDrawIds)
    //         ->select('serial', 'draw')
    //         ->distinct()
    //         ->get();

    //     $activeBetsCombination = BetsCombination::where('user_id', $userId)
    //         ->whereDate('date_bet', $today)
    //         ->select('serial')
    //         ->distinct()
    //         ->get();

    //     // Obtener el total de apuestas y la suma total del campo award
    //     $bets = Bets::where('user_id', $userId)
    //         ->select('serial', 'draw')
    //         ->distinct()
    //         ->get();

    //     $betsToday = Bets::where('user_id', $userId)
    //         ->where('date_bet', $today)
    //         ->select('serial', 'draw')
    //         ->distinct()
    //         ->get();
    //     $totalAwardBets = Bets::where('user_id', $userId)->sum('award');

    //     $betsCombination = BetsCombination::where('user_id', $userId)
    //     ->select('serial')
    //     ->distinct()
    //     ->get();

    //     $betsCombinationToday = BetsCombination::where('user_id', $userId)
    //     ->where('date_bet', $today)
    //     ->select('serial')
    //     ->distinct()
    //     ->get();
    //     $totalAwardBetsCombination = BetsCombination::where('user_id', $userId)->sum('award');

    //     $totalBets = $bets->count() + $betsCombination->count();
    //     $totalActive = $activeBets->count() + $activeBetsCombination->count();
    //     $totalWins = (float)$totalAwardBets + (float)$totalAwardBetsCombination;

    //     // La efectividad es la proporción de apuestas ganadas respecto al total de tickets, expresada en porcentaje (%).

    //     // Contar cantidad de tickets "ganados" (donde award > 0) sobre Bets
    //     $winningBets = Bets::where('user_id', $userId)
    //         ->where('award', '>', 0)
    //         ->select('serial', 'draw')
    //         ->distinct()
    //         ->count();

    //     $winningBetsToday = Bets::where('user_id', $userId)
    //         ->where('award', '>', 0)
    //         ->where('date_bet', $today)
    //         ->select('serial', 'draw')
    //         ->distinct()
    //         ->count();

    //     // Contar cantidad de tickets "ganados" (donde award > 0) sobre BetsCombination
    //     $winningBetsCombination = BetsCombination::where('user_id', $userId)
    //         ->where('award', '>', 0)
    //         ->select('serial')
    //         ->distinct()
    //         ->count();

    //     $winningBetsCombinationToday = BetsCombination::where('user_id', $userId)
    //         ->where('award', '>', 0)
    //         ->where('date_bet', $today)
    //         ->select('serial')
    //         ->distinct()
    //         ->count();

    //     $totalWinningTickets = $winningBets + $winningBetsCombination;
    //     $totalWinningTicketsToday = $winningBetsToday + $winningBetsCombinationToday;
    //     $totalTickets = $bets->count() + $betsCombination->count();

    //     /*Efectivida hoy*/
    //     $totalTicketsToday = $betsToday->count() + $betsCombinationToday->count();
    //     $effectivenessPercentToday = $totalTicketsToday > 0 ? round(($totalWinningTicketsToday / $totalTicketsToday) * 100, 2) : 0;

    //     // Calcular la efectividad en porcentaje

    //     $effectivenessPercent = $totalTickets > 0 ? round(($totalWinningTickets / $totalTickets) * 100, 2) : 0;

    //     // Genera datos de reporte semanal agrupados por día de la semana (lunes a domingo).
    //     $weekDays = [
    //         1 => 'Mon',
    //         2 => 'Tue',
    //         3 => 'Wed',
    //         4 => 'Thu',
    //         5 => 'Fri',
    //         6 => 'Sat',
    //         7 => 'Sun'
    //     ];

    //     // Inicializa el arreglo de reporte semanal.
    //     $weeklyReport = [];

    //     // Obtenemos la fecha de cada día de la semana (lunes a domingo).
    //     // Laravel por defecto startOfWeek() es el lunes.
    //     // La clave debe ir de 1 a 7 por correspondencia con weekday (1: Monday ... 7: Sunday según Carbon/Laravel)
    //     $startOfWeek = $startTime->copy()->startOfWeek(); // 'America/Caracas'

    //     $datesByWeekday = [];
    //     for ($i = 1; $i <= 7; $i++) {
    //         $datesByWeekday[$i] = $startOfWeek->copy()->addDays($i-1)->toDateString();
    //     }

    //     foreach ($weekDays as $i => $dayName) {
    //         $weeklyReport[$i] = [
    //             'name' => __($dayName),
    //             'total' => 0,
    //             'active' => 0,
    //             'wins' => 0,
    //             'losses' => 0,
    //             'date' => $datesByWeekday[$i] ?? ''
    //         ];
    //     }

    //     // Obtiene el inicio y fin de la semana actual en la zona horaria correcta
    //     $endOfWeek = $startOfWeek->copy()->endOfWeek();

    //     // Betsn por día agrupado correctamente
    //     $betsByDay = DB::table(function ($query) use ($userId, $startOfWeek, $endOfWeek) {
    //         $query->from('bets') // Asegúrate de que este sea el nombre exacto de tu tabla
    //             ->where('user_id', $userId)
    //             ->whereBetween('date_bet', [$startOfWeek->toDateString(), $endOfWeek->toDateString()])
    //             ->selectRaw("
    //                 DATE(date_bet) as bet_date,
    //                 DAYOFWEEK(date_bet) as weekday,
    //                 serial,
    //                 draw,
    //                 MAX(award) as max_award
    //             ")
    //             ->groupBy('bet_date', 'weekday', 'serial', 'draw');
    //     }, 'sub')
    //     ->selectRaw("
    //         bet_date,
    //         weekday,
    //         COUNT(serial) as total,
    //         SUM(CASE WHEN max_award > 0 THEN 1 ELSE 0 END) as wins,
    //         SUM(CASE WHEN max_award = 0 THEN 1 ELSE 0 END) as losses
    //     ")
    //     ->groupBy('bet_date', 'weekday')
    //     ->get();


    //     // Bets activas normales por día (tickets activos = participa en algún draw activo en ese día)
    //     $activeBetsByDay = Bets::where('user_id', $userId)
    //         ->whereBetween('date_bet', [$startOfWeek->toDateString(), $endOfWeek->toDateString()])
    //         ->whereIn('draw_id', $activeDrawIds)
    //         ->selectRaw("DATE(date_bet) as bet_date, DAYOFWEEK(date_bet) as weekday, COUNT(DISTINCT serial) as active")
    //         ->groupBy('bet_date', 'weekday')
    //         ->get();

    //     // BetsCombination por día
    //     // BetsCombination por día agrupado correctamente
    //     $betsCombinationByDay = DB::table(function ($query) use ($userId, $startOfWeek, $endOfWeek) {
    //         $query->from('bets_combinations') // Asegúrate de que este sea el nombre exacto de tu tabla
    //             ->where('user_id', $userId)
    //             ->whereBetween('date_bet', [$startOfWeek->toDateString(), $endOfWeek->toDateString()])
    //             ->selectRaw("
    //                 DATE(date_bet) as bet_date,
    //                 DAYOFWEEK(date_bet) as weekday,
    //                 serial,
    //                 MAX(award) as max_award
    //             ")
    //             ->groupBy('bet_date', 'weekday', 'serial');
    //     }, 'sub')
    //     ->selectRaw("
    //         bet_date,
    //         weekday,
    //         COUNT(serial) as total,
    //         SUM(CASE WHEN max_award > 0 THEN 1 ELSE 0 END) as wins,
    //         SUM(CASE WHEN max_award = 0 THEN 1 ELSE 0 END) as losses
    //     ")
    //     ->groupBy('bet_date', 'weekday')
    //     ->get();


    //     // BetsCombination activas por día (NO existe draw_id en bets_combinations, así que calculamos activos como el número de combinaciones en el rango de fechas)
    //     $activeBetsCombinationByDay = collect();
    //     foreach ($betsCombinationByDay as $row) {
    //         $activeBetsCombinationByDay->push((object)[
    //             'bet_date' => $row->bet_date,
    //             'weekday' => $row->weekday,
    //             'active' => $row->total // asumimos todos los tickets de bets_combinations están activos ese día si existen
    //         ]);
    //     }

    //     // Consolidar los datos

    //     // Recorremos datos por fecha y asociamos a su día de la semana en weeklyReport
    //     foreach ($betsByDay as $row) {
    //         // Buscar el índice cuyo 'date' en $weeklyReport coincide con bet_date del row
    //         foreach ($weeklyReport as $idx => &$info) {
    //             if ($info['date'] == $row->bet_date) {
    //                 $info['total'] += (int)$row->total;
    //                 $info['wins'] += (int)$row->wins;
    //                 $info['losses'] += (int)$row->losses;
    //                 break;
    //             }
    //         }
    //     }
    //     unset($info);

    //     foreach ($betsCombinationByDay as $row) {
    //         // Buscar el índice cuyo 'date' en $weeklyReport coincide con bet_date del row
    //         foreach ($weeklyReport as $idx => &$info) {
    //             if ($info['date'] == $row->bet_date) {
    //                 $info['total'] += (int)$row->total;
    //                 $info['wins'] += (int)$row->wins;
    //                 $info['losses'] += (int)$row->losses;
    //                 break;
    //             }
    //         }
    //     }
    //     unset($info);

    //     // Convierte a un array en el orden habitual (lunes a domingo)
    //     $weeklyReportOrdered = [];
    //     foreach ($weekDays as $i => $dayName) {
    //         $weeklyReportOrdered[] = $weeklyReport[$i];
    //     }

    //     $data = [
    //         'summary' => [
    //             'total_bets' => $totalBets,
    //             'active_bets' => $totalActive,
    //             'closed_bets' => $totalBets - $totalActive,
    //             'total_wins' => $totalWins,
    //             'effectiveness' => $effectivenessPercent,
    //             'effectivenessToday' => $effectivenessPercentToday,
    //             'effectiveness_total_titcket' => $totalWinningTickets,
    //             'effectiveness_total_titcketToday' => $totalWinningTicketsToday,
    //             'weekly_report' => $weeklyReportOrdered
    //         ],
    //         'results' => $this->resultOfDay()[0],
    //         'lotteries' => $this->resultOfDay()[1],
    //         'mostDelayed' => $this->getMostDelayedAnimalitos(),
    //         'todayBets' => $this->getTodayBets(),
    //         'todayBetsTriple' => $this->getTodayBetsTriple(),
    //         'specialStrategies' => $this->getSpecialStrategies()
    //     ];
    //     return response()->json(['success' => true, $data]);
    // }
    public function getDashboard(Request $request): JsonResponse {
        $userId = Auth::user()->id;
        $dateCurrent = $request->input('date_current');

        // Convertir $today a objeto Carbon
        if (!empty($dateCurrent)) {
            $today = Carbon::parse($dateCurrent, 'America/Caracas')->startOfDay();
        } else {
            $today = Carbon::today('America/Caracas');
        }

        // Ahora $today es un objeto Carbon y podrás usar ->copy() sin problemas:
        $startTime = $today->copy();
        $endTime = $today->copy()->setTime(21, 0, 0);

        $activeDrawIds = Draw::whereTime('hours', '>=', $startTime->format('H:i:s'))->pluck('id');

        $activeBets = Bets::where('user_id', $userId)
            ->whereDate('date_bet', $today)
            ->whereIn('draw_id', $activeDrawIds)
            ->select('serial', 'draw')
            ->distinct()
            ->get();

        $activeBetsCombination = BetsCombination::where('user_id', $userId)
            ->whereDate('date_bet', $today)
            ->select('serial')
            ->distinct()
            ->get();

        // Obtener el total de apuestas y la suma total del campo award
        $bets = Bets::where('user_id', $userId)
            ->select('serial', 'draw')
            ->distinct()
            ->get();

        $betsToday = Bets::where('user_id', $userId)
            ->where('date_bet', $today)
            ->select('serial', 'draw')
            ->distinct()
            ->get();
        $totalAwardBets = Bets::where('user_id', $userId)->sum('award');

        $betsCombination = BetsCombination::where('user_id', $userId)
        ->select('serial')
        ->distinct()
        ->get();

        $betsCombinationToday = BetsCombination::where('user_id', $userId)
        ->where('date_bet', $today)
        ->select('serial')
        ->distinct()
        ->get();
        $totalAwardBetsCombination = BetsCombination::where('user_id', $userId)->sum('award');

        $totalBets = $bets->count() + $betsCombination->count();
        $totalActive = $activeBets->count() + $activeBetsCombination->count();
        $totalWins = (float)$totalAwardBets + (float)$totalAwardBetsCombination;

        // La efectividad es la proporción de apuestas ganadas respecto al total de tickets, expresada en porcentaje (%).

        // Contar cantidad de tickets "ganados" (donde award > 0) sobre Bets
        $winningBets = Bets::where('user_id', $userId)
            ->where('award', '>', 0)
            ->select('serial', 'draw')
            ->distinct()
            ->count();

        $winningBetsToday = Bets::where('user_id', $userId)
            ->where('award', '>', 0)
            ->where('date_bet', $today)
            ->select('serial', 'draw')
            ->distinct()
            ->count();

        // Contar cantidad de tickets "ganados" (donde award > 0) sobre BetsCombination
        $winningBetsCombination = BetsCombination::where('user_id', $userId)
            ->where('award', '>', 0)
            ->select('serial')
            ->distinct()
            ->count();

        $winningBetsCombinationToday = BetsCombination::where('user_id', $userId)
            ->where('award', '>', 0)
            ->where('date_bet', $today)
            ->select('serial')
            ->distinct()
            ->count();

        $totalWinningTickets = $winningBets + $winningBetsCombination;
        $totalWinningTicketsToday = $winningBetsToday + $winningBetsCombinationToday;
        $totalTickets = $bets->count() + $betsCombination->count();

        /*Efectivida hoy*/
        $totalTicketsToday = $betsToday->count() + $betsCombinationToday->count();
        $effectivenessPercentToday = $totalTicketsToday > 0 ? round(($totalWinningTicketsToday / $totalTicketsToday) * 100, 2) : 0;

        // Calcular la efectividad en porcentaje

        $effectivenessPercent = $totalTickets > 0 ? round(($totalWinningTickets / $totalTickets) * 100, 2) : 0;

        // Genera datos de reporte semanal agrupados por día de la semana (lunes a domingo).
        $weekDays = [
            1 => 'Mon',
            2 => 'Tue',
            3 => 'Wed',
            4 => 'Thu',
            5 => 'Fri',
            6 => 'Sat',
            7 => 'Sun'
        ];

        // Inicializa el arreglo de reporte semanal.
        $weeklyReport = [];

        // Obtenemos la fecha de cada día de la semana (lunes a domingo).
        // Laravel por defecto startOfWeek() es el lunes.
        // La clave debe ir de 1 a 7 por correspondencia con weekday (1: Monday ... 7: Sunday según Carbon/Laravel)
        $startOfWeek = $startTime->copy()->startOfWeek(); // 'America/Caracas'

        $datesByWeekday = [];
        for ($i = 1; $i <= 7; $i++) {
            $datesByWeekday[$i] = $startOfWeek->copy()->addDays($i-1)->toDateString();
        }

        foreach ($weekDays as $i => $dayName) {
            $weeklyReport[$i] = [
                'name' => __($dayName),
                'total' => 0,
                'active' => 0,
                'wins' => 0,
                'losses' => 0,
                'date' => $datesByWeekday[$i] ?? ''
            ];
        }

        // Obtiene el inicio y fin de la semana actual en la zona horaria correcta
        $endOfWeek = $startOfWeek->copy()->endOfWeek();

        // Betsn por día agrupado correctamente
        $betsByDay = DB::table(function ($query) use ($userId, $startOfWeek, $endOfWeek) {
            $query->from('bets') // Asegúrate de que este sea el nombre exacto de tu tabla
                ->where('user_id', $userId)
                ->whereBetween('date_bet', [$startOfWeek->toDateString(), $endOfWeek->toDateString()])
                ->selectRaw("
                    DATE(date_bet) as bet_date,
                    DAYOFWEEK(date_bet) as weekday,
                    serial,
                    draw,
                    MAX(award) as max_award
                ")
                ->groupBy('bet_date', 'weekday', 'serial', 'draw');
        }, 'sub')
        ->selectRaw("
            bet_date,
            weekday,
            COUNT(serial) as total,
            SUM(CASE WHEN max_award > 0 THEN 1 ELSE 0 END) as wins,
            SUM(CASE WHEN max_award = 0 THEN 1 ELSE 0 END) as losses
        ")
        ->groupBy('bet_date', 'weekday')
        ->get();


        // Bets activas normales por día (tickets activos = participa en algún draw activo en ese día)
        $activeBetsByDay = Bets::where('user_id', $userId)
            ->whereBetween('date_bet', [$startOfWeek->toDateString(), $endOfWeek->toDateString()])
            ->whereIn('draw_id', $activeDrawIds)
            ->selectRaw("DATE(date_bet) as bet_date, DAYOFWEEK(date_bet) as weekday, COUNT(DISTINCT serial) as active")
            ->groupBy('bet_date', 'weekday')
            ->get();

        // BetsCombination por día
        // BetsCombination por día agrupado correctamente
        $betsCombinationByDay = DB::table(function ($query) use ($userId, $startOfWeek, $endOfWeek) {
            $query->from('bets_combinations') // Asegúrate de que este sea el nombre exacto de tu tabla
                ->where('user_id', $userId)
                ->whereBetween('date_bet', [$startOfWeek->toDateString(), $endOfWeek->toDateString()])
                ->selectRaw("
                    DATE(date_bet) as bet_date,
                    DAYOFWEEK(date_bet) as weekday,
                    serial,
                    MAX(award) as max_award
                ")
                ->groupBy('bet_date', 'weekday', 'serial');
        }, 'sub')
        ->selectRaw("
            bet_date,
            weekday,
            COUNT(serial) as total,
            SUM(CASE WHEN max_award > 0 THEN 1 ELSE 0 END) as wins,
            SUM(CASE WHEN max_award = 0 THEN 1 ELSE 0 END) as losses
        ")
        ->groupBy('bet_date', 'weekday')
        ->get();


        // BetsCombination activas por día (NO existe draw_id en bets_combinations, así que calculamos activos como el número de combinaciones en el rango de fechas)
        $activeBetsCombinationByDay = collect();
        foreach ($betsCombinationByDay as $row) {
            $activeBetsCombinationByDay->push((object)[
                'bet_date' => $row->bet_date,
                'weekday' => $row->weekday,
                'active' => $row->total // asumimos todos los tickets de bets_combinations están activos ese día si existen
            ]);
        }

        // Consolidar los datos

        // Recorremos datos por fecha y asociamos a su día de la semana en weeklyReport
        foreach ($betsByDay as $row) {
            // Buscar el índice cuyo 'date' en $weeklyReport coincide con bet_date del row
            foreach ($weeklyReport as $idx => &$info) {
                if ($info['date'] == $row->bet_date) {
                    $info['total'] += (int)$row->total;
                    $info['wins'] += (int)$row->wins;
                    $info['losses'] += (int)$row->losses;
                    break;
                }
            }
        }
        unset($info);

        foreach ($betsCombinationByDay as $row) {
            // Buscar el índice cuyo 'date' en $weeklyReport coincide con bet_date del row
            foreach ($weeklyReport as $idx => &$info) {
                if ($info['date'] == $row->bet_date) {
                    $info['total'] += (int)$row->total;
                    $info['wins'] += (int)$row->wins;
                    $info['losses'] += (int)$row->losses;
                    break;
                }
            }
        }
        unset($info);

        // Convierte a un array en el orden habitual (lunes a domingo)
        $weeklyReportOrdered = [];
        foreach ($weekDays as $i => $dayName) {
            $weeklyReportOrdered[] = $weeklyReport[$i];
        }

        $data = [
            'summary' => [
                'total_bets' => $totalBets,
                'active_bets' => $totalActive,
                'closed_bets' => $totalBets - $totalActive,
                'total_wins' => $totalWins,
                'effectiveness' => $effectivenessPercent,
                'effectivenessToday' => $effectivenessPercentToday,
                'effectiveness_total_titcket' => $totalWinningTickets,
                'effectiveness_total_titcketToday' => $totalWinningTicketsToday,
                'weekly_report' => $weeklyReportOrdered
            ],
            'results' => $this->resultOfDay($dateCurrent)[0],
            'lotteries' => $this->resultOfDay($dateCurrent)[1],
            'mostDelayed' => $this->getMostDelayedAnimalitos(),
            'todayBets' => $this->getTodayBets($dateCurrent),
            'todayBetsTriple' => $this->getTodayBetsTriple($dateCurrent),
            'specialStrategies' => $this->getSpecialStrategies()
        ];
        return response()->json(['success' => true, $data]);
    }

    public function getDrawId($lotto_id, $draw_id) {
        $draw = Draw::where('lotto_id', $lotto_id)->where('number_draws', $draw_id)->first();
        return $draw;
    }

    public function resultOfDay($dateCurrent = '')
    {

        if (!empty($dateCurrent)) {
            $today = Carbon::parse($dateCurrent, 'America/Caracas')->startOfDay();
        } else {
            $today = Carbon::today('America/Caracas');
        }
        $winners = WinningNumber::where('date_draw', $today)
            ->orderBy('lotto_id')
            ->orderBy('draw_id')
            ->orderBy('hour_draw')
            ->get();

        foreach ($winners as $winner) {
            $draw_id = $this->getDrawId($winner->lotto_id, $winner->draw_id)->id;
            $winningTicketsCount = \DB::table('bets')
                ->where('date_bet', $today)
                ->where('prize', 1)
                ->where('number', $this->fixNumber($winner->number))
                ->where('draw_id', $draw_id)
                ->where('lotto_id', $winner->lotto_id)
                ->where('user_id', Auth::user()->id)
                ->count();
            $winner->winning_tickets_count = $winningTicketsCount > 0 ? $winningTicketsCount: null;
        }

        $activeLotteries = Lottery::where('active', 1)
            ->orderBy('id')
            ->get();

        return [$winners, $activeLotteries];
    }


    public function getMostDelayedAnimalitos()
    {
        // Traer todas las loterías activas (para obtener id y nombre)
        $lotteries = Lottery::where('active', 1)
            ->orderBy('id')
            ->get(['id', 'name']);

        $data = [];

        foreach ($lotteries as $lottery) {
            $lottoId = $lottery->id;

            // Traer los animalitos específicos para esta lotería
            // Asegúrate de que la tabla 'animals' tenga una columna 'lottery_id'
            $animals = Animal::where('lotto_id', $lottoId)
                ->select('number', 'name')
                ->get();

            $allAnimalNumbers = [];
            $numberToName = [];
            foreach ($animals as $animal) {
                $numNormalized = ($animal->number == 0) ? '00' : str_pad($animal->number, 2, '0', STR_PAD_LEFT);
                $allAnimalNumbers[] = $numNormalized;
                $numberToName[$numNormalized] = $animal->name;
            }
            $allAnimalNumbers = array_unique($allAnimalNumbers);

            // Para cada lotería, cuenta cuantas veces ha salido cada número
            $sub = WinningNumber::select('number', \DB::raw('COUNT(*) as appearances'))
                ->where('lotto_id', $lottoId)
                ->groupBy('number')
                ->get()
                ->keyBy(function ($item) {
                    // Normaliza el número: '00', '01', etc.
                    if ($item->number == 0) return '00';
                    return str_pad($item->number, 2, '0', STR_PAD_LEFT);
                });

            $leastList = [];
            foreach ($allAnimalNumbers as $number) {
                $appearances = isset($sub[$number]) ? (int)$sub[$number]['appearances'] : 0;

                $leastList[] = [
                    'number' => $number,
                    'name' => isset($numberToName[$number]) ? $numberToName[$number] : null,
                    'appearances' => $appearances,
                ];
            }

            // Ordenar por menor cantidad de salidas, luego por número
            usort($leastList, function ($a, $b) {
                return $a['appearances'] <=> $b['appearances'] ?: strcmp($a['number'], $b['number']);
            });

            // Tomar solo los 10 menos salidos de la lotería
            $data[] = [
                'lottery_id' => $lottery->id,
                'lottery_name' => $lottery->name,
                'least_drawn_numbers' => array_slice($leastList, 0, 10),
            ];
        }

        return $data;
    }

    /**
     * Obtiene la información del sorteo, incluyendo la hora (campo 'hours')
     * para verificar si la jugada ya pasó o no.
     */
    public function getDraw($id)
    {
        $draw = Draw::where('id', $id)->first();

        if ($draw) {
            return [
                'id' => $draw->id,
                'name' => $draw->name,
                'hours' => $draw->hours, // Puede ser string ("14:00") o array json con varios horarios
            ];
        }

        return null;
    }



public function getBetsOfDay(): JsonResponse {
    return response()->json(['success' => true, 'data' => $this->getTodayBets()]);
}


public function getTodayBets($dateCurrent = '')
{
    if (!empty($dateCurrent)) {
        // 1. Limpiamos primero la cadena a YYYY-MM-DD
        $cleanDate = substr($dateCurrent, 0, 10);
        // 2. Creamos la instancia de Carbon a partir de la fecha limpia
        $now = Carbon::parse($cleanDate, 'America/Caracas')->startOfDay();
    } else {
        $now = Carbon::now('America/Caracas');
    }

    // 3. Generamos la representación en string a partir del objeto Carbon ya validado
    $today = $now->format('Y-m-d');
    // $today = Carbon::now('America/Caracas')->format('Y-m-d');
    // $now = Carbon::now('America/Caracas');
    $userId = Auth::user()->id;

    // Definimos el rango para todo el día
    $startOfDay = $today . ' 00:00:00';
    $endOfDay = $today . ' 23:59:59';

    // Traer TODAS las apuestas del día
    $bets = Bets::where('user_id', $userId)
        ->whereBetween('date_bet', [$startOfDay, $endOfDay])
        ->orderByDesc('created_at')
        ->get([
            'id', 'lotto_id', 'draw_id', 'draw', 'number', 'name',
            'amount', 'date_bet', 'hour_bet', 'user_id', 'serial',
            'nticket', 'prize', 'award', 'paid', 'created_at'
        ]);

    $betsCombinations = BetsCombination::where('user_id', $userId)
        ->whereBetween('date_bet', [$startOfDay, $endOfDay])
        ->orderByDesc('created_at')
        ->get([
            'id', 'lotto_id', 'combination', 'amount', 'date_bet',
            'hour_bet', 'user_id', 'serial', 'prize', 'award',
            'paid', 'position', 'created_at'
        ]);

    $lotteries = Lottery::pluck('name', 'id');
    $lotteriesFolder = Lottery::pluck('folder', 'id');

    $betsBySerial = [];

    // Agrupar por serial
    $betsGroupedBySerial = [];
    foreach ($bets as $bet) {
        $betsGroupedBySerial[$bet->serial][] = $bet;
    }

    $betsCombinationsGroupedBySerial = [];
    foreach ($betsCombinations as $comb) {
        $betsCombinationsGroupedBySerial[$comb->serial][] = $comb;
    }

    // Procesar jugadas simples (Bets)
    foreach ($betsGroupedBySerial as $serial => $betsGroup) {
        $prizeSum = 0;
        $amountSum = 0;
        $draws = [];
        $details = [];
        $drawInfoList = [];
        $hasGanador = false;

        foreach ($betsGroup as $bet) {
            $amountSum += $bet->amount;

            $draw = $this->getDraw($bet->draw_id);
            $hourToUse = null;

            if ($draw && !empty($draw['hours'])) {
                $sortHours = is_array($draw['hours']) ? $draw['hours'] : [$draw['hours']];
                $betDrawFormatted = Carbon::parse($bet->draw)->format('H:i');
                foreach ($sortHours as $possibleHour) {
                    $possibleHourFormatted = Carbon::parse($possibleHour)->format('H:i');
                    if ($betDrawFormatted === $possibleHourFormatted) {
                        $hourToUse = $possibleHour;
                        break;
                    }
                }
                if (!$hourToUse) {
                    $hourToUse = $sortHours[0];
                }
            }
            if (!$hourToUse) {
                $hourToUse = $bet->draw ?: $bet->hour_bet;
            }

            try {
                $drawDateTime = Carbon::parse($today . ' ' . $hourToUse, 'America/Caracas');
            } catch (\Exception $e) {
                $drawDateTime = null;
            }

            $cleanHourView = $drawDateTime ? $drawDateTime->format('H:i:s') : $hourToUse;
            $drawKey = [
                'draw' => $bet->draw,
                'hour_bet' => $cleanHourView
            ];

            // Agregar a draws si no está
            $alreadyInDraws = false;
            foreach($draws as $drawItem) {
                if ($drawItem['draw'] == $drawKey['draw'] && $drawItem['hour_bet'] == $drawKey['hour_bet']) {
                    $alreadyInDraws = true;
                    break;
                }
            }
            if (!$alreadyInDraws) {
                $draws[] = $drawKey;
            }

            $drawInfoList[] = [
                'draw_id' => $bet->draw_id,
                'draw_time' => $hourToUse,
                'draw_datetime' => $drawDateTime,
                'passed' => $drawDateTime ? $now->gte($drawDateTime) : false,
            ];

            $details[] = [
                'type' => 'simple',
                'id' => $bet->id,
                'draw_id' => $bet->draw_id,
                'draw' => $bet->draw,
                'number' => $bet->number,
                'name' => $bet->name,
                'amount' => $bet->amount,
                'prize' => $bet->prize,
                'award' => $bet->award,
                'paid' => $bet->paid,
                'lottery_id' => $bet->lotto_id,
                'hour_bet' => $bet->hour_bet,
                'created_at' => $bet->created_at,
            ];

            $prizeSum += max(0, floatval($bet->award));

            if ($bet->award > 0 || $bet->prize > 0) {
                $hasGanador = true;
            }
        }

        $statusSimple = $bet->prize == 2 ? true : false;
        $prizeSum = $bet->prize == 2 ? 0 : $prizeSum;
        $betsBySerial[$serial] = [
            'amount' => $amountSum,
            'lottery' => $lotteries[$betsGroup[0]->lotto_id] ?? null,
            'folder' => $lotteriesFolder[$betsGroup[0]->lotto_id] ?? null,
            'draws' => $draws,
            'serial' => $serial,
            'date_bet' => $betsGroup[0]->date_bet,
            'prize' => $prizeSum,
            'details' => $details,
            'status' => 0,
            'canceled' => $statusSimple,
            '__draw_info' => $drawInfoList,
            '__has_ganador' => $hasGanador,
            '__is_combination' => false,
        ];
    }

    // Procesar combinaciones
    foreach ($betsCombinationsGroupedBySerial as $serial => $combGroup) {
        $prizeSum = 0;
        $amountSum = 0;
        $draws = [];
        $details = [];
        $drawInfoList = [];
        $hasGanador = false;

        foreach ($combGroup as $comb) {
            $amountSum += $comb->amount;
            $hourToUse = $comb->hour_bet;

            try {
                $drawDateTime = Carbon::parse($today . ' ' . $hourToUse, 'America/Caracas');
            } catch (\Exception $e) {
                $drawDateTime = null;
            }

            $drawKey = [
                'draw' => 'Combinada',
                'hour_bet' => $drawDateTime ? $drawDateTime->format('H:i:s') : $hourToUse,
            ];

            $alreadyInDraws = false;
            foreach($draws as $drawItem) {
                if ($drawItem['draw'] == $drawKey['draw'] && $drawItem['hour_bet'] == $drawKey['hour_bet']) {
                    $alreadyInDraws = true;
                    break;
                }
            }
            if (!$alreadyInDraws) {
                $draws[] = $drawKey;
            }

            $drawInfoList[] = [
                'draw_id' => $comb->draw_id ?? null,
                'draw_time' => $hourToUse,
                'draw_datetime' => $drawDateTime,
                'passed' => $drawDateTime ? $now->gte($drawDateTime) : false,
            ];

            $details[] = [
                'type' => 'combination',
                'id' => $comb->id,
                'combination' => $comb->combination,
                'position' => $comb->position,
                'amount' => $comb->amount,
                'prize' => $comb->prize,
                'award' => $comb->award,
                'paid' => $comb->paid,
                'hour_bet' => $comb->hour_bet,
                'lottery_id' => $comb->lotto_id,
                'created_at' => $comb->created_at,
            ];

            $prizeSum += max(0, floatval($comb->prize)) + max(0, floatval($comb->award));

            if ($comb->prize > 0 || $comb->award > 0) {
                $hasGanador = true;
            }
        }

        if (!isset($betsBySerial[$serial])) {
            $statusCB = $comb->prize == 2 ? true : false;
            $prizeSum = $comb->prize == 2 ? 0 : $prizeSum;
            $betsBySerial[$serial] = [
                'amount' => $amountSum,
                'lottery' => $lotteries[$combGroup[0]->lotto_id] ?? null,
                'folder' => $lotteriesFolder[$combGroup[0]->lotto_id] ?? null,
                'draws' => $draws,
                'serial' => $serial,
                'date_bet' => $combGroup[0]->date_bet,
                'prize' => $prizeSum,
                'details' => $details,
                'status' => 0,
                'canceled' => $statusCB,
                '__draw_info' => $drawInfoList,
                '__has_ganador' => $hasGanador,
                '__is_combination' => true,
            ];
        } else {
            $betsBySerial[$serial]['amount'] += $amountSum;
            $betsBySerial[$serial]['prize'] += $prizeSum;
            $betsBySerial[$serial]['details'] = array_merge($betsBySerial[$serial]['details'], $details);
            $betsBySerial[$serial]['draws'] = array_merge($betsBySerial[$serial]['draws'], $draws);
            $betsBySerial[$serial]['__draw_info'] = array_merge($betsBySerial[$serial]['__draw_info'], $drawInfoList);
            $betsBySerial[$serial]['__has_ganador'] = $betsBySerial[$serial]['__has_ganador'] || $hasGanador;
            $betsBySerial[$serial]['__is_combination'] = true;
        }
    }

    // Evaluación final del status
    foreach ($betsBySerial as $serial => &$ticket) {
        if (!empty($ticket['__draw_info'])) {
            // Verificar si EXISTE AL MENOS UN SORTEO PENDIENTE (que no ha pasado)
            $hasPendingDraws = false;
            foreach ($ticket['__draw_info'] as $info) {
                if (!$info['passed']) {
                    $hasPendingDraws = true;
                    break;
                }
            }

            if (isset($ticket['__is_combination']) && $ticket['__is_combination']) {
                $limiteHoraCombinada = Carbon::parse($today . ' 22:00:00', 'America/Caracas');
                if ($now->lt($limiteHoraCombinada)) {
                    $ticket['status'] = $ticket['__has_ganador'] ? 1 : 0;
                } else {
                    $ticket['status'] = $ticket['__has_ganador'] ? 1 : 2;
                }
            } else {
                // Si aún hay sorteos pendientes por realizarse en este ticket:
                if ($hasPendingDraws) {
                    // Status 3: Tiene sorteos premiados y aún faltan sorteos activos por jugar
                    // Status 0: Pendiente sin premios aun
                    $ticket['status'] = $ticket['__has_ganador'] ? 3 : 0;
                } else {
                    // Si ya pasaron TODOS los sorteos del ticket:
                    // Status 1: Ganador (todos jugados)
                    // Status 2: Perdedor (todos jugados)
                    $ticket['status'] = $ticket['__has_ganador'] ? 1 : 2;
                }
            }
        }

        unset($ticket['__draw_info']);
        unset($ticket['__has_ganador']);
        unset($ticket['__is_combination']);
    }
    unset($ticket);

    // Reordenar por la fecha de creación más reciente
    $tickets = array_values($betsBySerial);

    usort($tickets, function ($a, $b) {
        $maxA = null;
        $maxB = null;

        foreach ($a['details'] as $detail) {
            if (is_null($maxA) || $detail['created_at'] > $maxA) {
                $maxA = $detail['created_at'];
            }
        }
        foreach ($b['details'] as $detail) {
            if (is_null($maxB) || $detail['created_at'] > $maxB) {
                $maxB = $detail['created_at'];
            }
        }
        return strcmp($maxB, $maxA);
    });

    return $tickets;
}

public function getTodayBetsTriple($dateCurrent = '')
{
    if (!empty($dateCurrent)) {
        // 1. Limpiamos primero la cadena a YYYY-MM-DD
        $cleanDate = substr($dateCurrent, 0, 10);
        // 2. Creamos la instancia de Carbon a partir de la fecha limpia
        $now = Carbon::parse($cleanDate, 'America/Caracas')->startOfDay();
    } else {
        $now = Carbon::now('America/Caracas');
    }

    // 3. Generamos la representación en string a partir del objeto Carbon ya validado
    $today = $now->format('Y-m-d');

    $userId = Auth::user()->id;

    // Definimos el rango para todo el día
    $startOfDay = $today . ' 00:00:00';
    $endOfDay = $today . ' 23:59:59';

    // Traer todos los tickets del usuario
    $tickets = \App\Models\TripleTicket::with([
        'bets.raffle.lottery'
    ])
        ->where('user_id', $userId)
        ->whereBetween('created_at', [$startOfDay, $endOfDay])
        ->orderByDesc('created_at')
        ->get();

    $ticketsOut = [];

    foreach ($tickets as $ticket) {
        $amountSum = $ticket->total_amount ?? 0;
        $prizeSum = 0;
        $details = [];
        $draws = [];
        $rafflesAux = [];

        // Contadores de status por ticket
        $countWon = 0;
        $countLost = 0;
        $countPending = 0;
        $countCancelled = 0;

        // --- Para determinar si todas las jugadas son de la misma loteria
        $lotteryIds = [];
        $lotteryIdForLogo = null;
        // ---

        foreach ($ticket->bets as $bet) {
            $raffle = $bet->raffle;
            $lottery = $raffle ? $raffle->lottery : null;

            $lotteryId = $raffle ? $raffle->triple_lottery_id : null;
            $lotteryName = $lottery ? $lottery->name : null;
            $drawLabel = $raffle ? $raffle->draw : null;
            $drawTime = $raffle ? $raffle->draw_time : null;

            // Guardar lotteryId para evaluar si todas las jugadas son de la misma lotería
            if (!is_null($lotteryId)) {
                $lotteryIds[] = $lotteryId;
                $lotteryIdForLogo = $lotteryId; // siempre supuesto de ultimo; si hay mas, igual lo checaremos abajo
            }

            $drawDateTime = null;
            try {
                $drawDateTime = $drawTime ? Carbon::parse($today . ' ' . $drawTime, 'America/Caracas') : null;
            } catch (\Exception $e) {}

            $awardAmount = floatval($bet->award);

            // Definir clasificación por status directamente desde $bet->status
            $betStatus = $bet->status;
            $isWinner = false;

            if ($betStatus === 'won') {
                $isWinner = true;
                $countWon++;
                $prizeSum += $awardAmount;
            } elseif ($betStatus === 'lost') {
                $countLost++;
            } elseif ($betStatus === 'pending' || $betStatus === 'active') {
                $countPending++;
            } elseif ($betStatus === 'cancelled') {
                $countCancelled++;
            }

            $details[] = [
                'type' => $bet->bet_type ?? 'triple',
                'id' => $bet->id,
                'raffle_id' => $raffle ? $raffle->id : null,
                'draw' => $drawLabel,
                'number' => $bet->number,
                'amount' => $bet->amount,
                'award' => $awardAmount,
                'is_winner' => $isWinner,
                'paid' => !empty($bet->paid_at),
                'lottery_id' => $lotteryId,
                'lottery_name' => $lotteryName,
                'draw_time' => $drawTime,
                'draw_datetime' => $drawDateTime ? $drawDateTime->toDateTimeString() : null,
                'created_at' => $bet->created_at,
                'status' => $betStatus,
            ];

            // Para info agregada de draws por ticket ('draws' array)
            $drawKey = $drawLabel . '|' . $drawTime;
            if (!isset($rafflesAux[$drawKey])) {
                $rafflesAux[$drawKey] = true;
                $draws[] = [
                    'draw' => $drawLabel,
                    'hour_bet' => $drawTime,
                    'lottery_id' => $lotteryId,
                    'lottery_name' => $lotteryName,
                ];
            }
        }

        // --- LOGO LOGIC START ---
        // Si hay jugadas y todas las jugadas son de la misma loteria
        $logo = 'logo_triple';
        $lottoUserLogo = [];
        if (!empty($lotteryIds) && count(array_unique($lotteryIds)) === 1 && $lotteryIdForLogo !== null) {
            // Buscar el logo en triple_lotteries_user
            $lottoUserLogo = \DB::table('triple_lotteries_user')
                ->where('user_id', $userId)
                ->where('triple_lottery_id', $lotteryIdForLogo)
                ->value('logo');

            if (!empty($lottoUserLogo)) {
                $logo = $lottoUserLogo;
            }
        }

        // --- LOGO LOGIC END ---

        $betsCount = count($ticket->bets);
        if ($countCancelled === $betsCount) {
            $status = 4; // 'cancelled'
        } elseif ($countCancelled > 0) {
            $status = 4; // 'cancelled'
        } elseif ($countWon > 0 && $countPending > 0) {
            $status = 3; // 'won and pending'
        } elseif ($countWon > 0 && $countPending == 0) {
            $status = 1; // 'won'
        } elseif ($countWon == 0 && $countPending > 0) {
            $status = 0; // 'pending'
        } elseif ($countLost > 0 && $countPending == 0 && $countWon == 0) {
            $status = 2; // 'lost'
        } else {
            $status = 0; // fallback to pending if no other
        }

        switch ($status) {
            case 0:
                $status_label = 'pending';
                break;
            case 1:
                $status_label = 'won';
                break;
            case 2:
                $status_label = 'lost';
                break;
            case 3:
                $status_label = 'won and pending';
                break;
            case 4:
                $status_label = 'cancelled';
                break;
            default:
                $status_label = 'unknown';
        }

        $ticketCancel = $ticket->status == 'cancelled' ? true : false;
        $ticketsOut[] = [
            'ticket_id' => $ticket->id,
            'ticket_code' => $ticket->ticket_code,
            'amount' => $amountSum,
            'prize' => $prizeSum,
            'lottery' => $details[0]['lottery_name'] ?? null,
            'draws' => $draws,
            'serial' => $ticket->ticket_code,
            'date_bet'=> $ticket->created_at,
            'details' => $details,
            'status' => $status,
            'canceled' => $ticketCancel,
            'status_label' => $status_label,
            'has_win' => ($countWon > 0), // Para saber si hay jugada ganadora (true/false)
            'logo' => $logo, // Nuevo campo segun lo requerido
        ];
    }

    // Reordenar por la fecha de creación más reciente
    usort($ticketsOut, function ($a, $b) {
        $maxA = null;
        $maxB = null;
        foreach ($a['details'] as $detail) {
            if (is_null($maxA) || $detail['created_at'] > $maxA) {
                $maxA = $detail['created_at'];
            }
        }
        foreach ($b['details'] as $detail) {
            if (is_null($maxB) || $detail['created_at'] > $maxB) {
                $maxB = $detail['created_at'];
            }
        }
        return strcmp($maxB, $maxA);
    });

    return $ticketsOut;
}

    /**
     * Estrategias Especiales
     *
     * Algoritmo de probabilidad para los próximos sorteos por lotería de los animalitos con más probabilidad de salir.
     * Se basa en los animalitos ganadores recientes en la tabla winning_numbers.
     * Devuelve: array con 'number', 'name', 'lotto_id', y '% de probabilidad' para cada lotería.
     */
    public function getSpecialStrategies()
    {
        $fromDate = now()->subDays(30);

        // Obtiene los registros agrupados por lotería y número-nombre
        $rows = WinningNumber::where('created_at', '>=', $fromDate)
            ->select('lotto_id', 'number', 'name', \DB::raw('count(*) as times'))
            ->groupBy('lotto_id', 'number', 'name')
            ->get();

        // Arma arreglo indexado por id de lotería
        $dataByLottery = [];
        foreach ($rows as $row) {
            $dataByLottery[$row->lotto_id][] = [
                'number' => $row->number,
                'name' => $row->name,
                'count' => $row->times
            ];
        }

        // Calcula la probabilidad para los N más frecuentes por lotería
        $result = [];
        foreach ($dataByLottery as $lottoId => $animals) {
            // Total de veces jugadas para sacer el porcentaje
            $total = array_sum(array_column($animals, 'count'));
            if ($total === 0) continue;

            // Ordenar por frecuencia descendente
            usort($animals, function ($a, $b) {
                return $b['count'] <=> $a['count'];
            });

            // Limitar a los 3 animalitos más frecuentes
            $topAnimals = array_slice($animals, 0, 8);

            foreach ($topAnimals as $a) {
                $result[] = [
                    'number' => $a['number'],
                    'name' => strtoupper($a['name']),
                    'lotto_id' => (int)$lottoId,
                    'probability' => round(($a['count'] / $total) * 100, 1)

                ];
            }

        }

        return $result;
    }

    public function toggleInfo(Request $request): JsonResponse {
        $user = Auth::user();
        $user->status = '';
        $user->save();
        if($user) {
            return response()->json(['success' => true]);
        }
        return response()->json(['success' => false]);
    }
}
