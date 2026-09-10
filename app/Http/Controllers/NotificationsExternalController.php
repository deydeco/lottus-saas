<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
class NotificationsExternalController extends Controller
{

    public function animalsSelvaPlus($num) {
        $animals = [
            '00' => '🐳', // Ballena
            '0'  => '🐬', // Delfín
            '01' => '🐏', // Carnero
            '02' => '🐂', // Toro
            '03' => '🐛', // Ciempiés
            '04' => '🦂', // Alacrán
            '05' => '🦁', // León
            '06' => '🐸', // Rana
            '07' => '🦜', // Perico
            '08' => '🐭', // Ratón
            '09' => '🦅', // Águila
            '10' => '🐅', // Tigre
            '11' => '🐱', // Gato
            '12' => '🐎', // Caballo
            '13' => '🐒', // Mono
            '14' => '🕊️', // Paloma
            '15' => '🦊', // Zorro
            '16' => '🐻', // Oso
            '17' => '🦃', // Pavo
            '18' => '🐴', // Burro
            '19' => '🐐', // Chivo
            '20' => '🐖', // Cochino
            '21' => '🐓', // Gallo
            '22' => '🐪', // Camello
            '23' => '🦓', // Cebra
            '24' => '🦎', // Iguana
            '25' => '🐔', // Gallina
            '26' => '🐄', // Vaca
            '27' => '🐕', // Perro
            '28' => '🦅', // Zamuro
            '29' => '🐘', // Elefante
            '30' => '🐊', // Caimán
            '31' => '🐹', // Lapa
            '32' => '🐿️', // Ardilla
            '33' => '🐟', // Pescado
            '34' => '🦌', // Venado
            '35' => '🦒', // Jirafa
            '36' => '🐍', // Culebra
            '37' => '🐢', // Tortuga
            '38' => '🐂', // Búfalo
            '39' => '🦉', // Lechuza
            '40' => '🐝', // Avispa
            '41' => '🦘', // Canguro
            '42' => '🦜', // Tucán
            '43' => '🦋', // Mariposa
            '44' => '🦡', // Chiquire
            '45' => '🦩', // Garza
            '46' => '🐆', // Puma
            '47' => '🦚', // Pavo Real
            '48' => '🦔', // Puercoespín
            '49' => '🦥', // Pereza
            '50' => '🐤', // Canario
            '51' => '🦩', // Pelícano
            '52' => '🐙', // Pulpo
            '53' => '🐌', // Caracol
            '54' => '🦗', // Grillo
            '55' => '🦡', // Oso Hormiguero
            '56' => '🦈', // Tiburón
            '57' => '🦆', // Pato
            '58' => '🐜', // Hormiga
            '59' => '🐆', // Pantera
            '60' => '🦎', // Camaleón
            '61' => '🐼', // Panda
            '62' => '🦔', // Cachicamo
            '63' => '🦀', // Cangrejo
            '64' => '🦅', // Gavilán
            '65' => '🕷️', // Araña
            '66' => '🐺', // Lobo
            '67' => '🦩', // Avestruz
            '68' => '🐆', // Jaguar
            '69' => '🐇', // Conejo
            '70' => '🐂', // Bisonte
            '71' => '🦜', // Guacamaya
            '72' => '🦍', // Gorila
            '73' => '🦛', // Hipopótamo
            '74' => '🐦', // Turpial
            '75' => '🦇', // Guácharo
            '76' => '🦏', // Rinoceronte
            '77' => '🐧', // Pingüino
            '78' => '🦌', // Antílope
            '79' => '🦑', // Calamar
            '80' => '🦇', // Murciélago
            '81' => '🦅', // Cuervo
            '82' => '🦟', // Cucaracha
            '83' => '🦉', // Búho
            '84' => '🦐', // Camarón
            '85' => '🐹', // Hámster
            '86' => '🐂', // Buey
            '87' => '🐐', // Cabra
            '88' => '🐡', // Erizo de Mar
            '89' => '🐍', // Anguila
            '90' => '🦦', // Hurón
            '91' => '🐢', // Morrocoy
            '92' => '🦢', // Cisne
            '93' => '🕊️', // Gaviota
            '94' => '🦚', // Paujil
            '95' => '🐞', // Escarabajo
            '96' => '🥇', // Caballito de Mar
            '97' => '🦜', // Loro
            '98' => '🐊', // Cocodrilo
            '99' => '🦅', // Halcón
        ];
        return $animals[$num];
    }

