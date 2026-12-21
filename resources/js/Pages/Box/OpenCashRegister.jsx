import React, { useState } from 'react';
import { router } from '@inertiajs/react'; // Use Inertia navigation instead of react-router-dom
import axios from "axios";

export default function OpenCashRegister() {
  const [openingBalance, setOpeningBalance] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Abrir caja
  const open = async (data) => {
    const response = await axios.post('/cash-register/open', data);
    return response.data;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (openingBalance === '' || Number(openingBalance) < 0) {
      setError('Por favor ingrese un monto inicial válido.');
      return;
    }

    try {
      setSubmitting(true);
      await open({
        opening_balance: parseFloat(openingBalance),
        notes: notes.trim() || null,
      });
      // Solo redireccionar a /cash-register (status) después de abrir correctamente
      router.visit('/cash-register');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al intentar abrir la caja.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto m-8 p-6 bg-white rounded-xl shadow-md border border-gray-100">
      <h2 className="text-xl font-bold mb-4 text-gray-800">Apertura de Caja</h2>

      {error && (
        <div className="p-3 mb-4 bg-red-50 text-red-700 border border-red-200 rounded-md text-sm">
          {error}
        </div>
      )}

      {/* NO hacer ningún request GET a /cash-register/open, solo mostrar el formulario */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Monto Inicial / Base ($)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            required
            value={openingBalance}
            onChange={(e) => setOpeningBalance(e.target.value)}
            placeholder="0.00"
            className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Observaciones (Opcional)
          </label>
          <textarea
            rows="3"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. Billetes de baja denominación..."
            className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => router.visit('/cash-register')}
            className="w-1/2 py-2.5 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="w-1/2 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg disabled:opacity-50"
          >
            {submitting ? 'Abriendo...' : 'Confirmar Apertura'}
          </button>
        </div>
      </form>
    </div>
  );
}
