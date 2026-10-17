<?php

namespace App\Http\Controllers\Roullete;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use App\Models\Lottery;
use App\Models\Draw;
use App\Models\Bets;
use App\Models\BetsCombination;
use App\Models\WinningNumber;
use App\Traits\UtilsTrait;
use Picqer\Barcode\BarcodeGeneratorPNG;

class MybetsController extends Controller
{
    use UtilsTrait;

    public function verifyCancelDraws($lottoId) {
        // Obtener la fecha actual en America/Caracas
        $dateCaracas = (new \DateTime('now', new \DateTimeZone('America/Caracas')))->format('Y-m-d');

        // Buscar el PRIMER sorteo del día para esa lotería
        $firstDraw = WinningNumber::where('lotto_id', $lottoId)
            ->where('date_draw', $dateCaracas)
            ->orderBy('hour_draw', 'asc')
            ->first();

        if ($firstDraw) {
            // Hubo al menos un sorteo hoy
            return 1;
        } else {
            // No hubo ningún sorteo hoy
            return 0;
        }
    }

    public function getMyBets(Request $request): JsonResponse
    {
        $userId = Auth::id();
        if (isset($request->type) && $request->type != 'bc') {
            // Obtener Bets del usuario (sin la columna 'bets.combination' ni 'bets.position' que no existen)
            $bets = Bets::query()
                ->leftJoin('lotteries', 'bets.lotto_id', '=', 'lotteries.id')
                ->where('bets.user_id', $userId)
                ->orderBy('bets.date_bet', 'desc')
                ->orderBy('bets.hour_bet', 'desc')
                ->select([
                    'bets.serial',
                    'bets.lotto_id',
                    'lotteries.name as lottery_name',
                    // 'bets.combination',
                    'bets.amount',
                    'bets.date_bet',
                    'bets.created_at',
                    'bets.hour_bet',
                    'bets.user_id',
                    // 'bets.position',
                    'bets.paid',
                    'bets.award',
                    'bets.prize',
                    'bets.draw',
                ])
                ->limit(1000)
                ->get();

            // Agrupar las apuestas por serial para evitar duplicidad/redundancia y sumar el award
            $betsGrouped = [];
            foreach ($bets as $bet) {
                $serial = $bet->serial;
                if (!isset($betsGrouped[$serial])) {
                    $active = $this->verifyCancelDraws($bet->lotto_id);
                    $betsGrouped[$serial] = [
                        'type'        => 'Bet',
                        'serial'      => $bet->serial,
                        'lotto_id'    => $bet->lotto_id,
                        'lottery'     => [$bet->lottery_name ?? 'Little animals'],
                        'lottery_name'=> $bet->lottery_name,
                        'combination' => null,
                        'amount'      => 0,
                        'active'      => $active,
                        'date_bet'    => $bet->date_bet,
                        'created_at'  => $bet->created_at,
                        'hour_bet'    => $bet->hour_bet,
                        'user_id'     => $bet->user_id,
                        'position'    => null,
                        'paid'        => $bet->paid,
                        'award'       => floatval($bet->award), // inicializar award como float
                        'prize'       => $bet->prize,
                        'draw'        => [],
                    ];
                } else {
                    // Si algún registro con el mismo serial tiene paid o prize igual a 1, se asigna 1 al grupo
                    if ($bet->paid == 1) {
                        $betsGrouped[$serial]['paid'] = 1;
                    }
                    if ($bet->prize == 1) {
                        $betsGrouped[$serial]['prize'] = 1;
                    }
                    // Sumar award si pertenece al mismo serial
                    $betsGrouped[$serial]['award'] += floatval($bet->award);
                }

                // Añadir la lotería si no está
                if (
                    ($bet->lottery_name && !in_array($bet->lottery_name, $betsGrouped[$serial]['lottery']))
                ) {
                    $betsGrouped[$serial]['lottery'][] = $bet->lottery_name;
                }

                // Añadir draw si no está
                if ($bet->draw !== null && $bet->draw !== '' && !in_array($bet->draw, $betsGrouped[$serial]['draw'])) {
                    $betsGrouped[$serial]['draw'][] = $bet->draw;
                }

                // Acumular amount
                $betsGrouped[$serial]['amount'] += floatval($bet->amount);

                // Ajustar lottery_name solo si el serial está asociado realmente a varias loterías
                if (count(array_unique($betsGrouped[$serial]['lottery'])) > 1) {
                    $betsGrouped[$serial]['lottery_name'] = "Multiple plays | Little animals";
                } else {
                    // Si solo hay una lotería asociada, poner el nombre de esa lotería
                    $betsGrouped[$serial]['lottery_name'] = $betsGrouped[$serial]['lottery'][0] ?? $bet->lottery_name;
                }
            }
            // Normalizar el formato de amount y lotería (puede ser array si hay varios)
            $betsGrouped = array_map(function($bet) {
                $bet['amount'] = number_format($bet['amount'], 2, '.', '');
                return $bet;
            }, array_values($betsGrouped));
        } else {
            $betsGrouped = [];
        }
        if (isset($request->type) && $request->type != 'bs') {
            // Obtener BetsCombination del usuario (no suele haber agrupación por serial)
            $combinations = BetsCombination::query()
            ->where('user_id', $userId)
            ->orderBy('date_bet', 'desc')
            ->orderBy('hour_bet', 'desc')
            ->limit(1000)
            ->get()
            ->map(function ($comb) {
                $betsComb = Lottery::where('id', $comb->lotto_id)->first();
                $active = $this->verifyCancelDraws($comb->lotto_id);
                return [
                    'type'         => 'Combination',
                    'serial'       => $comb->serial,
                    'lotto_id'     => $comb->lotto_id,
                    'lottery_name' => $betsComb->name,
                    'lottery'      => is_array($comb->lottery) ? $comb->lottery : [$comb->lottery],
                    'combination'  => $comb->combination,
                    'amount'       => number_format($comb->amount, 2, '.', ''),
                    'date_bet'     => $comb->date_bet,
                    'active'       => $active,
                    'created_at'   => $comb->created_at,
                    'hour_bet'     => $comb->hour_bet,
                    'user_id'      => $comb->user_id,
                    'position'     => $comb->position,
                    'paid'         => $comb->paid,
                    'award'        => $comb->award,
                    'prize'        => $comb->prize,
                    'draw'         => [],
                ];
            })->toArray();

        } else {
            $combinations = [];
        }
            // Unir ambos arrays y ordenar por fecha/hora
        $allBets = array_merge($betsGrouped, $combinations);

        usort($allBets, function ($a, $b) {
            $dateTimeA = $a['date_bet'] . ' ' . $a['hour_bet'];
            $dateTimeB = $b['date_bet'] . ' ' . $b['hour_bet'];
            return strcmp($dateTimeB, $dateTimeA); // más recientes primero
        });

        $allBets = array_slice($allBets, 0, 1000); // Limitar a los más recientes (si fuese necesario)

        $resp = !empty($allBets);

        return response()->json([
            'success' => $resp,
            'data' => $allBets
        ]);
    }

    public function verifyWinnerCombination($num, $draw, $lotto_id, $date_draw) {
        $draws = Draw::where('lotto_id', $lotto_id)->where('description', $draw)->first();
        $winner = WinningNumber::where('lotto_id', $lotto_id)->where('draw_id', $draws->number_draws)->where('number', $this->fixOnlyNumber($num))->where('date_draw', $date_draw)->first();
        return $winner ? true : false;
    }

    public function viewTicket(Request $request): JsonResponse
    {
        $serial = $request->input('serial');
        return $this->viewTicket2($serial);
    }
    // public function viewTicket2($serial): JsonResponse
    // {
    //     $user = $this->languageUserSesion();

    //     // Lógica especial para tickets CB-
    //     if (strpos($serial, 'CB-') === 0) {
    //         // Buscar el ticket en BetsCombination
    //         $ticketComb = \App\Models\BetsCombination::where('serial', $serial)->first();
    //         if ($ticketComb) {

