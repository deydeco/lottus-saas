import React, { useState, useEffect } from "react";
import axios from "axios";
import { getImage } from "@/Utils/GetImages";
import { formatAmount } from "@/Utils/Formats";
import { useTranslation } from "@/TranslationContext";

// Se espera prop: lottery (array opcional con info de loterías para logos)
export default function DrawResultsTriples({ lottery = [], lotteryName = null, lotteryFolder = null }) {
  const { t, language } = useTranslation();
  // Fecha seleccionada (default hoy, formato YYYY-MM-DD)
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  // Datos obtenidos de la API
  const [lotteries, setLotteries] = useState([]);
  // Tab actual seleccionado (índice)
  const [tabIndex, setTabIndex] = useState(0);
  // Loading y error states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch API by date
  useEffect(() => {
    const fetchResults = async (date) => {
      setLoading(true);
      setError(null);
      try {
        const response = await axios.get(`/triple-lotteries/results?date=${date}`);
        const json = response.data;
        if (json.success) {
          setLotteries(Array.isArray(json.data) ? json.data : []);
          setTabIndex(0); // reset tab when date changes
        } else {
          setError(t('Could not retrieve results.'));
          setLotteries([]);
        }
      } catch (err) {
        setError(t('Server connection error.'));
        setLotteries([]);
      } finally {
        setLoading(false);
      }
    };

    fetchResults(selectedDate);
  }, [selectedDate, t]);

  // Resolver logo
  const getLotteryLogo = (lot) => {
    if (lot.logo) return `/images/logos/${lot.logo}.png`;
    if (Array.isArray(lottery)) {
      const found = lottery.find(
        (x) =>
          (x.name && lot.lottery_name && x.name.trim().toLowerCase() === lot.lottery_name.trim().toLowerCase()) ||
          (x.folder && lot.lottery_name && x.folder.trim().toLowerCase().includes(lot.lottery_name.trim().toLowerCase()))
      );
      if (found && found.folder)
        return `/images/logos/logo_${found.folder}.png`;
    }
    return `/images/logos/logo_lottus.png`;
  };

  // Main view (always show calendar!)
  return (
    <div className="w-full bg-white rounded-xl p-5 border border-gray-200 shadow-sm min-h-[380px]">
      <div className="flex justify-between items-center border-b border-gray-100 pb-3 mb-4 flex-wrap gap-2">
        <h2 className="text-xl font-bold text-blue-800 flex items-center gap-2">
          <span role="img" aria-label="triple">🎰</span> {t("Triple Results")}
        </h2>
        {/* Input para buscar por fecha (siempre mostrar calendario) */}
        <div className="flex items-center gap-3">
          <form
            onSubmit={e => { e.preventDefault(); /* el input de fecha ya está controlado por setSelectedDate */ }}
            className="flex items-center"
          >
            <label className="text-[13px] text-slate-600 font-medium flex items-center">
              {t("Date")}:
              <input
                type="date"
                className="ml-1 p-1 px-2 border border-gray-300 rounded bg-white text-[13px] font-mono"
                value={selectedDate}
                max={new Date().toISOString().split('T')[0]}
                onChange={e => setSelectedDate(e.target.value)}
                style={{ minWidth: 120 }}
              />
            </label>
          </form>
        </div>
      </div>

      {/* UI: loading o error, se muestran debajo del calendario para mantener calendario siempre visible */}
      {loading ? (
        <div className="py-10 text-center text-blue-500 font-semibold">
          <span className="animate-spin mr-2 inline-block">🔄</span>{t("Loading triple results...")}
        </div>
      ) : error ? (
        <div className="py-10 text-center text-red-400 font-semibold">
          {error}
        </div>
      ) : (!Array.isArray(lotteries) || lotteries.length === 0) ? (
        <div className="py-10 text-center text-slate-400 font-semibold">
          {t("No triple results to display.")}
        </div>
      ) : (
        <>
          {/* Tabs múltiples loterías */}
          <div className="flex gap-2 flex-wrap mb-5">
            {lotteries.map((lot, idx) => (
              <button
                key={lot.lottery_name + idx}
                onClick={() => setTabIndex(idx)}
                className={
                  `flex items-center gap-2 px-3 py-1 rounded-md font-semibold text-xs transition-colors border
                  ${idx === tabIndex ? "bg-blue-300 text-white border-blue-400 shadow" : "bg-slate-100 text-slate-700 hover:bg-blue-100 border-slate-200"}`
                }
                type="button"
              >
                {lot.logo || lottery.length > 0 ? (
                  <img
                    src={getImage(lot.logo, 'logo_triples')}
                    alt={lot.lottery_name}
                    className="w-8 h-8 object-contain rounded-full bg-white border border-gray-200"
                    onError={e => {
                      e.target.onerror = null;
                      e.target.style.display = 'none';
                    }}
                  />
                ) : null}
                <span className='truncate max-w-[72px] xl:max-w-[150px] text-xs'>{lot.lottery_name}</span>
              </button>
            ))}
          </div>

          {/* Resultados del tab activo */}
          <div
            className="bg-blue-50 border-2 border-blue-100 rounded-xl p-2 px-4"
          >
            <div className="flex items-center gap-3 mb-4">
              <img
                src={getLotteryLogo(lotteries[tabIndex])}
                className="w-12 h-12 object-contain rounded-full bg-white border border-gray-200"
                alt={lotteries[tabIndex].lottery_name}
                onError={e => { e.target.onerror = null; e.target.style.display = 'none'; }}
              />
              <span className="text-lg font-bold text-blue-900">{lotteries[tabIndex].lottery_name}</span>
            </div>
            {/* Tabla con draws */}
            {Array.isArray(lotteries[tabIndex].draws) && lotteries[tabIndex].draws.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="table-auto w-full bg-white border border-gray-200 rounded-lg shadow-xs mb-2">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 text-xs">
                      <th className="px-2 py-1 text-left rounded-tl-lg">{t("Draw")}</th>
                      <th className="px-2 py-1 text-center">{t("Winning number")}</th>
                      <th className="px-2 py-1 text-center rounded-tr-lg">{t("Winners")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lotteries[tabIndex].draws.map((draw) => (
                      <tr key={draw.id} className="hover:bg-blue-50">
                        <td className="px-2 py-1 text-[13px] font-medium">{draw.draw}</td>
                        <td className="px-2 py-1 text-center text-blue-700 font-extrabold text-[18px] tabular-nums tracking-wider">
                          {draw.winning_number}
                        </td>
                        <td className={`px-2 py-1 text-center`}>
                          {/* Winners */}
                          {draw.winners > 0 && (
                            <span className="text-green-600 text-[18px] font-bold  border-[1px] border-green-300 rounded-md px-2 bg-green-50">
                              {'🏆 ' + formatAmount(draw.winners, language, 2) }
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-8 text-sm text-gray-400 text-center">{t("No draws found for this lottery.")}</div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/*
Listado de traducciones requeridas (clave: inglés, valor: español):

"Triple Results": "Resultados Triples",
"Date": "Fecha",
"Loading triple results...": "Cargando resultados triples...",
"Could not retrieve results.": "No se pudieron obtener los resultados.",
"Server connection error.": "Error de conexión con el servidor.",
"No triple results to display.": "No hay resultados de triples para mostrar.",
"Draw": "Sorteo",
"Winning number": "Número Ganador",
"Winners": "Ganadores",
"No draws found for this lottery.": "No se encontraron sorteos para esta lotería."
*/
