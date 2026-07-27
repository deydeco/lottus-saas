import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { getImage } from "@/Utils/GetImages";
import { RefreshCw, BarChart2 } from 'lucide-react'; // Iconos similares a los de la imagen

export default function TripleResults() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Estado para la fecha (por defecto hoy en formato YYYY-MM-DD)
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  // Filtro de búsqueda por nombre de lotería o logo
  const [searchTerm, setSearchTerm] = useState('');

  // Cargar resultados al montar o al cambiar la fecha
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
        setError('No se pudieron obtener los resultados.');
      }
    } catch (err) {
      console.error('Error fetching triple results:', err);
      setError('Error de conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  // Filtrar resultados en pantalla según el buscador
  // Ahora filtramos usando tanto lottery_name como logo
  const filteredResults = results.filter((group) => {
    const nameMatch = group.lottery_name.toLowerCase().includes(searchTerm.toLowerCase());
    const logoMatch =
      typeof group.logo === 'string'
        ? group.logo.toLowerCase().includes(searchTerm.toLowerCase())
        : false;
    return nameMatch || logoMatch;
  });

  return (
    <div className="min-h-screen p-0 md:p-2 font-sans text-slate-700">

      {/* Panel Contenedor Principal (Tarjeta General) */}
      <div className="max-w-7xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">

        {/* Encabezado Superior (Estilo Dashboard) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 mb-6 border-b border-slate-100 gap-2">

          {/* Título e Icono */}
          <div className="flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-emerald-600" />
            <h1 className="text-sm font-bold tracking-wider text-slate-600 uppercase">
              Resultados de Triples
            </h1>
          </div>

          {/* Filtros y Acciones */}
          <div className="flex flex-wrap items-center gap-4">

            {/* Buscador */}
            <input
              type="text"
              placeholder="Buscar lotería..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-emerald-500 text-slate-600 placeholder-slate-400"
            />

            {/* Selector de Fecha */}
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-emerald-500 text-slate-600"
            />

            {/* Botón Refrescar con Icono Giratorio */}
            <button
              onClick={() => fetchResults(selectedDate)}
              className="p-1.5 text-slate-400 hover:text-emerald-600 transition-colors rounded-md hover:bg-slate-50"
              title="Refrescar resultados"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* Estado de Carga */}
        {loading && (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-emerald-500 border-t-transparent"></div>
            <span className="ml-3 text-xs text-slate-500 font-medium">Cargando resultados...</span>
          </div>
        )}

        {/* Estado de Error */}
        {error && !loading && (
          <div className="bg-red-50 text-red-600 text-xs px-4 py-3 rounded-lg text-center my-6">
            {error}
          </div>
        )}

        {/* Si no hay datos */}
        {!loading && !error && filteredResults.length === 0 && (
          <div className="py-16 text-center">
            <p className="text-slate-400 text-xs">No hay resultados registrados para esta búsqueda o fecha.</p>
          </div>
        )}

        {/* Grid de Loterías (4 columnas en pantallas grandes como la imagen) */}
        {!loading && !error && filteredResults.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {filteredResults.map((group) => (
              <div
                key={group.lottery_name}
                className="bg-[#fafbfb] rounded-xl p-4 border border-slate-100 flex flex-col justify-between  hover:bg-gray-100"
              >
                {/* Cabecera del Card (Nombre de Lotería y Logo) */}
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

                {/* Lista de Sorteos (Filas con Hora y Resultado) */}
                <div className="">
                  {group.draws.map((draw) => (
                    <div
                      key={draw.id}
                      className="flex items-center justify-between text-xs hover:rounded-md hover:bg-white py-1"
                    >
                      {/* Hora */}
                      <span className="text-slate-400 font-medium tracking-tight">
                        {draw.draw}
                      </span>

                      {/* Resultado (Número Ganador + Signo si aplica) */}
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
  );
}