    //             $empresa = $this->infoUser()->company ?? 'LOTTUS ANIMALITOS';
    //             $date_draw = $ticketComb->date_bet;
    //             $fecha = \Carbon\Carbon::parse($ticketComb->date_bet)->format('d/m/Y');
    //             $hora = \Carbon\Carbon::parse($ticketComb->hour_bet)->format('H:i:s');

    //             // Puede ser json string o array
    //             $combinations = $ticketComb->combination;
    //             if (is_string($combinations)) {
    //                 $combinations = json_decode($combinations, true);
    //             }
    //             $combinations = is_array($combinations) ? $combinations : [];

    //             // Preparar datos de combinaciones (opcional, para data cruda)
    //             $result = [];
    //             foreach ($combinations as $item) {
    //                 $result[] = [
    //                     'draw'   => $item['draw'] ?? '',
    //                     'name'   => $item['name'] ?? '',
    //                     'number' => $this->fixNumber($item['number']) ?? '',
    //                 ];
    //             }
    //             $lottery = \App\Models\Lottery::where('id', $ticketComb->lotto_id)->first();
    //             // Texto tipo ticket con info extendida
    //             $lines = [];
    //             // $lines[] = "COPIA";
    //             $lines[] = "AGENCIA: {$empresa}";
    //             $lines[] = "Fecha: {$fecha} Hora: {$hora}";
    //             $lines[] = "SNº: " . $ticketComb->serial;
    //             $lines[] = "--------------------------------";
    //             $lines[] = "*".$lottery->name."*"; // Puede ser string, array o json: intentamos mostrarlo como string
    //             $lines[] = "".$ticketComb->lottery.""; // Puede ser string, array o json: intentamos mostrarlo como string
    //             $lines[] = "MONTO: " . $this->formatAmount((float)$ticketComb->amount, $user['language']);
    //             $lines[] = "--------------------------------";

    //             // Listado de combinaciones
    //             $lines[] = "COMBINACIONES:";
    //             $numeroAciertos = 0;
    //             if (count($result) > 0) {
    //                 // Agrupar jugadas por sorteo ("draw")
    //                 $jugadasPorSorteo = [];
    //                 foreach ($result as $item) {
    //                     $drawKey = isset($item['draw']) && !empty($item['draw'])
    //                         ? $item['draw']
    //                         : 'SIN SORTEO';
    //                     if (!isset($jugadasPorSorteo[$drawKey])) {
    //                         $jugadasPorSorteo[$drawKey] = [];
    //                     }
    //                     $jugadasPorSorteo[$drawKey][] = $item;
    //                 }

    //                 $contGeneral = 1;
    //                 // Calcular la cantidad de jugadas por sorteo
    //                 $countsPorSorteo = [];
    //                 foreach ($jugadasPorSorteo as $drawKey => $jugadas) {
    //                     $countsPorSorteo[] = count($jugadas);
    //                 }

    //                 // Calcular el número total de combinaciones multiplicando la cantidad de jugadas por sorteo
    //                 $numeroCombinaciones = array_product($countsPorSorteo);

    //                 foreach ($jugadasPorSorteo as $drawKey => $jugadas) {
    //                     // Título del sorteo/grupo, omitir si no tiene nombre
    //                     if ($drawKey !== 'SIN SORTEO') {
    //                         $lines[] = "SORTEO: $drawKey";
    //                     } else {
    //                         $lines[] = "SORTEO: Sin sorteo";
    //                     }

    //                     foreach ($jugadas as $item) {

    //                         $num = $this->fixNumber((string)$item['number']);
    //                         $winner = $this->verifyWinnerCombination($item['number'], $drawKey, $ticketComb->lotto_id, $date_draw);
    //                         // Formato alineado: número correlativo (2 dígitos), nombre (alineado a la izquierda, 16 caracteres), número (alineado a la derecha, 4 caracteres)
    //                         $line = sprintf("%2d. %-16s %4s", $contGeneral, $item['name'], $num);
    //                         if ($winner) {
    //                             $line = "[*{$line}*]";
    //                             $numeroAciertos++;
    //                         }
    //                         $lines[] = $line;

    //                         $contGeneral++;
    //                     }
    //                     $lines[] = str_repeat('-', 30); // línea separadora entre sorteos

    //                 }

    //                 // Mostrar el número de combinaciones después del detalle por sorteo
    //                 $lines[] = "NÚMERO DE COMBINACIONES: " . $numeroCombinaciones;
    //                 $lines[] = "FACTOR MULTIPLICADOR: " . $this->formatAmount($this->config(['AMOUNT_BETS_COMBINATION'])['value_numeric'], $user['language']);


    //             } else {
    //                 $lines[] = "No hay jugadas en la combinación.";
    //             }

    //             $lines[] = "--------------------------------";
    //             $lines[] = "Total Venta : " . $this->formatAmount((float)$ticketComb->amount, $user['language']);
    //             $lines[] = "NÚMERO DE ACIERTOS: " . $numeroAciertos;
    //             if ((int)$ticketComb->prize === 1) {
    //                 $lines[] = "MONTO PREMIADO: " . $this->formatAmount((float)$ticketComb->award, $user['language']);
    //             }
    //             $lines[] = "________________________________";
    //             $lines[] = "VERIFIQUE SU TICKET";
    //             $lines[] = "Caduca a los 3 días";
    //             $lines[] = "";

    //             $ticketTxt = implode("\n", $lines);

    //             // Información cruda del ticket CB-
    //             $rawData = [
    //                 'serial' => $ticketComb->serial,
    //                 'lottery' => $ticketComb->lottery,
    //                 'amount' => number_format($ticketComb->amount, 2, '.', ''),
    //                 'date_bet' => $ticketComb->date_bet,
    //                 'hour_bet' => $ticketComb->hour_bet,
    //                 'combination' => $result,
    //                 'user_id' => $ticketComb->user_id,
    //                 'paid' => $ticketComb->paid,
    //                 'award' => $ticketComb->award,
    //                 'prize' => $ticketComb->prize,
    //                 'hits' => $numeroAciertos,
    //             ];

    //             return response()->json([
    //                 'success' => true,
    //                 'ticket' => $ticketTxt,
    //                 'data' => $rawData,
    //                 'ticketSource' => 'BetsCombination'
    //             ]);
    //         } else {
    //             return response()->json([
    //                 'success' => false,
    //                 'ticket' => '',
    //                 'data'    => [],
    //                 'ticketSource' => 'BetsCombination',
    //                 'message' => 'Ticket not found'
    //             ]);
    //         }
    //     }

    //     // Lógica estándar para los demás casos
    //     $empresa = $this->infoUser()->company ?? 'LOTTUS ANIMALITOS';
    //     $ticketTxt = '';
    //     $datos = [];
    //     $ticketSource = null; // 'Bets' o 'BetsCombination'

    //     // Buscar primero en Bets
    //     $ticket = \App\Models\Bets::where('bets.serial', $serial)
    //         ->orderBy('bets.date_bet', 'ASC')
    //         ->leftJoin('lotteries', 'bets.lotto_id', '=', 'lotteries.id')
    //         ->select('bets.*', 'lotteries.name as lottery')
    //         ->get();

    //     if ($ticket->count() > 0) {
    //         $ticketSource = 'Bets';
    //     } else {
    //         // Buscar en BetsCombination
    //         $ticketComb = \App\Models\BetsCombination::where('serial', $serial)->get();

    //         if ($ticketComb->count() > 0) {
    //             $ticketSource = 'BetsCombination';

    //             // Necesitamos adaptar el formato para ser compatible con la lógica actual
    //             // Como lottery puede ser json, decodificarlo si es necesario
    //             $datosCombinacion = [];
    //             foreach ($ticketComb as $comb) {
    //                 // Solución robusta para campo lottery y combination, siempre convertir a array de string
    //                 $lotteryValue = $comb->lottery;
    //                 if (is_array($lotteryValue)) {
    //                     $lotteryArr = $lotteryValue;
    //                 } else if (is_string($lotteryValue)) {
    //                     $decoded = json_decode($lotteryValue, true);
    //                     if ($decoded && is_array($decoded)) {
    //                         $lotteryArr = $decoded;
    //                     } else {
    //                         $lotteryArr = [$lotteryValue];
    //                     }
    //                 } else if (is_null($lotteryValue)) {
    //                     $lotteryArr = [];
    //                 } else {
    //                     $lotteryArr = [(string)$lotteryValue];
    //                 }