    public function animals($num, $lot) {
        // Normalizar el número para asegurar que mantenga 2 dígitos si es entre 1 y 9
        $formattedNum = (is_numeric($num) && $num !== '0' && $num !== '00')
            ? str_pad((string)$num, 2, '0', STR_PAD_LEFT)
            : (string)$num;

        if ($lot == 4) {
           return  $this->animalsSelvaPlus($formattedNum);
        } else {
            $animals = [
                '0'   => '🐬', // Delfín
                '00'  => '🐳', // Ballena
                '01'  => '🐏', // Carnero
                '02'  => '🐂', // Toro
                '03'  => '🐛', // Ciempiés
                '04'  => '🦂', // Alacrán
                '05'  => '🦁', // León
                '06'  => '🐸', // Rana
                '07'  => '🦜', // Perico
                '08'  => '🐭', // Ratón
                '09'  => '🦅', // Águila
                '10'  => '🐅', // Tigre
                '11'  => '🐱', // Gato
                '12'  => '🐎', // Caballo
                '13'  => '🐒', // Mono
                '14'  => '🕊️', // Paloma
                '15'  => '🦊', // Zorro
                '16'  => '🐻', // Oso
                '17'  => '🦃', // Pavo
                '18'  => '🐴', // Burro
                '19'  => '🐐', // Chivo
                '20'  => '🐖', // Cochino
                '21'  => '🐓', // Gallo
                '22'  => '🐪', // Camello
                '23'  => '🦓', // Cebra
                '24'  => '🦎', // Iguana
                '25'  => '🐔', // Gallina
                '26'  => '🐄', // Vaca
                '27'  => '🐕', // Perro
                '28'  => '🦅', // Zamuro
                '29'  => '🐘', // Elefante
                '30'  => '🐊', // Caimán
                '31'  => '🐹', // Lapa
                '32'  => '🐿️', // Ardilla
                '33'  => '🐟', // Pescado
                '34'  => '🦌', // Venado
                '35'  => '🦒', // Jirafa
                '36'  => '🐍', // Culebra
                '37'  => '🐢', // Tortuga
                '38'  => '🐂', // Búfalo
                '39'  => '🦉', // Lechuza
                '40'  => '🐝', // Avispa
                '41'  => '🦘', // Canguro
                '42'  => '🦜', // Tucán
                '43'  => '🦋', // Mariposa
                '44'  => '🦡', // Chigüire
                '45'  => '🦩', // Garza
                '46'  => '🐆', // Puma
                '47'  => '🦚', // Pavo Real
                '48'  => '🦔', // Puercoespín
                '49'  => '🦥', // Pereza
                '50'  => '🐤', // Canario
                '51'  => '🦆', // Pelícano
                '52'  => '🐙', // Pulpo
                '53'  => '🐌', // Caracol
                '54'  => '🦗', // Grillo
                '55'  => '🦡', // Oso Hormiguero
                '56'  => '🦈', // Tiburón
                '57'  => '🦆', // Pato
                '58'  => '🐜', // Hormiga
                '59'  => '🐆', // Pantera
                '60'  => '🦎', // Camaleón
                '61'  => '🐼', // Panda
                '62'  => '🦔', // Cachicamo
                '63'  => '🦀', // Cangrejo
                '64'  => '🦅', // Gavilán
                '65'  => '🕷️', // Araña
                '66'  => '🐺', // Lobo
                '67'  => '🦩', // Avestruz
                '68'  => '🐆', // Jaguar
                '69'  => '🐇', // Conejo
                '70'  => '🐂', // Bisonte
                '71'  => '🦜', // Guacamaya
                '72'  => '🦍', // Gorila
                '73'  => '🦛', // Hipopótamo
                '74'  => '🐦', // Turpial
                '75'  => '🐦‍', // Guácharo
                '76'   => '🦏', // Rinoceronte
                '77'   => '🐧', // Pingüino
                '78'   => '🦘', // Antílope
                '79'   => '🦑', // Calamar
                '80'   => '🦇', // Murciélago
                '81'   => '🦟', // Cucaracha
                '82'   => '🦉', // Búho
                '83'   => '🦐', // Camarón
                '84'   => '🐹', // Hámster
                '85'   => '🐂', // Güey
                '86'   => '🐐', // Cabra
                '87'   => '🦔', // Erizo de Mar
                '88'   => '🦡', // Oso de Agua
                '89'   => '🐍', // Anguila
                '90'   => '🦦', // Hurón
                '91'   => '🐢', // Morrocoy
                '92'   => '🦢', // Cisne
                '93'   => '🕊️', // Gaviota
                '94'   => '🦚', // Paujil
                '95'   => '🐞', // Escarabajo
                '96'   => '🦄', // Caballito de Mar
                '97'   => '🦜', // Loro
                '98'   => '🐊', // Cocodrilo
                '99'   => '🦅', // Halcón
            ];

            // Condición especial para lotería 3 y número '0'
            if ($lot == 3 && $num === '0') {
                return $animals['56'];
            }
            if ($lot == 3 && $num === '35') {
                return $animals['59'];
            }

            // Retorna el emoji o un valor por defecto ('❓') si la clave no existe
            return $animals[$formattedNum] ?? $animals[$num] ?? '❓';
        }
    }

