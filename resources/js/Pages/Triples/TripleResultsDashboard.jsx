import React, { useState, useEffect } from 'react';
import axios from 'axios';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { getImage } from "@/Utils/GetImages";
import { formatAmount } from "@/Utils/Formats";
import { RefreshCw, BarChart2, BarChart3 } from 'lucide-react';
import { useTranslation } from '@/TranslationContext';

export default function TripleResults() {
  const { t, language } = useTranslation();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // State for date (default today in YYYY-MM-DD)
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  // Filter by lottery name or logo
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch results on mount or when date changes
  useEffect(() => {
    fetchResults(selectedDate);
    // eslint-disable-next-line
  }, [selectedDate]);

  const fetchResults = async (date) => {
    setLoading(true);
    setError(null);

    try {
      const response = await axios.get(`/triple-lotteries/results?date=${date}`);
      const json = response.data;

      if (json.success) {
        setResults(json.data);
      } else {
        setError(t("Could not retrieve results."));
      }
    } catch (err) {
      console.error('Error fetching triple results:', err);
      setError(t("Server connection error."));
    } finally {
      setLoading(false);
    }
  };

  // Filter results on screen (lottery_name or logo)
  const filteredResults = results.filter((group) => {
    const nameMatch = group.lottery_name.toLowerCase().includes(searchTerm.toLowerCase());
    const logoMatch =
      typeof group.logo === 'string'
        ? group.logo.toLowerCase().includes(searchTerm.toLowerCase())
        : false;
    return nameMatch || logoMatch;
  });

  return (
    <AuthenticatedLayout
      className='!bg-white'
      header={
        <h2 className="text-xl font-semibold flex">
          <BarChart3 className="w-6 h-6 text-[#0f2447] me-2" /> <span className="text-xl font-semibold flex text-white sm:text-gray-800" style={{textShadow: '-1px -1px 2px #aaa'}}>{t("Triples results")}</span>
        </h2>
      }
      // Removed bgImage and sizeBgImage props as they are not valid DOM attributes.
    >
    <Head title={t("Triples results")} />
      <div className="min-h-screen p-0 md:p-2 font-sans text-slate-700">

        {/* Main Container Panel (General Card) */}
        <div className="max-w-7xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">

          {/* Top Header (Dashboard Style) */}
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 mb-6 border-b border-slate-100 gap-2">

            {/* Title and Icon */}
            <div className="flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-emerald-600" />
              <h1 className="text-sm font-bold tracking-wider text-slate-600 uppercase">
                {t("Triple Results")}
              </h1>
            </div>

            {/* Filters and Actions */}
            <div className="flex flex-wrap items-center gap-4">

              {/* Search */}
              <input
                type="text"
                placeholder={t("Search lottery...")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-emerald-500 text-slate-600 placeholder-slate-400"
              />

              {/* Date Selector */}
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-emerald-500 text-slate-600"
              />

              {/* Refresh Button with Spinning Icon */}
              <button
                onClick={() => fetchResults(selectedDate)}
                className="p-1.5 text-slate-400 hover:text-emerald-600 transition-colors rounded-md hover:bg-slate-50"
                title={t("Refresh results")}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
              </button>
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-emerald-500 border-t-transparent"></div>
              <span className="ml-3 text-xs text-slate-500 font-medium">{t("Loading results...")}</span>
            </div>
          )}

          {/* Error State */}
          {error && !loading && (
            <div className="bg-red-50 text-red-600 text-xs px-4 py-3 rounded-lg text-center my-6">
              {error || t("Server connection error.")}
            </div>
          )}

          {/* No Data */}
          {!loading && !error && filteredResults.length === 0 && (
            <div className="py-16 text-center">
              <p className="text-slate-400 text-xs">{t("No results found for this search or date")}</p>
            </div>
          )}

          {/* Lotteries Grid (4 columns on large screens) */}
          {!loading && !error && filteredResults.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {filteredResults.map((group) => (
                <div
                  key={group.lottery_name}
                  className="bg-[#fafbfb] rounded-xl p-4 border border-slate-100 flex flex-col justify-between  hover:bg-gray-100"
                >
                  {/* Card Header (Lottery Name and Logo) */}
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                    <div className="flex items-center justify-between w-full gap-2">
                      <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                        {group.lottery_name}
                      </span>
                      {group.logo && (
                          <img
                            src={getImage(group.logo, 'logo_triples')}
                            alt={`Logo ${group.lottery_name}`}
                            className="h-12 w-12 object-contain"
                          />
                      )}
                    </div>
                  </div>

                  {/* Draws List (Rows with Hour and Result) */}
                  <div className="h-[-webkit-fill-available]">
                    {group.draws.map((draw) => (
                      <div
                        key={draw.id}
                        className="flex items-center justify-between text-xs hover:rounded-md border-[0.5px] border-transparent hover:bg-white py-1 px-2 hover:border-cyan-500 hover:border-[0.5px]"
                      >
                        {/* Time */}
                        <span className="text-slate-400 font-medium tracking-tight">
                          {draw.draw}
                        </span>

                        {/* Winners */}
                        {draw.winners > 0 && (
                          <span className="text-green-600 font-bold tracking-tight border-[1px] border-green-300 rounded-md px-2 bg-green-50">
                            {'🏆 ' + formatAmount(draw.winners, language, 2) }
                          </span>
                        )}

                        {/* Result (Winning Number + Sign if applies) */}
                        <div className="flex items-center">
                          <span className="font-semibold text-emerald-600 border-[1px] border-orange-100 rounded-md bg-yellow-50 py-[1px] px-[2px]">
                            {draw.winning_number}
                          </span>
                          {draw.zodiac_sign && (
                            <span className="text-[10px] text-slate-400 uppercase font-normal">
                              ({draw.zodiac_sign})
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </AuthenticatedLayout>
  );
}


// =======================
// Traducciones sugeridas
// =======================
// "Triples results": "Resultados de triples",
// "Triple Results": "Resultados de triples",
// "Search lottery...": "Buscar lotería...",
// "Refresh results": "Actualizar resultados",
// "Loading results...": "Cargando resultados...",
// "Could not retrieve results.": "No se pudieron obtener los resultados.",
// "Server connection error.": "Error de conexión con el servidor.",
// "No results found for this search or date": "No se encontraron resultados para esta búsqueda o fecha"