    //                 $combinationValue = $comb->combination;
    //                 if (is_array($combinationValue)) {
    //                     $combinationArr = $combinationValue;
    //                 } else if (is_string($combinationValue)) {
    //                     $decoded = json_decode($combinationValue, true);
    //                     if ($decoded && is_array($decoded)) {
    //                         $combinationArr = $decoded;
    //                     } else {
    //                         $combinationArr = [$combinationValue];
    //                     }
    //                 } else if (is_null($combinationValue)) {
    //                     $combinationArr = [];
    //                 } else {
    //                     $combinationArr = [(string)$combinationValue];
    //                 }

    //                 $combData = [
    //                     'serial'     => $comb->serial,
    //                     'lottery'    => $lotteryArr,
    //                     'combination'=> $combinationArr,
    //                     'amount'     => $comb->amount,
    //                     'date_bet'   => $comb->date_bet,
    //                     'hour_bet'   => $comb->hour_bet,
    //                     'user_id'    => $comb->user_id,
    //                     'position'   => $comb->position,
    //                     'paid'       => $comb->paid,
    //                     'award'      => $comb->award,
    //                     'prize'      => $comb->prize,
    //                 ];
    //                 $datosCombinacion[] = $combData;
    //             }
    //             // Convertimos la colección a un objeto Laravel para mantener el acceso como antes
    //             $ticket = collect($datosCombinacion);
    //         }
    //     }

    //     if ($ticket->count() > 0) {
    //         $fecha = '';
    //         $hora = '';
    //         $tn = 0;
    //         $sn = $serial;
    //         $nj = $ticket->count();
    //         $totalVenta = 0;

    //         $first = $ticket->first();
    //         $fecha = \Carbon\Carbon::parse($first['date_bet'] ?? $first->date_bet)->format('d/m/Y');
    //         $hora = \Carbon\Carbon::parse($first['hour_bet'] ?? $first->hour_bet)->format('H:i:s');
    //         $tn = $first['nticket'] ?? ($first['serial'] ?? 0);

    //         // Agrupar jugadas (o combinaciones) por lotería y por "draw" si existe, si no, dejar por defecto
    //         $jugadasPorLoteriaYHora = [];
    //         foreach ($ticket as $bet) {
    //             // Nombre de lotería
    //             // Si es una combinación puede venir como array
    //             $lottery = '';
    //             if ($ticketSource === 'Bets') {
    //                 $lottery = isset($bet->lottery) ? $bet->lottery : (isset($bet->lotto) ? $bet->lotto : '');
    //                 $lotto_id = isset($bet->lotto_id) ? $bet->lotto_id : (isset($bet->lotto) ? $bet->lotto : '');
    //             } else {
    //                 // BetsCombination, es array
    //                 $lotteryField = $bet['lottery'] ?? [];
    //                 $lotteryFieldId = $bet['lotto_id'] ?? [];
    //                 // Si es array, concatenar elementos con ', '
    //                 if (is_array($lotteryField)) {
    //                     $lottery = implode(', ', array_map('strval', $lotteryField));
    //                     $lotto_id = implode(', ', array_map('strval', $lotteryFieldId));
    //                 } else if ($lotteryField !== null) {
    //                     $lottery = (string)$lotteryField;
    //                     $lotto_id = (int)$lotteryFieldI;
    //                 } else {
    //                     $lottery = '';
    //                     $lotto_id = null;
    //                 }
    //             }

    //             // Detectar draw en Bets, o dejar vacío si es combinación
    //             $drawName = '';
    //             $horaSorteo = '--:--';

    //             if ($ticketSource === 'Bets') {
    //                 if (isset($bet->draw)) {
    //                     $drawName = $bet->draw;
    //                 } elseif (isset($bet->draw) && !empty($bet->draw)) {
    //                     $drawName = \Carbon\Carbon::parse($bet->draw)->format('g A');
    //                 } else {
    //                     $drawName = '--';
    //                 }

    //                 $horaSorteo = (isset($bet->draw) && !empty($bet->draw)) ? \Carbon\Carbon::parse($bet->draw)->format('H:i') : '--:--';

    //                 // Animal (apuestas normales)
    //                 $animal = isset($bet->animal) ? $bet->animal : (isset($bet->animalPlay) ? $bet->animalPlay : '');
    //                 if (empty($animal) && isset($bet->number)) {
    //                     $animal = $bet->number;
    //                     $name = $bet->name;
    //                 }
    //                 // $monto = number_format($bet->amount, 2, ',', '.');
    //                 $monto = $bet->amount;
    //                 $award = $bet->award;
    //                 $totalVenta += (float)$bet->amount;
    //                 $jugada = [
    //                     'animal' => $animal,
    //                     'monto' => $monto,
    //                     'award' => $award,
    //                     'name' => $name,
    //                     'prize' => isset($bet->prize) ? $bet->prize : 0,
    //                 ];
    //                 $loteriaHoraKey = trim($lottery . '||' . $drawName);
    //                 if (!isset($jugadasPorLoteriaYHora[$loteriaHoraKey])) {
    //                     $jugadasPorLoteriaYHora[$loteriaHoraKey] = [
    //                         'lottery' => $lottery,
    //                         'lotto_id' => $lotto_id,
    //                         'drawName' => $drawName,
    //                         'hora' => $horaSorteo,
    //                         'jugadas' => [],
    //                         'subtotal' => 0,
    //                     ];
    //                 }
    //                 $jugadasPorLoteriaYHora[$loteriaHoraKey]['jugadas'][] = $jugada;
    //                 $jugadasPorLoteriaYHora[$loteriaHoraKey]['subtotal'] += (float)$bet->amount;

    //             } else {
    //                 // BetsCombination
    //                 $combinationField = $bet['combination'] ?? [];
    //                 if (is_array($combinationField)) {
    //                     $combinations = $combinationField;
    //                 } else if (is_string($combinationField)) {
    //                     $decoded = json_decode($combinationField, true);
    //                     if ($decoded && is_array($decoded)) {
    //                         $combinations = $decoded;
    //                     } else {
    //                         $combinations = [$combinationField];
    //                     }
    //                 } else if (is_null($combinationField)) {
    //                     $combinations = [];
    //                 } else {
    //                     $combinations = [(string)$combinationField];
    //                 }

    //                 $drawName = "--";
    //                 $horaSorteo = $bet['hour_bet'] ?? '--:--';
    //                 $amount = $bet['amount'];
    //                 $totalVenta += (float)$amount;

    //                 // Cada combinación como jugada, marcar premio si prize == 1
    //                 foreach ($combinations as $idx => $comb) {
    //                     $animal = is_array($comb) ? json_encode($comb) : $comb; // Evita error Array to string
    //                     $monto = number_format($amount, 2, ',', '.');
    //                     $jugada = [
    //                         'animal' => $animal,
    //                         'monto' => $monto,
    //                         'prize' => isset($bet['prize']) ? $bet['prize'] : 0,
    //                     ];
    //                     // Usar una sola agrupación por cada combinación (loteria||'--')
    //                     $loteriaHoraKey = trim($lottery . '||' . $drawName);
    //                     if (!isset($jugadasPorLoteriaYHora[$loteriaHoraKey])) {
    //                         $jugadasPorLoteriaYHora[$loteriaHoraKey] = [
    //                             'lottery' => $lottery,
    //                             'lotto_id' => $lotto_id,
    //                             'drawName' => $drawName,
    //                             'hora' => $horaSorteo,
    //                             'jugadas' => [],
    //                             'subtotal' => 0,
    //                         ];
    //                     }
    //                     $jugadasPorLoteriaYHora[$loteriaHoraKey]['jugadas'][] = $jugada;
    //                     $jugadasPorLoteriaYHora[$loteriaHoraKey]['subtotal'] += (float)$amount;
    //                 }
    //             }
    //         }

