<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Carbon\Carbon;
class NotificationsExternalController extends Controller
{

    public function typeMessage($info) {
        $newMessage = '';

        switch ($info['type']) {
            case 'bets':
                $newMessage = "<b>🛒 DETALLE DE VENTA</b>\n"
                . "━━━━━━━━━━━━━━━━━━━\n"
                . "<b>👤 Usuario:</b> ".($info['user'] ?? "Sin Usuario")."\n"
                . "<b>🎧 Operador:</b> ".($info['operator'] ?? "Sin Operador")."\n"
                . "<b>🎲 Tipo de apuesta:</b> ".($info['type_bets'] ?? "Desconocida")."\n"
                . "<b>💵 Monto:</b> ".($info['amount'] ?? "0.00 bs")."\n"
                . "<b>🔢 Serial:</b> ".($info['serial'] ?? "Sin serial")."\n";
                break;
            case 'box':
                $newMessage = "<b>📠 DETALLE DE CAJA</b>\n"
                . "━━━━━━━━━━━━━━━━━━━\n"
                . "<b>👤 Usuario:</b> ".($info['user'] ?? "Sin Usuario")."\n"
                . "<b>🎧 Operador:</b> ".($info['operator'] ?? "Sin Operador")."\n"
                . "<b>💵 Monto de Venta:</b> ".($info['amount_sale'] ?? "0.00bs")."\n"
                . "<b>💵 Monto de Premios:</b> ".($info['amount_award'] ?? "0.00bs")."\n"
                . "<b>💵 Monto de Ganacias:</b> ".($info['amount_profit'] ?? "0.00bs")."\n";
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
