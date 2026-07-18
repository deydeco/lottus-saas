class RouletteWebSocket {
  constructor(url) {
    this.url = url;
    this.socket = null;
    this.listeners = {
      open: [],
      close: [],
      error: [],
      message: [],
      betsUpdated: [],
      drawsUpdated: [],
    };
  }

  connect() {
    if (
      this.socket &&
      (this.socket.readyState === WebSocket.OPEN ||
        this.socket.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.socket = new WebSocket(this.url);

    this.socket.onopen = (event) => {
      this.listeners.open.forEach((cb) => cb(event));
    };

    this.socket.onclose = (event) => {
      this.listeners.close.forEach((cb) => cb(event));
    };

    this.socket.onerror = (event) => {
      this.listeners.error.forEach((cb) => cb(event));
    };

    this.socket.onmessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch (_) {
        data = event.data;
      }

      // Si el punto 2 es undefined, tus funciones JAMÁS se llamarán.
      if (data && data.type && this.listeners[data.type]) {
        console.log("4. ¡DISPARANDO CALLBACKS!");
        this.listeners[data.type].forEach((cb) => cb(data.payload, data));
      }
    };
  }

  send(data) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      console.warn('WebSocket no está conectado.');
      return;
    }
    const payload = typeof data === 'string' ? data : JSON.stringify(data);
    this.socket.send(payload);
  }

  on(eventName, callback) {
    if (!this.listeners[eventName]) return;
    this.listeners[eventName].push(callback);
  }

  off(eventName, callback) {
    if (!this.listeners[eventName]) return;
    this.listeners[eventName] = this.listeners[eventName].filter(
      (cb) => cb !== callback,
    );
  }

  close() {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }
}

// Cambia la URL por la de tu servidor WebSocket real
const rouletteWebSocket = new RouletteWebSocket('ws://localhost:6001/roulette');


export default rouletteWebSocket;