    //         // Ordenar igual que antes
    //         $grupos = array_values($jugadasPorLoteriaYHora);
    //         usort($grupos, function ($a, $b) {
    //             if ($a['lottery'] === $b['lottery']) {
    //                 return strcmp($a['hora'], $b['hora']);
    //             }
    //             return strcmp($a['lottery'], $b['lottery']);
    //         });

    //         // Buscar el valor de 'awards' en $infoLottery para el id correspondiente a $lotto_id si existe
    //         $infoLottery = $this->awardLotteries();

    //         // Texto del ticket
    //         $lines = [];
    //         // $lines[] = "COPIA";
    //         $lines[] = "AGENCIA: {$empresa}";
    //         $lines[] = "Fecha: {$fecha} Hora: {$hora}";
    //         $lines[] = "SNº: {$sn} TNº: {$tn} NJº: {$nj}";
    //         $lines[] = "------------------------";
    //         $awards = 0;

    //         foreach ($grupos as $grupo) {
    //             $awardValue = null;

    //             $lottoId = isset($grupo['lotto_id']) ? $grupo['lotto_id'] : null;
    //             foreach ($infoLottery as $lotteryInfo) {
    //                 if ($lottoId !== null && isset($lotteryInfo['id']) && $lotteryInfo['id'] == $lottoId) {
    //                     $awardValue = isset($lotteryInfo['awards']) ? $lotteryInfo['awards'] : null;
    //                     break;
    //                 }
    //             }
    //             $nombreLoteria = $grupo['lottery'];
    //             $nombreDraw = $grupo['drawName'];
    //             $tituloGrupo = "*{$nombreLoteria} - {$nombreDraw}*";
    //             $lines[] = $tituloGrupo;

    //             $jugadas = $grupo['jugadas'];
    //             // Una sola columna, con número, nombre y monto tabulados
    //             foreach ($jugadas as $jugada) {
    //                 // Suponiendo que 'animal' = número, 'name' = nombre, 'monto' = monto.
    //                 $numero = isset($jugada['animal']) ? $jugada['animal'] : '';
    //                 $nombre = isset($jugada['name']) ? mb_substr($jugada['name'], 0, 11, 'UTF-8') : '';
    //                 $monto = isset($jugada['monto']) ? $jugada['monto'] : '';

    //                 // Marcar ganador si corresponde
    //                 $linea = sprintf(
    //                     "%-2s\t%-10s\t%2s",
    //                     $numero . ' ',
    //                     $nombre . ' ',
    //                     $this->formatAmount((float)$monto, $user['language'])
    //                 );
    //                 if (isset($jugada['prize']) && $jugada['prize'] == 1) {
    //                     $linea = "[*{$linea}*]";
    //                     $awards += $jugada['award'];
    //                 }

    //                 $lines[] = $linea;
    //             }


    //             $lines[] = "Subtotal: " . $this->formatAmount((float)$grupo['subtotal'], $user['language']);
    //             $lines[] = "GANAS X " . (int)$awardValue . " LO APOSTADO";
    //             $lines[] = "----------- | -----------";
    //             $lines[] = "";
    //         }

    //         $lines[] = "Total Venta: " . $this->formatAmount((float)$totalVenta, $user['language']);
    //         $lines[] = "Ganancia: " . $this->formatAmount((float)$awards, $user['language']);
    //         $lines[] = "________________________";
    //         $lines[] = "VERIFIQUE SU TICKET";
    //         $lines[] = "Caduca a los 3 días";
    //         $lines[] = "";
    //         $ticketTxt = implode("\n", $lines);

    //         // Para devolver los datos crudos también en la respuesta
    //         $datos = ($ticketSource === 'Bets') ? $ticket->toArray() : $ticket->toArray();

    //         return response()->json([
    //             'success' => true,
    //             'ticket' => $ticketTxt,
    //             'data' => $datos,
    //             'ticketSource' => $ticketSource
    //         ]);
    //     }