    public function typeMessage($info) {
        $newMessage = '';
        $operators = \App\Http\Controllers\Box\CashRegisterController::getActiveOperator(Auth::user());
        $user = (Auth::user()->name ?? '') . " (".(Auth::user()->id ?? '').")";
        $operator = ($operators['name'] ?? '') . " (".($operators['id'] ?? '').")";
        switch ($info['type']) {
            case 'bets':
                $newMessage = "<b>🛒 DETALLE DE VENTA</b>\n"
                . "━━━━━━━━━━━━━━━━━━━\n"
                . "<b>👤 Usuario:</b> ".($user ?? "Sin Usuario")."\n"
                . "<b>🎧 Operador:</b> ".($operator ?? "Sin Operador")."\n"
                . "<b>🎲 Tipo de apuesta:</b> ".($info['type_bets'] ?? "Desconocida")."\n"
                . "<b>💵 Monto:</b> ".($info['amount'] ?? "0.00 bs")."\n"
                . "<b>🔢 Serial:</b> ".($info['serial'] ?? "Sin serial")."\n";
                break;
            case 'pay':
                $newMessage = "<b>🤑 DETALLE DE PREMIOS</b>\n"
                . "━━━━━━━━━━━━━━━━━━━\n"
                . "<b>👤 Usuario:</b> ".($user ?? "Sin Usuario")."\n"
                . "<b>🎧 Operador:</b> ".($operator ?? "Sin Operador")."\n"
                . "<b>🎲 Tipo de apuesta:</b> ".($info['type_bets'] ?? "Desconocida")."\n"
                . "<b>💵 Monto:</b> ".($info['amount'] ?? "0.00 bs")."\n"
                . "<b>💵 Premio:</b> ".($info['award'] ?? "0.00 bs")."\n"
                . "<b>🔢 Serial:</b> ".($info['serial'] ?? "Sin serial")."\n";
                break;
            case 'box':
                $newMessage = "<b>📠 DETALLE DE CAJA</b>\n"
                . "━━━━━━━━━━━━━━━━━━━\n"
                . "<b>👤 Usuario:</b> ".($user ?? "Sin Usuario")."\n"
                . "<b>🎧 Operador:</b> ".($operator ?? "Sin Operador")."\n"
                . "<b>💵 Monto de Venta:</b> ".($info['amount_sale'] ?? "0.00bs")."\n"
                . "<b>💵 Monto de Premios:</b> ".($info['amount_award'] ?? "0.00bs")."\n"
                . "<b>💵 Monto de Ganacias:</b> ".($info['amount_profit'] ?? "0.00bs")."\n";
                break;
            case 'result-animal':
                $newMessage = "<b>🎡 RESULTADO ANIMALITOS</b> - ".$this->animals($info['only_number'], $info['lotto_id'])." ". ($info['number'] ?? "Sin número")."\n"
                . "━━━━━━━━━━━━━━━━━━━\n"
                // . "<b>ID:</b> ".($info['lotto_id'] ?? "Sin número")."\n"
                . "<b>🏛 Loteria:</b> ".($info['lottery'] ?? "Desconocida")."\n"
                . "<b>📅 Sorteo:</b> ".($info['draw'] ?? "Sin sorteo")."\n"
                . "<b>".$this->animals($info['only_number'], $info['lotto_id'])." Número:</b> ".($info['number'] ?? "Sin número")."\n"
                . "<b>🎲 Tipo de apuesta:</b> ".($info['type_bets'] ?? "Desconocida")."\n";
                break;
            case 'result-triple':
                $newMessage = "<b>🎡 RESULTADO TIPLES</b> - 🔢 ". ($info['number'] ?? "Sin número")."\n"
                . "━━━━━━━━━━━━━━━━━━━\n"
                . "<b>🏛 Loteria:</b> ".($info['lottery'] ?? "Desconocida")."\n"
                . "<b>📅 Sorteo:</b> ".($info['draw'] ?? "Sin sorteo")."\n"
                . "<b>🔢 Número:</b> ".($info['number'] ?? "Sin número")."\n"
                . "<b>🎲 Tipo de apuesta:</b> ".($info['type_bets'] ?? "Desconocida")."\n";
                break;
            case 'users':
                # code...
                break;
            case 'award':
                # code...
                break;

            default:
                # code...
                break;
        }
        $currentDate = Carbon::now('America/Caracas')->format('d/m/Y');
        $currentTime = Carbon::now('America/Caracas')->format('h:i:s a');
        $message = $newMessage ."<b>📅 Fecha:</b> ".$currentDate."\n"
             . "<b>⏰ Hora:</b> ".$currentTime."\n"
             . "━━━━━━━━━━━━━━━━━━━";

        return $message;
    }

