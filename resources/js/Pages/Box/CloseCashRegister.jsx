import React, { useState } from 'react';
import { router } from '@inertiajs/react'; // Use Inertia navigation instead of react-router-dom
import axios from "axios";

export default function CloseCashRegister() {
  const [closingBalanceReal, setClosingBalanceReal] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Cerrar caja
  const close =  async (data) => {
    const response = await axios.post('/cash-register/close', data);
    return response.data;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (closingBalanceReal === '' || Number(closingBalanceReal) < 0) {
      setError('Ingrese un saldo físico válido.');
      return;
    }

    try {
      setSubmitting(true);
      await close({
        closing_balance_real: parseFloat(closingBalanceReal),
        notes: notes.trim() || null,
      });
      router.visit('/cash-register');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al intentar cerrar la caja.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto m-8 p-6 bg-white rounded-xl shadow-md border border-gray-100">
      <h2 className="text-xl font-bold mb-4 text-gray-800">Cierre de Caja (Arqueo)</h2>

      {error && (
        <div className="p-3 mb-4 bg-red-50 text-red-700 border border-red-200 rounded-md text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Efectivo Físico Contado ($)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            required
            value={closingBalanceReal}
            onChange={(e) => setClosingBalanceReal(e.target.value)}
            placeholder="Monto contado en gaveta..."
            className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Notas / Justificación de Descuadre
          </label>
          <textarea
            rows="3"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Comentarios adicionales al momento del cierre..."
            className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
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
            className="w-1/2 py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg disabled:opacity-50"
          >
            {submitting ? 'Cerrando...' : 'Confirmar Cierre'}
          </button>
        </div>
      </form>
    </div>
  );
}