    //     return response()->json([
    //         'success' => false,
    //         'ticket' => $ticketTxt,
    //         'message' => 'Ticket not found'
    //     ]);
    // }


public function viewTicket2($serial) // (Ajusta el nombre de tu función según la tengas)
{
    $user = $this->languageUserSesion();
    $generator = new BarcodeGeneratorPNG();

    // Lógica especial para tickets CB-
    if (strpos($serial, 'CB-') === 0) {
        // Buscar el ticket en BetsCombination
        $ticketComb = \App\Models\BetsCombination::where('serial', $serial)->first();
        if ($ticketComb) {

            $empresa = $this->infoUser()->company ?? 'LOTTUS ANIMALITOS';
            $date_draw = $ticketComb->date_bet;
            $fecha = \Carbon\Carbon::parse($ticketComb->date_bet)->format('d/m/Y');
            $hora = \Carbon\Carbon::parse($ticketComb->hour_bet)->format('H:i:s');

            // Puede ser json string o array
            $combinations = $ticketComb->combination;
            if (is_string($combinations)) {
                $combinations = json_decode($combinations, true);
            }
            $combinations = is_array($combinations) ? $combinations : [];

            // Preparar datos de combinaciones (opcional, para data cruda)
            $result = [];
            foreach ($combinations as $item) {
                $result[] = [
                    'draw'   => $item['draw'] ?? '',
                    'name'   => $item['name'] ?? '',
                    'number' => $this->fixNumber($item['number']) ?? '',
                ];
            }
            $lottery = \App\Models\Lottery::where('id', $ticketComb->lotto_id)->first();

            // Texto tipo ticket con info extendida
            $lines = [];
            $lines[] = "AGENCIA: {$empresa}";
            $lines[] = "Fecha: {$fecha} Hora: {$hora}";
            $lines[] = "SNº: " . $ticketComb->serial;
            $lines[] = "--------------------------------";
            $lines[] = "".($lottery->name ?? '')."";
            $lines[] = "".$ticketComb->lottery."";
            $lines[] = "MONTO: " . $this->formatAmount((float)$ticketComb->amount, $user['language']);
            $lines[] = "--------------------------------";

            // Listado de combinaciones
            $lines[] = "COMBINACIONES:";
            $numeroAciertos = 0;
            if (count($result) > 0) {
                $jugadasPorSorteo = [];
                foreach ($result as $item) {
                    $drawKey = isset($item['draw']) && !empty($item['draw']) ? $item['draw'] : 'SIN SORTEO';
                    if (!isset($jugadasPorSorteo[$drawKey])) {
                        $jugadasPorSorteo[$drawKey] = [];
                    }
                    $jugadasPorSorteo[$drawKey][] = $item;
                }

                $countsPorSorteo = [];
                foreach ($jugadasPorSorteo as $drawKey => $jugadas) {
                    $countsPorSorteo[] = count($jugadas);
                }

                $numeroCombinaciones = array_product($countsPorSorteo);
                $contGeneral = 1;

                foreach ($jugadasPorSorteo as $drawKey => $jugadas) {
                    if ($drawKey !== 'SIN SORTEO') {
                        $lines[] = "SORTEO: $drawKey";
                    } else {
                        $lines[] = "SORTEO: Sin sorteo";
                    }

                    foreach ($jugadas as $item) {
                        $num = $this->fixNumber((string)$item['number']);
                        $winner = $this->verifyWinnerCombination($item['number'], $drawKey, $ticketComb->lotto_id, $date_draw);
                        $line = sprintf("%2d. %-16s %4s", $contGeneral, $item['name'], $num);
                        if ($winner) {
                            $line = "[*{$line}*]";
                            $numeroAciertos++;
                        }
                        $lines[] = $line;
                        $contGeneral++;
                    }
                    $lines[] = str_repeat('-', 30);
                }

                $lines[] = "NÚMERO DE COMBINACIONES: " . $numeroCombinaciones;
                $lines[] = "FACTOR MULTIPLICADOR: " . $this->formatAmount($this->config(['AMOUNT_BETS_COMBINATION'])['value_numeric'], $user['language']);
            } else {
                $lines[] = "No hay jugadas en la combinación.";
            }

            $lines[] = "--------------------------------";
            $lines[] = "Total Venta : " . $this->formatAmount((float)$ticketComb->amount, $user['language']);
            $lines[] = "NÚMERO DE ACIERTOS: " . $numeroAciertos;
            if ((int)$ticketComb->prize === 1) {
                $lines[] = "MONTO PREMIADO: " . $this->formatAmount((float)$ticketComb->award, $user['language']);
            }
            $lines[] = "________________________________";
            $lines[] = "VERIFIQUE SU TICKET";
            $lines[] = "Caduca a los 3 días";
            $lines[] = "";

            $ticketTxt = implode("\n", $lines);

            // ---> GENERAR CÓDIGO DE BARRAS DESDE EL SERIAL <---
            // Usamos CODE_128, grosor 2, altura 45px (ideal para 58mm)
            $barcodeData = $generator->getBarcode($ticketComb->serial, $generator::TYPE_CODE_128, 2, 45);
            $barcodeBase64 = base64_encode($barcodeData);

            $rawData = [
                'serial' => $ticketComb->serial,
                'lottery' => $ticketComb->lottery,
                'amount' => number_format($ticketComb->amount, 2, '.', ''),
                'date_bet' => $ticketComb->date_bet,
                'hour_bet' => $ticketComb->hour_bet,
                'combination' => $result,
                'user_id' => $ticketComb->user_id,
                'paid' => $ticketComb->paid,
                'award' => $ticketComb->award,
                'prize' => $ticketComb->prize,
                'hits' => $numeroAciertos,
            ];

            return response()->json([
                'success' => true,
                'ticket' => $ticketTxt,
                'barcode' => 'data:image/png;base64,' . $barcodeBase64, // <-- Aquí va la imagen lista para pintar
                'data' => $rawData,
                'ticketSource' => 'BetsCombination'
            ]);
        } else {
            return response()->json([
                'success' => false,
                'ticket' => '',
                'barcode' => null,
                'data'    => [],
                'ticketSource' => 'BetsCombination',
                'message' => 'Ticket not found'
            ]);
        }
    }

    // Lógica estándar para los demás casos
    $empresa = $this->infoUser()->company ?? 'LOTTUS ANIMALITOS';
    $ticketTxt = '';
    $datos = [];
    $ticketSource = null;

    // Buscar primero en Bets
    $ticket = \App\Models\Bets::where('bets.serial', $serial)
        ->orderBy('bets.date_bet', 'ASC')
        ->leftJoin('lotteries', 'bets.lotto_id', '=', 'lotteries.id')
        ->select('bets.*', 'lotteries.name as lottery')
        ->get();

    if ($ticket->count() > 0) {
        $ticketSource = 'Bets';
    } else {
        // Buscar en BetsCombination
        $ticketComb = \App\Models\BetsCombination::where('serial', $serial)->get();

        if ($ticketComb->count() > 0) {
            $ticketSource = 'BetsCombination';
            $datosCombinacion = [];
            foreach ($ticketComb as $comb) {
                $lotteryValue = $comb->lottery;
                if (is_array($lotteryValue)) {
                    $lotteryArr = $lotteryValue;
                } else if (is_string($lotteryValue)) {
                    $decoded = json_decode($lotteryValue, true);
                    $lotteryArr = ($decoded && is_array($decoded)) ? $decoded : [$lotteryValue];
                } else if (is_null($lotteryValue)) {
                    $lotteryArr = [];
                } else {
                    $lotteryArr = [(string)$lotteryValue];
                }

                $combinationValue = $comb->combination;
                if (is_array($combinationValue)) {
                    $combinationArr = $combinationValue;
                } else if (is_string($combinationValue)) {
                    $decoded = json_decode($combinationValue, true);
                    $combinationArr = ($decoded && is_array($decoded)) ? $decoded : [$combinationValue];
                } else if (is_null($combinationValue)) {
                    $combinationArr = [];
                } else {
                    $combinationArr = [(string)$combinationValue];
                }

                $datosCombinacion[] = [
                    'serial'      => $comb->serial,
                    'lottery'     => $lotteryArr,
                    'combination' => $combinationArr,
                    'amount'      => $comb->amount,
                    'date_bet'    => $comb->date_bet,
                    'hour_bet'    => $comb->hour_bet,
                    'user_id'     => $comb->user_id,
                    'position'    => $comb->position,
                    'paid'        => $comb->paid,
                    'award'       => $comb->award,
                    'prize'       => $comb->prize,
                ];
            }
            $ticket = collect($datosCombinacion);
        }
    }

    if ($ticket->count() > 0) {
        $fecha = '';
        $hora = '';
        $tn = 0;
        $sn = $serial;
        $nj = $ticket->count();
        $totalVenta = 0;

        $first = $ticket->first();
        $fecha = \Carbon\Carbon::parse($first['date_bet'] ?? $first->date_bet)->format('d/m/Y');
        $hora = \Carbon\Carbon::parse($first['hour_bet'] ?? $first->hour_bet)->format('H:i:s');
        $tn = $first['nticket'] ?? ($first['serial'] ?? 0);

        $jugadasPorLoteriaYHora = [];
        foreach ($ticket as $bet) {
            $lottery = '';
            $lotto_id = null;
            if ($ticketSource === 'Bets') {
                $lottery = $bet->lottery ?? ($bet->lotto ?? '');
                $lotto_id = $bet->lotto_id ?? ($bet->lotto ?? null);
            } else {
                $lotteryField = $bet['lottery'] ?? [];
                $lotteryFieldId = $bet['lotto_id'] ?? [];
                if (is_array($lotteryField)) {
                    $lottery = implode(', ', array_map('strval', $lotteryField));
                    $lotto_id = implode(', ', array_map('strval', $lotteryFieldId));
                } else if ($lotteryField !== null) {
                    $lottery = (string)$lotteryField;
                    $lotto_id = (int)$lotteryFieldId;
                }
            }

            $drawName = '';
            $horaSorteo = '--:--';

            if ($ticketSource === 'Bets') {
                $drawName = $bet->draw ?? '--';
                $horaSorteo = !empty($bet->draw) ? \Carbon\Carbon::parse($bet->draw)->format('H:i') : '--:--';

                $animal = $bet->animal ?? ($bet->animalPlay ?? '');
                if (empty($animal) && isset($bet->number)) {
                    $animal = $bet->number;
                }

                $monto = $bet->amount;
                $award = $bet->award;
                $totalVenta += (float)$bet->amount;

                $jugada = [
                    'animal' => $animal,
                    'monto' => $monto,
                    'award' => $award,
                    'name' => $bet->name ?? '',
                    'prize' => $bet->prize ?? 0,
                ];

                $loteriaHoraKey = trim($lottery . '||' . $drawName);
                if (!isset($jugadasPorLoteriaYHora[$loteriaHoraKey])) {
                    $jugadasPorLoteriaYHora[$loteriaHoraKey] = [
                        'lottery' => $lottery,
                        'lotto_id' => $lotto_id,
                        'drawName' => $drawName,
                        'hora' => $horaSorteo,
                        'jugadas' => [],
                        'subtotal' => 0,
                    ];
                }
                $jugadasPorLoteriaYHora[$loteriaHoraKey]['jugadas'][] = $jugada;
                $jugadasPorLoteriaYHora[$loteriaHoraKey]['subtotal'] += (float)$bet->amount;

            } else {
                $combinationField = $bet['combination'] ?? [];
                if (is_array($combinationField)) {
                    $combinations = $combinationField;
                } else if (is_string($combinationField)) {
                    $decoded = json_decode($combinationField, true);
                    $combinations = ($decoded && is_array($decoded)) ? $decoded : [$combinationField];
                } else {
                    $combinations = [(string)$combinationField];
                }

                $drawName = "--";
                $horaSorteo = $bet['hour_bet'] ?? '--:--';
                $amount = $bet['amount'];
                $totalVenta += (float)$amount;

                foreach ($combinations as $comb) {
                    $animal = is_array($comb) ? json_encode($comb) : $comb;
                    $monto = number_format($amount, 2, ',', '.');
                    $jugada = [
                        'animal' => $animal,
                        'monto' => $monto,
                        'prize' => $bet['prize'] ?? 0,
                    ];
                    $loteriaHoraKey = trim($lottery . '||' . $drawName);
                    if (!isset($jugadasPorLoteriaYHora[$loteriaHoraKey])) {
                        $jugadasPorLoteriaYHora[$loteriaHoraKey] = [
                            'lottery' => $lottery,
                            'lotto_id' => $lotto_id,
                            'drawName' => $drawName,
                            'hora' => $horaSorteo,
                            'jugadas' => [],
                            'subtotal' => 0,
                        ];
                    }
                    $jugadasPorLoteriaYHora[$loteriaHoraKey]['jugadas'][] = $jugada;
                    $jugadasPorLoteriaYHora[$loteriaHoraKey]['subtotal'] += (float)$amount;
                }
            }
        }

        $grupos = array_values($jugadasPorLoteriaYHora);
        usort($grupos, function ($a, $b) {
            if ($a['lottery'] === $b['lottery']) {
                return strcmp($a['hora'], $b['hora']);
            }
            return strcmp($a['lottery'], $b['lottery']);
        });

        $infoLottery = $this->awardLotteries();
        $lines = [];
        $lines[] = "AGENCIA: {$empresa}";
        $lines[] = "Fecha: {$fecha} Hora: {$hora}";
        $lines[] = "SNº: {$sn} TNº: {$tn} NJº: {$nj}";
        $lines[] = "--------------------------------";
        $awards = 0;

        foreach ($grupos as $grupo) {
            $awardValue = null;
            $lottoId = $grupo['lotto_id'] ?? null;
            foreach ($infoLottery as $lotteryInfo) {
                if ($lottoId !== null && isset($lotteryInfo['id']) && $lotteryInfo['id'] == $lottoId) {
                    $awardValue = $lotteryInfo['awards'] ?? null;
                    break;
                }
            }
            $lines[] = "{$grupo['lottery']} - {$grupo['drawName']}";

            foreach ($grupo['jugadas'] as $jugada) {
                $numero = $jugada['animal'] ?? '';
                $nombre = isset($jugada['name']) ? mb_substr($jugada['name'], 0, 11, 'UTF-8') : '';
                $monto = $jugada['monto'] ?? '';

                $linea = sprintf("%-2s\t%-10s\t%2s", $numero . ' ', $nombre . ' ', $this->formatAmount((float)$monto, $user['language']));
                if (isset($jugada['prize']) && $jugada['prize'] == 1) {
                    $linea = "[*{$linea}*]";
                    $awards += $jugada['award'] ?? 0;
                }
                $lines[] = $linea;
            }

            $lines[] = "Subtotal: " . $this->formatAmount((float)$grupo['subtotal'], $user['language']);
            $lines[] = "GANAS X " . (int)$awardValue . " LO APOSTADO";
            $lines[] = "--------------------------------";
            // $lines[] = "";
        }

        $lines[] = "Total Venta: " . $this->formatAmount((float)$totalVenta, $user['language']);
        $lines[] = "Ganancia: " . $this->formatAmount((float)$awards, $user['language']);
        $lines[] = "________________________________";
        $lines[] = "VERIFIQUE SU TICKET";
        $lines[] = "Caduca a los 3 días";
        $lines[] = "";
        $ticketTxt = implode("\n", $lines);

        $datos = $ticket->toArray();

        // ---> GENERAR CÓDIGO DE BARRAS ESTÁNDAR DESDE EL SERIAL <---
        $barcodeData = $generator->getBarcode($serial, $generator::TYPE_CODE_128, 2, 45);
        $barcodeBase64 = base64_encode($barcodeData);

        return response()->json([
            'success' => true,
            'ticket' => $ticketTxt,
            'barcode' => 'data:image/png;base64,' . $barcodeBase64, // <-- Imagen generada en base64
            'data' => $datos,
            'ticketSource' => $ticketSource
        ]);
    }

    return response()->json([
        'success' => false,
        'ticket' => $ticketTxt,
        'barcode' => null,
        'message' => 'Ticket not found'
    ]);
}
    public function viewTicketTemp(Request $request): JsonResponse
    {
        $serial = $request->input('serial');
        $typePlay = $request->input('typePlay');
        $user = $this->languageUserSesion();

        // Lógica especial para tickets CB-
        if (strpos($typePlay, 'betsCombination') === 0) {
            // Buscar los registros en BetsCombinationTemp por operator_id=serial
            $betsComb = \App\Models\BetsCombinationTemp::where('operator_id', (int)$serial)->get();

            if ($betsComb && $betsComb->count() > 0) {
                $first = $betsComb->first();
                $empresa = $this->infoUser()->company ?? 'LOTTUS ANIMALITOS';
                $fecha = \Carbon\Carbon::parse($first->date_bet)->format('d/m/Y');
                $hora = \Carbon\Carbon::parse($first->hour_bet)->format('H:i:s');
                $lottery = \App\Models\Lottery::find($first->lotto_id);
                $lines = [];
                // $lines[] = "COPIA";
                $lines[] = "AGENCIA: {$empresa}";
                $lines[] = "Fecha: {$fecha} Hora: {$hora}";
                $lines[] = "SNº: Sin procesar ";
                // $lines[] = "SNº: " . ($first->serial ?? $first->operator_id);
                $lines[] = "--------------------------------";
                $lines[] = "*" . ($lottery ? $lottery->name : '') . "*";
                // $lines[] = "" . ($first->lottery ?? '') . "";
                // $lines[] = "MONTO: " . $this->formatAmount((float)$first->amount, $user['language']);
                $lines[] = "--------------------------------";

                // Listado de combinaciones agrupadas por draw
                $lines[] = "COMBINACIONES:";

                // Agrupar las jugadas por sorteo (draw)
                $jugadasPorSorteo = [];
                foreach ($betsComb as $bet) {
                    $drawKey = !empty($bet->draw) ? $bet->draw : 'SIN SORTEO';
                    if (!isset($jugadasPorSorteo[$drawKey])) {
                        $jugadasPorSorteo[$drawKey] = [];
                    }
                    $jugadasPorSorteo[$drawKey][] = [
                        'draw' => $bet->draw,
                        'name' => $bet->name,
                        'number' => $bet->number,
                    ];
                }

                // Calcular el número de combinaciones:
                $countsPorSorteo = [];
                foreach ($jugadasPorSorteo as $drawKey => $jugadas) {
                    $countsPorSorteo[] = count($jugadas);
                }
                $numeroCombinaciones = (count($countsPorSorteo) > 0) ? array_product($countsPorSorteo) : 0;

                $contGeneral = 1;
                foreach ($jugadasPorSorteo as $drawKey => $jugadas) {
                    // Título sorteo/grupo
                    if ($drawKey !== 'SIN SORTEO') {
                        $lines[] = "SORTEO: $drawKey";
                    } else {
                        $lines[] = "SORTEO: Sin sorteo";
                    }
                    foreach ($jugadas as $item) {
                        $lines[] = sprintf("%2d. %-16s %4s", $contGeneral, $item['name'], $this->fixNumber((string)$item['number']));
                        $contGeneral++;
                    }
                    $lines[] = str_repeat('-', 30);
                }

                // Mostrar el número de combinaciones y factor multiplicador
                $lines[] = "NÚMERO DE COMBINACIONES: " . $this->formatAmount($numeroCombinaciones, $user['language'], 2);
                $lines[] = "FACTOR MULTIPLICADOR: " . $this->formatAmount($this->config(['AMOUNT_BETS_COMBINATION'])['value_numeric'], $user['language']);

                $lines[] = "--------------------------------";
                $totalVenta = $numeroCombinaciones * (float)$this->config(['AMOUNT_BETS_COMBINATION'])['value_numeric'];
                $lines[] = "Total Venta : " . $this->formatAmount($totalVenta, $user['language']);

                $lines[] = "________________________________";
                $lines[] = "VERIFIQUE SU TICKET";
                $lines[] = "Caduca a los 3 días";
                $lines[] = "";

                $ticketTxt = implode("\n", $lines);

                // Prepare rawData (datos crudos del ticket)
                // Devolver todas las jugadas del temp
                $combinationRaw = [];
                foreach ($betsComb as $bet) {
                    $combinationRaw[] = [
                        'draw' => $bet->draw,
                        'name' => $bet->name,
                        'number' => $bet->number,
                    ];
                }
                $rawData = [
                    'serial' => $first->serial ?? $first->operator_id,
                    'lottery' => $first->lottery ?? ($lottery ? $lottery->name : ''),
                    'amount' => number_format($first->amount, 2, '.', ''),
                    'date_bet' => $first->date_bet,
                    'hour_bet' => $first->hour_bet,
                    'combination' => $combinationRaw,
                    'user_id' => $first->user_id,
                    'paid' => $first->paid ?? null,
                    'award' => $first->award ?? null,
                    'prize' => $first->prize ?? null,
                ];

                return response()->json([
                    'success' => true,
                    'ticket' => $ticketTxt,
                    'data' => $rawData,
                    'ticketSource' => 'BetsCombination'
                ]);
            } else {
                return response()->json([
                    'success' => false,
                    'ticket' => '',
                    'data'    => [],
                    'ticketSource' => 'BetsCombination',
                    'message' => 'Ticket not found'
                ]);
            }
        }

        // Lógica estándar para los demás casos
        $empresa = $this->infoUser()->company ?? 'LOTTUS ANIMALITOS';
        $ticketTxt = '';
        $datos = [];
        $ticketSource = null; // 'Bets' o 'BetsCombination'

        // Buscar primero en Bets
        $ticket = \App\Models\BetsTemp::where('bets_temps.operator_id', (int)$serial)
            ->orderBy('bets_temps.date_bet', 'ASC')
            ->leftJoin('lotteries', 'bets_temps.lotto_id', '=', 'lotteries.id')
            ->select('bets_temps.*', 'lotteries.name as lottery')
            ->get();

        if ($ticket->count() > 0) {
            $ticketSource = 'Bets';
        } else {
            // Buscar en BetsCombination
            $ticketComb = \App\Models\BetsCombinationTemp::where('serial', $serial)->get();

            if ($ticketComb->count() > 0) {
                $ticketSource = 'BetsCombination';

                // Necesitamos adaptar el formato para ser compatible con la lógica actual
                // Como lottery puede ser json, decodificarlo si es necesario
                $datosCombinacion = [];
                foreach ($ticketComb as $comb) {
                    // Solución robusta para campo lottery y combination, siempre convertir a array de string
                    $lotteryValue = $comb->lottery;
                    if (is_array($lotteryValue)) {
                        $lotteryArr = $lotteryValue;
                    } else if (is_string($lotteryValue)) {
                        $decoded = json_decode($lotteryValue, true);
                        if ($decoded && is_array($decoded)) {
                            $lotteryArr = $decoded;
                        } else {
                            $lotteryArr = [$lotteryValue];
                        }
                    } else if (is_null($lotteryValue)) {
                        $lotteryArr = [];
                    } else {
                        $lotteryArr = [(string)$lotteryValue];
                    }

                    $combinationValue = $comb->combination;
                    if (is_array($combinationValue)) {
                        $combinationArr = $combinationValue;
                    } else if (is_string($combinationValue)) {
                        $decoded = json_decode($combinationValue, true);
                        if ($decoded && is_array($decoded)) {
                            $combinationArr = $decoded;
                        } else {
                            $combinationArr = [$combinationValue];
                        }
                    } else if (is_null($combinationValue)) {
                        $combinationArr = [];
                    } else {
                        $combinationArr = [(string)$combinationValue];
                    }

                    $combData = [
                        'serial'     => $comb->serial,
                        'lottery'    => $lotteryArr,
                        'combination'=> $combinationArr,
                        'amount'     => $comb->amount,
                        'date_bet'   => $comb->date_bet,
                        'hour_bet'   => $comb->hour_bet,
                        'user_id'    => $comb->user_id,
                        'position'   => $comb->position,
                        'paid'       => $comb->paid,
                        'award'      => $comb->award,
                        'prize'      => $comb->prize,
                    ];
                    $datosCombinacion[] = $combData;
                }
                // Convertimos la colección a un objeto Laravel para mantener el acceso como antes
                $ticket = collect($datosCombinacion);
            }
        }

        if ($ticket->count() > 0) {
            $fecha = '';
            $hora = '';
            $tn = 0;
            $sn = $serial;
            $nj = $ticket->count();
            $totalVenta = 0;

            $first = $ticket->first();
            $fecha = \Carbon\Carbon::parse($first['date_bet'] ?? $first->date_bet)->format('d/m/Y');
            $hora = \Carbon\Carbon::parse($first['hour_bet'] ?? $first->hour_bet)->format('H:i:s');
            $tn = $first['nticket'] ?? ($first['serial'] ?? 0);

            // Agrupar jugadas (o combinaciones) por lotería y por "draw" si existe, si no, dejar por defecto
            $jugadasPorLoteriaYHora = [];
            foreach ($ticket as $bet) {
                // Nombre de lotería
                // Si es una combinación puede venir como array
                $lottery = '';
                if ($ticketSource === 'Bets') {
                    $lottery = isset($bet->lottery) ? $bet->lottery : (isset($bet->lotto) ? $bet->lotto : '');
                    $lotto_id = isset($bet->lotto_id) ? $bet->lotto_id : (isset($bet->lotto) ? $bet->lotto : '');
                } else {
                    // BetsCombination, es array
                    $lotteryField = $bet['lottery'] ?? [];
                    $lotteryFieldId = $bet['lotto_id'] ?? [];
                    // Si es array, concatenar elementos con ', '
                    if (is_array($lotteryField)) {
                        $lottery = implode(', ', array_map('strval', $lotteryField));
                        $lotto_id = implode(', ', array_map('strval', $lotteryFieldId));
                    } else if ($lotteryField !== null) {
                        $lottery = (string)$lotteryField;
                        $lotto_id = (int)$lotteryFieldI;
                    } else {
                        $lottery = '';
                        $lotto_id = null;
                    }
                }

                // Detectar draw en Bets, o dejar vacío si es combinación
                $drawName = '';
                $horaSorteo = '--:--';

                if ($ticketSource === 'Bets') {
                    if (isset($bet->draw)) {
                        $drawName = $bet->draw;
                    } elseif (isset($bet->draw) && !empty($bet->draw)) {
                        $drawName = \Carbon\Carbon::parse($bet->draw)->format('g A');
                    } else {
                        $drawName = '--';
                    }

                    $horaSorteo = (isset($bet->draw) && !empty($bet->draw)) ? \Carbon\Carbon::parse($bet->draw)->format('H:i') : '--:--';

                    // Animal (apuestas normales)
                    $animal = isset($bet->animal) ? $bet->animal : (isset($bet->animalPlay) ? $bet->animalPlay : '');
                    if (empty($animal) && isset($bet->number)) {
                        $animal = $bet->number;
                        $name = $bet->name;
                    }
                    // $monto = number_format($bet->amount, 2, ',', '.');
                    $monto = $bet->amount;
                    $award = $bet->award;
                    $totalVenta += (float)$bet->amount;
                    $jugada = [
                        'animal' => $animal,
                        'monto' => $monto,
                        'award' => $award,
                        'name' => $name,
                        'prize' => isset($bet->prize) ? $bet->prize : 0,
                    ];
                    $loteriaHoraKey = trim($lottery . '||' . $drawName);
                    if (!isset($jugadasPorLoteriaYHora[$loteriaHoraKey])) {
                        $jugadasPorLoteriaYHora[$loteriaHoraKey] = [
                            'lottery' => $lottery,
                            'lotto_id' => $lotto_id,
                            'drawName' => $drawName,
                            'hora' => $horaSorteo,
                            'jugadas' => [],
                            'subtotal' => 0,
                        ];
                    }
                    $jugadasPorLoteriaYHora[$loteriaHoraKey]['jugadas'][] = $jugada;
                    $jugadasPorLoteriaYHora[$loteriaHoraKey]['subtotal'] += (float)$bet->amount;

                } else {
                    // BetsCombination
                    $combinationField = $bet['combination'] ?? [];
                    if (is_array($combinationField)) {
                        $combinations = $combinationField;
                    } else if (is_string($combinationField)) {
                        $decoded = json_decode($combinationField, true);
                        if ($decoded && is_array($decoded)) {
                            $combinations = $decoded;
                        } else {
                            $combinations = [$combinationField];
                        }
                    } else if (is_null($combinationField)) {
                        $combinations = [];
                    } else {
                        $combinations = [(string)$combinationField];
                    }

                    $drawName = "--";
                    $horaSorteo = $bet['hour_bet'] ?? '--:--';
                    $amount = $bet['amount'];
                    $totalVenta += (float)$amount;

                    // Cada combinación como jugada, marcar premio si prize == 1
                    foreach ($combinations as $idx => $comb) {
                        $animal = is_array($comb) ? json_encode($comb) : $comb; // Evita error Array to string
                        $monto = number_format($amount, 2, ',', '.');
                        $jugada = [
                            'animal' => $animal,
                            'monto' => $monto,
                            'prize' => isset($bet['prize']) ? $bet['prize'] : 0,
                        ];
                        // Usar una sola agrupación por cada combinación (loteria||'--')
                        $loteriaHoraKey = trim($lottery . '||' . $drawName);
                        if (!isset($jugadasPorLoteriaYHora[$loteriaHoraKey])) {
                            $jugadasPorLoteriaYHora[$loteriaHoraKey] = [
                                'lottery' => $lottery,
                                'lotto_id' => $lotto_id,
                                'drawName' => $drawName,
                                'hora' => $horaSorteo,
                                'jugadas' => [],
                                'subtotal' => 0,
                            ];
                        }
                        $jugadasPorLoteriaYHora[$loteriaHoraKey]['jugadas'][] = $jugada;
                        $jugadasPorLoteriaYHora[$loteriaHoraKey]['subtotal'] += (float)$amount;
                    }
                }
            }

            // Ordenar igual que antes
            $grupos = array_values($jugadasPorLoteriaYHora);
            usort($grupos, function ($a, $b) {
                if ($a['lottery'] === $b['lottery']) {
                    return strcmp($a['hora'], $b['hora']);
                }
                return strcmp($a['lottery'], $b['lottery']);
            });

            // Buscar el valor de 'awards' en $infoLottery para el id correspondiente a $lotto_id si existe
            $infoLottery = $this->awardLotteries();

            // Texto del ticket
            $lines = [];
            // $lines[] = "COPIA";
            $lines[] = "AGENCIA: {$empresa}";
            $lines[] = "Fecha: {$fecha} Hora: {$hora}";
            $lines[] = "SNº: Sin procesar  NJº: {$nj}";
            $lines[] = "--------------------------------";
            $awards = 0;

            foreach ($grupos as $grupo) {
                $awardValue = null;

                $lottoId = isset($grupo['lotto_id']) ? $grupo['lotto_id'] : null;
                foreach ($infoLottery as $lotteryInfo) {
                    if ($lottoId !== null && isset($lotteryInfo['id']) && $lotteryInfo['id'] == $lottoId) {
                        $awardValue = isset($lotteryInfo['awards']) ? $lotteryInfo['awards'] : null;
                        break;
                    }
                }
                $nombreLoteria = $grupo['lottery'];
                $nombreDraw = $grupo['drawName'];
                $tituloGrupo = "*{$nombreLoteria} - {$nombreDraw}*";
                $lines[] = $tituloGrupo;

                $jugadas = $grupo['jugadas'];
                // Una sola columna, con número, nombre y monto tabulados
                foreach ($jugadas as $jugada) {
                    // Suponiendo que 'animal' = número, 'name' = nombre, 'monto' = monto.
                    $numero = isset($jugada['animal']) ? $jugada['animal'] : '';
                    $nombre = isset($jugada['name']) ? mb_substr($jugada['name'], 0, 11, 'UTF-8') : '';
                    $monto = isset($jugada['monto']) ? $jugada['monto'] : '';

                    // Marcar ganador si corresponde
                    $linea = sprintf(
                        "%-2s\t%-10s\t%2s",
                        $numero . ' ',
                        $nombre . ' ',
                        $this->formatAmount((float)$monto, $user['language'])
                    );
                    if (isset($jugada['prize']) && $jugada['prize'] == 1) {
                        $linea = "[*{$linea}*]";
                        $awards += $jugada['award'];
                    }

                    $lines[] = $linea;
                }


                $lines[] = "Subtotal: " . $this->formatAmount((float)$grupo['subtotal'], $user['language']);
                $lines[] = "GANAS X " . (int)$awardValue . " LO APOSTADO";
                $lines[] = "--------------------------------";
                // $lines[] = "";
            }

            $lines[] = "Total Venta: " . $this->formatAmount((float)$totalVenta, $user['language']);
            $lines[] = "Ganancia: " . $this->formatAmount((float)$awards, $user['language']);
            $lines[] = "________________________________";
            $lines[] = "VERIFIQUE SU TICKET";
            $lines[] = "Caduca a los 3 días";
            $lines[] = "";
            $ticketTxt = implode("\n", $lines);

            // Para devolver los datos crudos también en la respuesta
            $datos = ($ticketSource === 'Bets') ? $ticket->toArray() : $ticket->toArray();

            return response()->json([
                'success' => true,
                'ticket' => $ticketTxt,
                'data' => $datos,
                'ticketSource' => $ticketSource
            ]);
        }

        return response()->json([
            'success' => false,
            'ticket' => $ticketTxt,
            'message' => 'Ticket not found'
        ]);
    }