    public function sendAlertTelegram($info = ['type' => 'bets', 'user' => 'Sin usuario', 'operator' => 'Sin operador','type_bets' => 'Animalitos','amount' => '0.00 bs','serial' => 'Sin serial'])
    {

        if ($info == null || count($info) == 0) {
            \Log::error('El mensaje al Bot de Telegram no fue enviado, el mensaje se envio vacio!');
            return false;
        }

        $botToken = trim((string) env('TELEGRAM_BOT_TOKEN'));
        // Strip whitespace/quotes that often break .env chat IDs
        $chatId = trim((string) env('TELEGRAM_CHAT_ID'), " \t\n\r\0\x0B\"'");


        if ($botToken === '' || $chatId === '') {
            return [
                'ok' => false,
                'error' => 'Telegram credentials not configured',
            ];
        }


        $url = "https://api.telegram.org/bot{$botToken}/sendMessage";
        $message = (string)$this->typeMessage($info);
        try {
            $response = \Illuminate\Support\Facades\Http::asForm()
                ->timeout(20)
                ->connectTimeout(10)
                ->post($url, [
                    'chat_id' => $chatId,
                    'text' => $message,
                    'parse_mode' => 'HTML',
                ]);
        } catch (\Illuminate\Http\Client\ConnectionException $e) {
            return [
                'ok' => false,
                'error' => 'Could not reach Telegram API (connection timeout). Check outbound HTTPS access to api.telegram.org from this server.',
                'hint' => 'Firewall, proxy, DNS, or network restrictions often cause cURL error 28. Retry later or allow traffic to api.telegram.org:443.',
                'exception' => $e->getMessage(),
            ];
        }

        if ($response->failed()) {
            $body = $response->json();
            $description = is_array($body) ? (string) ($body['description'] ?? '') : '';

            if (stripos($description, 'chat not found') !== false) {
                $availableChats = $this->fetchAvailableTelegramChats($botToken);

                if ($availableChats === null) {
                    return [
                        'ok' => false,
                        'error' => 'Telegram chat not found, and getUpdates also timed out while trying to list available chats.',
                        'status' => $response->status(),
                        'chat_id_used' => $chatId,
                        'available_chats' => [],
                        'hint' => 'Server cannot reach api.telegram.org. Fix network access first, then set TELEGRAM_CHAT_ID after messaging the bot with /start.',
                        'body' => $body,
                    ];
                }

                // Configured chat is invalid; retry with the first chat the bot already knows.
                if (!empty($availableChats)) {
                    $fallbackChatId = (string) $availableChats[0]['id'];

                    try {
                        $retryResponse = \Illuminate\Support\Facades\Http::asForm()
                            ->timeout(20)
                            ->connectTimeout(10)
                            ->post($url, [
                                'chat_id' => $fallbackChatId,
                                'text' => $message,
                                'parse_mode' => 'HTML',
                            ]);
                    } catch (\Illuminate\Http\Client\ConnectionException $e) {
                        return [
                            'ok' => false,
                            'error' => 'Configured Telegram chat not found, and fallback send timed out.',
                            'status' => $response->status(),
                            'chat_id_used' => $chatId,
                            'fallback_chat_id' => $fallbackChatId,
                            'available_chats' => $availableChats,
                            'exception' => $e->getMessage(),
                            'body' => $body,
                        ];
                    }

                    if ($retryResponse->successful()) {
                        return array_merge($retryResponse->json() ?? ['ok' => true], [
                            'fallback_used' => true,
                            'chat_id_used' => $fallbackChatId,
                            'chat_id_configured' => $chatId,
                            'hint' => 'Message sent via fallback chat. Update TELEGRAM_CHAT_ID in .env to ' . $fallbackChatId . ' to avoid this fallback.',
                            'available_chats' => $availableChats,
                        ]);
                    }
                }

                return [
                    'ok' => false,
                    'error' => 'Telegram chat not found. Check TELEGRAM_CHAT_ID (use a numeric id; groups are negative) and make sure the user/group has already started a chat with the bot.',
                    'status' => $response->status(),
                    'chat_id_used' => $chatId,
                    'available_chats' => $availableChats,
                    'hint' => empty($availableChats)
                        ? 'No recent chats found. Open Telegram, find your bot, send /start, then call this endpoint again and use an id from available_chats in TELEGRAM_CHAT_ID.'
                        : 'Update TELEGRAM_CHAT_ID in .env with one of the available_chats ids below, then retry.',
                    'body' => $body,
                ];
            }

            return [
                'ok' => false,
                'error' => 'Failed to send Telegram message',
                'status' => $response->status(),
                'body' => $body,
            ];
        }

        return $response->json();
    }

    /**
     * List chats the bot has recently seen via getUpdates.
     * Returns [] on success with no chats, or null if the request timed out.
     */
    private function fetchAvailableTelegramChats(string $botToken): ?array
    {
        try {
            $updatesResponse = \Illuminate\Support\Facades\Http::timeout(20)
                ->connectTimeout(10)
                ->get("https://api.telegram.org/bot{$botToken}/getUpdates");
        } catch (\Illuminate\Http\Client\ConnectionException $e) {
            return null;
        }

        $availableChats = [];

        if ($updatesResponse->successful()) {
            $updates = $updatesResponse->json('result') ?? [];
            foreach ($updates as $update) {
                $chat = $update['message']['chat']
                    ?? $update['edited_message']['chat']
                    ?? $update['my_chat_member']['chat']
                    ?? $update['channel_post']['chat']
                    ?? null;

                if ($chat && isset($chat['id'])) {
                    $availableChats[(string) $chat['id']] = [
                        'id' => $chat['id'],
                        'type' => $chat['type'] ?? null,
                        'title' => $chat['title'] ?? null,
                        'username' => $chat['username'] ?? null,
                        'first_name' => $chat['first_name'] ?? null,
                    ];
                }
            }
        }

        return array_values($availableChats);
    }

}
