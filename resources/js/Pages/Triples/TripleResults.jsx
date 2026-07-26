import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function TripleResults() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Estado para la fecha (por defecto hoy en formato YYYY-MM-DD)
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  // Filtro de búsqueda por nombre de lotería en cliente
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
      // Ajusta la URL según la IP/Dominio de tu API Laravel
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
  const filteredResults = results.filter((group) =>
    group.lottery_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 bg-slate-50 min-h-screen text-slate-800">

      {/* Encabezado Principal */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Resultados de Triples</h1>
          <p className="text-sm text-slate-500">Consulta los números ganadores y signos por fecha</p>
        </div>

        {/* Panel de Controles: Fecha + Filtro */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Campo de Fecha */}
          <div className="flex flex-col">
            <label htmlFor="date-picker" className="text-xs font-semibold text-slate-500 mb-1">
              Seleccionar Fecha:
            </label>
            <input
              id="date-picker"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          {/* Campo de Búsqueda */}
          <div className="flex flex-col">
            <label htmlFor="search-input" className="text-xs font-semibold text-slate-500 mb-1">
              Buscar Lotería:
            </label>
            <input
              id="search-input"
              type="text"
              placeholder="Ej: Chance, Táchira..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          {/* Botón Refrescar */}
          <button
            onClick={() => fetchResults(selectedDate)}
            className="mt-5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
          >
            Refrescar
          </button>
        </div>
      </div>

      {/* Estado de Carga */}
      {loading && (
        <div className="flex justify-center items-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-500 border-t-transparent"></div>
          <span className="ml-3 text-slate-600 font-medium">Cargando resultados...</span>
        </div>
      )}

      {/* Estado de Error */}
      {error && !loading && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-center my-6">
          {error}
        </div>
      )}

      {/* Si no hay datos */}
      {!loading && !error && filteredResults.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center my-6">
          <p className="text-slate-500 text-lg">No se encontraron resultados para esta fecha o búsqueda.</p>
        </div>
      )}

      <div className='contents h-[100dvh] overfow-auto'>
        {/* Grid de Tarjetas de Loterías */}
        {!loading && !error && filteredResults.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredResults.map((group) => (
              <div
                key={group.lottery_name}
                className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow"
              >
                {/* Título de la Lotería */}
                <div className="bg-slate-800 text-white px-4 py-3 font-semibold text-base flex justify-between items-center">
                  <span>{group.lottery_name}</span>
                  <span className="text-xs font-normal text-slate-300 bg-slate-700 px-2 py-0.5 rounded">
                    {group.draws.length} sorteo(s)
                  </span>
                </div>

                {/* Lista / Tabla de Sorteos */}
                <div className="divide-y divide-slate-100">
                  {group.draws.map((draw) => (
                    <div key={draw.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      {/* Hora del sorteo */}
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-600 rounded-md">
                          {draw.draw_time}
                        </span>
                      </div>

                      {/* Número Ganador y Signo */}
                      <div className="flex items-center gap-3">
                        <span className="text-xl font-bold tracking-wider text-slate-900 bg-amber-50 text-amber-900 px-3 py-1 rounded-lg border border-amber-200">
                          {draw.winning_number}
                        </span>

                        {/* Mostrar Badge de Signo Zodiacal solo si existe */}
                        {draw.zodiac_sign && (
                          <span className="text-xs font-medium px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md">
                            {draw.zodiac_sign}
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
