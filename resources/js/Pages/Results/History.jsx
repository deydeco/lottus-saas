import React, { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { fixNumber, formatAmount } from "@/Utils/Formats";
import axios from 'axios';
import { useTranslation } from './../../TranslationContext';
import { getImage } from "@/Utils/GetImages";

function History() {
  const { t, language } = useTranslation();
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedLottery, setSelectedLottery] = useState(t("All"));
  const [results, setResults] = useState([]);
  const [listResult, setListResult] = useState([]);
  const [loading, setLoading] = useState(false);

  let baseUrl;
  try {
    baseUrl = new URL('./../../../img/', import.meta.url).href;
  } catch {
    baseUrl = '/img/lottoactivo';
  }

  // Fetch results for the selected date (or today if blank)
  const fetchResults = async (date = "") => {
    setLoading(true);
    let dateToUse = date;
    if (!dateToUse) {
      // Default to today if not set
      const today = new Date();
      dateToUse = today.toISOString().split("T")[0];
      setSelectedDate(dateToUse);
    }
    const apiUrl = `/roullete/animals/results?current_date=${dateToUse}`;
    try {
      const response = await axios.get(apiUrl);
      if (Array.isArray(response.data?.data)) {
        setListResult(response.data.data);
        setResults(response.data.data); // Show all by default on initial load/search
      } else {
        setListResult([]);
        setResults([]);
      }
    } catch (e) {
      setListResult([]);
      setResults([]);
      console.error("Fallo al cargar los datos de los resultados:", e);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchResults(selectedDate); // Autoload with today's date or existing selected date
    // eslint-disable-next-line
  }, []);

  // Get unique lotteries
  // Construye un objeto { folder: lottery }
  const lotteriesSet = listResult.reduce((acc, r) => {
    if (r && r.lottery && r.folder) {
      acc[r.folder] = r.lottery;
    }
    return acc;
  }, {});

  // Usar las claves y valores como se desee, por ejemplo:
  // const LOTTERIES = [t("All"), ...Object.values(lotteriesObj)];

  const LOTTERIES = lotteriesSet;

  const handleSearch = (e) => {
    e.preventDefault();
    // Always filter based on latest listResult
    let filtered = listResult;
    if (selectedDate) {
      filtered = filtered.filter((res) => res.date_draw === selectedDate);
    }
    if (selectedLottery && selectedLottery !== t("All")) {
      filtered = filtered.filter((res) => res.lottery === selectedLottery);
    }
    setResults(filtered);
  };

  // If user selects a date, automatically query for that date
  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
    // Fetch new results for the date, and update dropdowns and table immediately
    fetchResults(e.target.value);
  };

  // If user clicks Buscar, just reload for current selected date
  const handleFetchClick = () => {
    fetchResults(selectedDate);
  };

  // Maneja el click en una pestaña (tab) de lotería
  const handleLotteryTabClick = (lot) => {
    setSelectedLottery(lot);
    let filtered = listResult;
    if (selectedDate) {
      filtered = filtered.filter((res) => res.date_draw === selectedDate);
    }
    if (lot && lot !== t("All")) {
      filtered = filtered.filter((res) => res.lottery === lot);
    }
    setResults(filtered);
  };

  // --- CORRECCIÓN DE TABS: Ahora se usan sólo nombres, siempre visibles y con logo real si existe ---
  return (
    <div className="max-w-full mx-auto p-4">
      {/* <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
        <FontAwesomeIcon icon="list-ul" /> {t('Animal Results History')}
      </h2> */}

      {/* Formulario de Filtros */}
      <form
        className="flex flex-col md:flex-row flex-wrap items-center gap- bg-white rounded-lg shadow-md p-4 mb-6"
        onSubmit={handleSearch}
      >
        {/* Tabs para seleccionar la lotería, SIEMPRE VISIBLES */}
        <div className="flex items-center gap-2 w-full lg:w-auto mb-4 mt-4 md:mt-0">
          <div className="flex flex-row gap-2 flex-wrap w-full justify-start">
            {/* Tab "All" added explicitly */}
            <button
              key="all"
              type="button"
              onClick={() => handleLotteryTabClick(t("All"))}
              className={`
                flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium transition
                ${
                  selectedLottery === t("All")
                    ? "bg-blue-300 text-blue-900 shadow"
                    : "bg-gray-100 text-gray-700 hover:bg-blue-100"
                }
                whitespace-nowrap
                border border-gray-200 hover:border-blue-400
              `}
            >
              <img
                src={getImage('logo_lottus')}
                alt="Logo All"
                className="w-10 h-10 2xl:w-8 lg:h-8 object-contain rounded-full bg-white border"
                style={{ background: "#fff" }}
                loading="lazy"
                onError={e => { e.target.onerror = null; e.target.src = getImage('logo_lottus');}}
              />
              <span className="hidden sm:flex truncate">{t("All")}</span>
            </button>
            {Object.entries(LOTTERIES).map(([key, value]) => (
              <button
                key={key}
                type="button"
                onClick={() => handleLotteryTabClick(value)}
                className={`
                  flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium transition
                  ${
                    selectedLottery === value
                      ? "bg-blue-200 text-sky-800 !shadow !font-bold"
                      : "bg-gray-100 text-gray-700 hover:bg-blue-100"
                  }
                  whitespace-nowrap
                  border border-gray-200 hover:border-blue-400
                `}
              >
                <img
                  src={getImage(`logo_${key}`, key)}
                  alt={`Logo ${value}`}
                  className="w-10 h-10 2xl:w-8 lg:h-8 object-contain rounded-full bg-white border"
                  style={{ background: "#fff" }}
                  loading="lazy"
                  onError={e => { e.target.onerror = null; e.target.src = getImage('logo_lottus');}}
                />
                <span className="hidden sm:flex truncate">{value}</span>
              </button>
            ))}

          </div>
        </div>

        <div className="flex flex-wrap md:flex-nowrap gap-2">
          <div className="flex items-center gap-2 w-[100%] lg:w-auto">
            <FontAwesomeIcon icon="calendar-alt" className="text-gray-500" />
            <input
              type="date"
              className="border rounded px-2 py-1 w-[100%] lg:w-auto"
              value={selectedDate}
              onChange={handleDateChange}
              required
            />
          </div>
          <button
            type="submit"
            className="bg-blue-600 text-white px-4 py-2 rounded flex items-center justify-center gap-2 hover:bg-blue-700 transition w-[100%] lg:w-auto"
          >
            <FontAwesomeIcon icon="search" />
            {t('Search')}
          </button>
          <button
            type="button"
            onClick={handleFetchClick}
            className="bg-gray-400 text-white px-2 py-2 rounded hover:bg-gray-500 transition flex items-center justify-center w-[100%] lg:w-auto"
          >
            <FontAwesomeIcon icon="refresh" className="mr-2" />
            {t('Reload')}
            </button>
          </div>
      </form>

      <div className='text-[12px] w-auto pb-3'>
        {t('Source')}:
        <a href="https://loteriadehoy.com/animalitos/resultados/" title="https://loteriadehoy.com/animalitos/resultados/" target='_blank' className='text-[12px] text-blue-600 me-3 ms-2'>{t('Loteria de hoy')} <FontAwesomeIcon icon="link" /></a>
        | <a href="https://triples.bet/products-results/ruleta-royal-resultados?draw_id=78" title="https://triples.bet/products-results/ruleta-royal-resultados?draw_id=78" target='_blank' className='text-[12px] text-blue-600 ms-3'>{t('Ruleta Royal')} <FontAwesomeIcon icon="link" /></a>
      </div>
      {/* Contenedor de Resultados en Grid de Tarjetas */}
      <div>
        {loading ? (
          <div className="text-center py-8 text-gray-400">{t('Loading')}...</div>
        ) : results.length === 0 ? (
          <div className="text-center py-8 text-gray-400 bg-white rounded-lg shadow p-6">
            No hay resultados {selectedDate && "para la fecha seleccionada"}.
          </div>
        ) : (
          (() => {
            // Obtener el último sorteo (más reciente) por cada lotería
            // Suponemos que res.lottery es el nombre de la lotería y res.hour_draw es tipo "HH:mm:ss"
            // Si hay varios sorteos a la misma hora, se debe mostrar "Nuevo" solamente en el último elemento de ese grupo

            // Construimos un mapa { loteria: {indexDelMasNuevo, sorteoMasNuevo} }
            let latestPerLottery = {};
            results.forEach((res, idx) => {
              const l = res.lottery;
              // Combinamos date_draw + hour_draw como clave de comparación
              // Usamos pad para asegurar orden
              let key = "";
              if(res.date_draw) {
                key = `${res.date_draw} ${res.hour_draw}`;
              } else {
                key = res.hour_draw || '';
              }

              if (
                !latestPerLottery[l] ||
                // Comparamos cadenas tipo "2024-06-24 09:00:00" > "2024-06-24 08:00:00"
                key > latestPerLottery[l].key
              ) {
                latestPerLottery[l] = { index: idx, key: key };
              }
            });

            return (
              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 2xl:grid-cols-7 gap-4">
                {results.map((res, index) => {
                  // Determinar si es el más reciente para su lotería
                  const showBadge =
                    latestPerLottery[res.lottery] &&
                    latestPerLottery[res.lottery].index === index;

                  return (
                    <div
                      key={res.id || index}
                      className={`relative bg-white rounded-2xl p-5 border flex flex-col items-center shadow-sm transition-all duration-200 hover:shadow-md ${
                        showBadge
                          ? "border-emerald-300 ring-1 ring-emerald-300"
                          : "border-gray-200"
                      }`}
                    >
                      {/* Badge NUEVO solo si es el último resultado de la lotería */}
                      {showBadge && (
                        <span className="absolute top-3 left-3 bg-emerald-400 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                          {t("New") || "Nuevo"}
                        </span>
                      )}

                      {/* Imagen del Animal */}
                      <div className="w-24 h-24 mb-3 rounded-full border-2 border-gray-100 flex items-center justify-center overflow-hidden p-1 shadow-inner bg-gray-50">
                        <img
                          src={`${baseUrl}/${res.folder}/${fixNumber(res.number)}.png`}
                          alt={res.animal || res.name}
                          className="w-full h-full object-contain"
                          loading="lazy"
                        />
                      </div>

                      {/* Hora del Sorteo */}
                      <div className="flex items-center gap-1.5 text-gray-400 text-xs mb-3 font-medium">
                        <FontAwesomeIcon icon={["far", "clock"]} className="text-xs" />
                        <span>{res.hour_draw}</span>
                      </div>

                      {/* Número y Nombre del Animal */}
                      <div className="flex items-center justify-center gap-2 bg-gray-50 rounded-lg px-3 py-1.5 mb-3 w-full max-w-[180px]">
                        <span className="text-emerald-500 font-bold text-sm">
                          {fixNumber(res.number)}
                        </span>
                        <span className="text-gray-700 font-bold text-xs tracking-wide uppercase truncate">
                          {res.name}
                        </span>
                      </div>

                      {/* Nombre / Subtítulo de la Lotería */}
                      <span className="text-[11px] text-gray-400 font-medium text-center  w-full">
                        {res.lottery}
                      </span>
                      {res.winners > 0 && (
                        <span className="text-[11px] text-emerald-600 font-medium text-center w-full bg-emerald-50 rounded-lg px-2 py-0.5 mt-1 block">
                          🏆 {t('Winning plays')}: <b>{formatAmount(res.winners, language, '2')}</b>
                        </span>
                      )}

                    </div>
                  );
                })}
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
}

export default History;