    public function copyTicket(Request $request): JsonResponse
    {
        $serial = $request->input('serial');

        // Buscar primero en Bets (apuestas simples)
        $bets = \App\Models\Bets::where('serial', $serial)->get();

        if ($bets && $bets->count() > 0) {
            // Tenemos un ticket de Bets
            $lotteryIds = $bets->pluck('lotto_id')->unique()->toArray();
            $lotteries = \App\Models\Lottery::whereIn('id', $lotteryIds)->pluck('name', 'id')->toArray();

            $data = $bets->map(function ($bet) use ($lotteries) {
                return [
                    'serial'       => $bet->serial,
                    'lotto_id'     => $bet->lotto_id,
                    'lottery_name' => $lotteries[$bet->lotto_id] ?? 'Little animals',
                    'number'       => $bet->number,
                    'name'         => $bet->name,
                    'amount'       => $bet->amount,
                    'date_bet'     => $bet->date_bet,
                    'created_at'   => $bet->created_at,
                    'hour_bet'     => $bet->hour_bet,
                    'user_id'      => $bet->user_id,
                    'draw'         => $bet->draw,
                    'draw_id'      => $bet->draw_id,
                    'paid'         => $bet->paid,
                    'award'        => $bet->award,
                    'prize'        => $bet->prize,
                ];
            })->toArray();

            return response()->json([
                'success' => true,
                'type' => 'Bet',
                'serial' => $serial,
                'data'   => $data,
            ]);
        }

        // Si no se encuentra en Bets, buscar en BetsCombination
        $ticketComb = \App\Models\BetsCombination::where('serial', $serial)->first();

        if ($ticketComb) {
            $lottery = \App\Models\Lottery::find($ticketComb->lotto_id);
            $combinations = $ticketComb->combination;
            if (is_string($combinations)) {
                $combinations = json_decode($combinations, true);
            }
            $combinations = is_array($combinations) ? $combinations : [];

            $data = [
                'serial'       => $ticketComb->serial,
                'lotto_id'     => $ticketComb->lotto_id,
                'lottery_name' => $lottery ? $lottery->name : null,
                'combination'  => $combinations,
                'amount'       => $ticketComb->amount,
                'date_bet'     => $ticketComb->date_bet,
                'created_at'   => $ticketComb->created_at,
                'hour_bet'     => $ticketComb->hour_bet,
                'user_id'      => $ticketComb->user_id,
                'position'     => $ticketComb->position,
                'paid'         => $ticketComb->paid,
                'award'        => $ticketComb->award,
                'prize'        => $ticketComb->prize,
                'draw'         => $ticketComb->draw,
            ];

            return response()->json([
                'success' => true,
                'type' => 'Combination',
                'serial' => $serial,
                'data'   => $data,
            ]);
        }

        // Si no se encuentra el ticket
        return response()->json([
            'success' => false,
            'message' => 'Ticket not found'
        ]);
    }
}
