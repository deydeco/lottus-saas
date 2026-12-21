import axios from 'axios';

// Configura la URL base de tu backend Laravel
const api = axios.create({
  baseURL: 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Interceptor para adjuntar el Token Sanctum/Bearer automáticamente
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const cashRegisterService = {
  // Consultar estado de caja
  getStatus: async () => {
    const response = await api.get('/cash-register/status');
    return response.data;
  },

  // Abrir caja
  open: async (data) => {
    const response = await api.post('/cash-register/open', data);
    return response.data;
  },

  // Cerrar caja
  close: async (data) => {
    const response = await api.post('/cash-register/close', data);
    return response.data;
  },
};
