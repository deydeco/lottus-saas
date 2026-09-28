import React, { useState, useEffect } from 'react';
import { getImage } from "@/Utils/GetImages";
import { formatAmount } from "@/Utils/Formats";
import { useTranslation } from '../../TranslationContext';
import axios from 'axios';

const LotteriesManager = () => {
  const { t, language } = useTranslation();
  const [lotteries, setLotteries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  // 1. Cargar las loterías desde la API de Laravel usando Axios
  useEffect(() => {
    fetchLotteries();
  }, []);

  const fetchLotteries = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/roullete/listlottery');
      setLotteries(response.data);
    } catch (error) {
      console.error('Error al cargar loterías:', error);
      setMessage({ type: 'error', text: t('Failed to load lotteries list') });
    } finally {
      setLoading(false);
    }
  };

  // 2. Manejar los cambios en los inputs dentro del estado local
  const handleInputChange = (id, field, value) => {
    setLotteries((prevLotteries) =>
      prevLotteries.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
  };

  // 3. Enviar la actualización del registro a Laravel usando Axios
  const handleSave = async (lottery) => {
    setSavingId(lottery.id);
    setMessage({ type: '', text: '' });

    try {
      const response = await axios.put(`/roullete/update-lottery/${lottery.id}`, {
        awards: lottery.awards,
        minimum_bet: lottery.minimum_bet,
        maximum_bet: lottery.maximum_bet,
      });

      if (response.status === 200) {
        setMessage({
          type: 'success',
          text: `${lottery.name} ${t('updated successfully!')}`
        });
      }
    } catch (error) {
      console.error('Error al actualizar:', error);
      setMessage({
        type: 'error',
        text: `${t('Could not update')} ${lottery.name}`
      });
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return <div className="p-5 text-center">{t('Loading lotteries...')}</div>;
  }

  return (
    <div className="rounded-xl bg-gray-200 pt-2 max-w-[1000px] mx-auto my-5 font-sans">
      <h2 className="text-xl md:text-2xl flex justify-center py-2 font-bold text-center">
        {t('Manage Lotteries and Bets')}
      </h2>

      {message.text && (
        <div className={`p-3 mb-4 rounded border ${
          message.type === 'success'
            ? 'bg-green-100 text-green-800 border-green-300'
            : 'bg-red-100 text-red-800 border-red-300'
        }`}>
          {message.text}
        </div>
      )}

      {/* --- VISTA PARA PANTALLAS GRANDES (TABLA) --- */}
      <div className="hidden md:block overflow-x-auto  shadow">
        <table className="w-full bg-white border-collapse">
          <thead>
            <tr className="bg-[#2c3e50] text-white text-left">
              <th className="p-3"></th>
              <th className="p-3">{t('Lottery')}</th>
              <th className="p-3">{t('Multiplier factor')} - {t('Awards')}</th>
              <th className="p-3">{t('Min Bet')}</th>
              <th className="p-3">{t('Max Bet')}</th>
              <th className="p-3 text-center"></th>
            </tr>
          </thead>
          <tbody>
            {lotteries.map((lottery) => (
              <tr key={lottery.id} className="border-b border-gray-200 hover:bg-gray-50">
                <td className="p-2">
                  <img
                    src={getImage(`logo_${lottery.folder}`, lottery.folder)}
                    alt={lottery.name}
                    className="w-12 h-12 object-contain rounded"
                  />
                </td>
                <td className="p-2 font-bold">{lottery.name}</td>
                <td className="p-2">
                  <input
                    type="number"
                    step="0.01"
                    value={lottery.awards || ''}
                    onChange={(e) => handleInputChange(lottery.id, 'awards', e.target.value)}
                    className="w-28 p-1.5 rounded border border-gray-300 text-end"
                  />
                </td>
                <td className="p-2">
                  <input
                    type="number"
                    step="0.01"
                    value={lottery.minimum_bet || ''}
                    onChange={(e) => handleInputChange(lottery.id, 'minimum_bet', e.target.value)}
                    className="w-28 p-1.5 rounded border border-gray-300 text-end"
                  />
                </td>
                <td className="p-2">
                  <input
                    type="number"
                    step="0.01"
                    value={ lottery.maximum_bet || ''}
                    onChange={(e) => handleInputChange(lottery.id, 'maximum_bet', e.target.value)}
                    className="w-28 p-1.5 rounded border border-gray-300 text-end"
                  />
                </td>
                <td className="p-2 text-center">
                  <button
                    onClick={() => handleSave(lottery)}
                    disabled={savingId === lottery.id}
                    className={`px-3 py-1.5 rounded font-bold text-white transition-colors ${
                      savingId === lottery.id
                        ? 'bg-gray-400 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    {savingId === lottery.id ? t('Saving...') : t('Save')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* --- VISTA PARA PANTALLAS PEQUEÑAS / MÓVILES (CARDS) --- */}
      <div className="block md:hidden space-y-4">
        {lotteries.map((lottery) => (
          <div key={lottery.id} className="bg-white p-4 rounded-lg shadow space-y-3">
            {/* Cabecera de la Tarjeta (Imagen + Nombre) */}
            <div className="flex items-center space-x-3 border-b pb-2">
              <img
                src={getImage(`logo_${lottery.folder}`, lottery.folder)}
                alt={lottery.name}
                className="w-12 h-12 object-contain rounded"
              />
              <span className="font-bold text-gray-800 text-lg">{lottery.name}</span>
            </div>

            {/* Inputs en formato grid/filas */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
              <div className="flex justify-between items-center bg-gray-50 p-2 rounded border">
                <span className="font-medium text-gray-600">
                  {t('Multiplier factor')} - {t('Awards')}
                </span>
                <input
                  type="number"
                  step="0.01"
                  value={lottery.awards || ''}
                  onChange={(e) => handleInputChange(lottery.id, 'awards', e.target.value)}
                  className="w-32 p-1 rounded border border-gray-300 text-end bg-white"
                />
              </div>

              <div className="flex justify-between items-center bg-gray-50 p-2 rounded border">
                <span className="font-medium text-gray-600">{t('Min Bet')}</span>
                <input
                  type="number"
                  step="0.01"
                  value={lottery.minimum_bet || ''}
                  onChange={(e) => handleInputChange(lottery.id, 'minimum_bet', e.target.value)}
                  className="w-32 p-1 rounded border border-gray-300 text-end bg-white"
                />
              </div>

              <div className="flex justify-between items-center bg-gray-50 p-2 rounded border">
                <span className="font-medium text-gray-600">{t('Max Bet')}</span>
                <input
                  type="number"
                  step="0.01"
                  value={lottery.maximum_bet || ''}
                  onChange={(e) => handleInputChange(lottery.id, 'maximum_bet', e.target.value)}
                  className="w-32 p-1 rounded border border-gray-300 text-end bg-white"
                />
              </div>
            </div>

            {/* Botón de Guardar en Móvil */}
            <div className="pt-1">
              <button
                onClick={() => handleSave(lottery)}
                disabled={savingId === lottery.id}
                className={`w-full py-2 rounded font-bold text-white transition-colors ${
                  savingId === lottery.id
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {savingId === lottery.id ? t('Saving...') : t('Save')}
              </button>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};

export default LotteriesManager;
