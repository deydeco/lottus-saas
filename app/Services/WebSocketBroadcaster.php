<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class WebSocketBroadcaster
{
    /**
     * Envía un mensaje al servidor WebSocket local para que lo retransmita
     */
    public function broadcast(string $type, $payload = null): void
    {
        try {
            Http::timeout(1)->post('http://127.0.0.1:6001/broadcast', [
                'type' => $type,
                'payload' => $payload,
            ]);
        } catch (\Throwable $e) {
            // No rompemos la petición HTTP principal si el WS falla
            Log::warning('Fallo al enviar broadcast WebSocket: ' . $e->getMessage());
        }
    }
}
