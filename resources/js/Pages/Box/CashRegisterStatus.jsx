import React, { useEffect, useState } from 'react';
import axios from "axios";
import { router } from '@inertiajs/react'; // Use Inertia navigation instead of react-router-dom

export default function CashRegisterStatus() {
  const [loading, setLoading] = useState(true);
  const [cashStatus, setCashStatus] = useState(null);
  const [error, setError] = useState('');

  const getStatus = async () => {
    const response = await axios.get('/cash-register/status');
    return response.data;
  };

  const fetchStatus = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getStatus();
      setCashStatus(data);
    } catch (error) {
      setError('Error al obtener el estado de la caja.');
      console.error('Error al obtener el estado de la caja:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Cargando estado de la caja...</div>;
  }

  const isOpen = cashStatus?.is_open;
  const register = cashStatus?.cash_register;

  return (
    <div className="max-w-2xl mx-auto m-8 p-6 bg-white rounded-xl shadow-md border border-gray-100">
      <h1 className="text-2xl font-bold mb-6 text-gray-800">Control de Caja - Sistema de Apuestas</h1>

      <div className="flex items-center justify-between p-4 mb-6 rounded-lg bg-gray-50 border">
        <span className="font-medium text-gray-700">Estado Actual:</span>
        <span
          className={`px-3 py-1 rounded-full text-sm font-semibold ${
            isOpen ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}
        >
          {isOpen ? 'CAJA ABIERTA' : 'CAJA CERRADA'}
        </span>
      </div>

      {error && (
        <div className="p-3 mb-6 bg-red-50 text-red-700 border border-red-200 rounded-md text-sm">
          {error}
        </div>
      )}

      {isOpen && register ? (
        <div className="space-y-4 mb-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-xs text-blue-600 font-semibold uppercase">Monto Inicial</p>
              <p className="text-2xl font-bold text-blue-900">${register.opening_balance}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500 font-semibold uppercase">Hora Apertura</p>
              <p className="text-sm font-bold text-gray-800">
                {new Date(register.opened_at).toLocaleTimeString()}
              </p>
            </div>
          </div>

          {register.notes && (
            <div className="p-3 bg-yellow-50 text-yellow-800 text-sm rounded-md border border-yellow-200">
              <strong>Notas:</strong> {register.notes}
            </div>
          )}

          <button
            onClick={() => router.visit('/cash-register/close')}
            className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition"
          >
            Realizar Cierre de Caja
          </button>
        </div>
      ) : (
        <div className="text-center py-6">
          <p className="text-gray-600 mb-6">Debes abrir una caja para comenzar a procesar apuestas.</p>
          {/*
              NO HACER router.visit('/cash-register/open') ya que eso intenta hacer GET al endpoint
              en vez de eso, redirige a la ruta de Inertia/SPA para mostrar el formulario de apertura.
              ES DECIR: Debe ser una página/controlador o componente que muestre el formulario sin hacer un GET.
              Por ejemplo, asegúrate que la ruta /cash-register/open en el router de Inertia (no Laravel)
              renderiza el componente que contiene el formulario, sin hacer ningún GET al endpoint Laravel.
          */}
          <button
            // Alternativamente, si usas React Router, puedes usar useNavigate() para navegar internamente sin hacer un GET a Laravel:
            // import { useNavigate } from 'react-router-dom';
            // const navigate = useNavigate();
            // ...
            // onClick={() => navigate('/cash-register/open')}
            //
            // Si todo corre en single page (SPA) y tienes el formulario como componente hijo o modal:
            // puedes llamar un setState para mostrar el formulario sin navegar:
            // onClick={() => setShowOpenCashForm(true)}
            //
            // O bien, con Inertia, asegúrate que la ruta existe en tus rutas JS, y NO hace un GET al endpoint Laravel:
            onClick={() => router.visit('/cash-register/open')}

            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition"
          >
            Abrir Caja Ahora
          </button>
        </div>
      )}
    </div>
  );
}
