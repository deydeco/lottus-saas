// Servidor WebSocket simple para la ruleta
// Ejecutar con: node websocket-server.js
// Requiere instalar la dependencia: npm install ws

import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = 6001;

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/broadcast') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });

    req.on('end', () => {
      try {
        const data = JSON.parse(body || '{}');

        const message = JSON.stringify({
          type: data.type || 'message',
          payload: data.payload ?? null,
        });

        wss.clients.forEach((client) => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(message);
          }
        });

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: e.message }));
      }
    });
  } else {
    res.writeHead(404);
    res.end();
  }
});

const wss = new WebSocketServer({ server, path: '/roulette' });

wss.on('connection', (ws) => {
  console.log('Cliente WebSocket conectado a /roulette');

  ws.on('close', () => {
    console.log('Cliente WebSocket desconectado');
  });
});

server.listen(PORT, () => {
  console.log(`Servidor WebSocket y HTTP escuchando en http://localhost:${PORT}`);
});
