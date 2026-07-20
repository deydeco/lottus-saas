import React, { useState, useEffect, useMemo } from 'react';
import { BarChart3, TrendingUp, Eye, ShieldAlert, RefreshCw } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { useTranslation } from '@/TranslationContext';
import axios from 'axios';

export default function Monitor() {
  const { t } = useTranslation();

  // State for available lotteries
  const [lotteries, setLotteries] = useState([]);
  // State for selected lottery filter
  const [selectedLottery, setSelectedLottery] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('hoy'); // hoy | semana

  // States for API data loading
  const [animalsData, setAnimalsData] = useState([]);
  const [summaryData, setSummaryData] = useState({ totalLotteryAmount: 0, averageTicket: 0, lotteryName: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Helper to homogenize lottery properties
  function normalizeLotteries(apiLotteries) {
    return Array.isArray(apiLotteries)
      ? apiLotteries.map(lot => ({
          id: lot.id,
          name: lot.name || '',
        }))
      : [];
  }

  // Helper for normalizing animalitos
  function normalizeAnimalitos(apiAnimals) {
    return Array.isArray(apiAnimals)
      ? apiAnimals.map(animal => ({
          number: animal.numero,
          name: animal.nombre,
          currentAmount: animal.montoActual,
          tickets: animal.tickets,
          maxQuota: animal.cupoMaximo,
        }))
      : [];
  }

  // 1. Backend request via useEffect controlled by filters
  useEffect(() => {
    const fetchMonitoringData = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await axios.get('/monitor/data', {
          params: {
            lotto_id: selectedLottery,
            periodo: selectedPeriod,
          }
        });

        if (response.data.success) {
          // Normalizar datos de animalitos según estructura API
          const incomingAnimals = normalizeAnimalitos(response.data.data);

          setAnimalsData(incomingAnimals);

          // Notar: los campos meta pueden usar nombres distintos dependiendo de la API
          setSummaryData({
            totalLotteryAmount: response.data.meta?.montoTotalLoteria ?? 0,
            averageTicket: response.data.meta?.ticketPromedio ?? 0,
            lotteryName: response.data.meta?.loteriaNombre ?? '',
          });

          if (Array.isArray(response.data.loterias)) {
            const normalized = normalizeLotteries(response.data.loterias);
            setLotteries(normalized);
            // Assign selected lottery if not yet set
            if (selectedLottery === null && normalized.length > 0) {
              setSelectedLottery(normalized[0].id);
            }
          }
        } else {
          setAnimalsData([]);
        }
      } catch (err) {
        setAnimalsData([]);
        setError("No se pudieron cargar los datos de monitoreo.");
      } finally {
        setLoading(false);
      }
    };

    // Execute only if a lottery is selected, or lotteries not yet set
    if (selectedLottery !== null) {
      fetchMonitoringData();
    } else {
      // First fetch to get lotteries only
      const fetchOnlyLotteries = async () => {
        setLoading(true);
        setError(null);
        try {
          const response = await axios.get('/monitor/data', {
            params: {
              periodo: selectedPeriod
            }
          });
          if (response.data.success && Array.isArray(response.data.loterias)) {
            const normalized = normalizeLotteries(response.data.loterias);
            setLotteries(normalized);
            if (normalized.length > 0) {
              setSelectedLottery(normalized[0].id);
            }
          }
        } catch (err) {
          setError("No se pudieron cargar los datos de monitoreo.");
        } finally {
          setLoading(false);
        }
      };
      fetchOnlyLotteries();
    }
  }, [selectedLottery, selectedPeriod]);

  // Ordenar animales por recaudación descendente para graficar correctamente
  const orderedAnimals = useMemo(() => {
    if (!Array.isArray(animalsData)) return [];
    return [...animalsData].sort((a, b) => (b.currentAmount || 0) - (a.currentAmount || 0));
  }, [animalsData]);

  // Obtener el valor máximo para escalar la barra
  const maxAmountValue = useMemo(() => {
    if (!orderedAnimals.length) return 1;
    return Math.max(...orderedAnimals.map(a => a.currentAmount || 0));
  }, [orderedAnimals]);

  const formatBs = (val) =>
    new Intl.NumberFormat('es-VE', {
      style: 'currency',
      currency: 'VES',
    })
      .format(val)
      .replace('VES', 'Bs.');

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
        </h2>
      }
    >
      <Head title={t("Monitor")} />
      <div className="p-6 bg-gray-50 min-h-screen font-sans text-slate-800">

        {/* Header and Indicators */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 pb-4 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-bold text-[#0f2447] flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#0f2447]" /> Monitoreo en Tiempo Real: Números Más Jugados
            </h2>
            <p className="text-xs text-gray-500">Visualiza los límites de riesgo y el volumen acumulado por cada animalito.</p>
          </div>

          {/* Control Filters */}
          <div className="flex flex-wrap gap-2 mt-3 md:mt-0">
            <div className="flex items-center bg-white border border-gray-200 rounded-lg p-1 shadow-sm">
              <button
                onClick={() => setSelectedPeriod('hoy')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${selectedPeriod === 'hoy' ? 'bg-[#0f2447] text-white' : 'text-gray-600 hover:bg-gray-100'}`}
              >
                Hoy
              </button>
              <button
                onClick={() => setSelectedPeriod('semana')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${selectedPeriod === 'semana' ? 'bg-[#0f2447] text-white' : 'text-gray-600 hover:bg-gray-100'}`}
              >
                Esta Semana
              </button>
            </div>

            <select
              value={selectedLottery || ''}
              onChange={(e) => setSelectedLottery(Number(e.target.value))}
              className="border border-gray-200 rounded-lg p-2 text-xs font-semibold bg-white shadow-sm focus:outline-none"
              disabled={!lotteries.length}
            >
              {lotteries.length === 0 ? (
                <option value="">Cargando Loterías...</option>
              ) : (
                <>
                  <option value="">Seleccione una Lotería</option>
                  {lotteries.map((lot) => (
                    <option key={lot.id} value={lot.id}>
                      {lot.name}
                    </option>
                  ))}
                </>
              )}
            </select>

          </div>
        </div>

        {/* Loading and Error Status Container */}
        {loading && (
          <div className="flex items-center justify-center p-12 bg-white rounded-xl border border-gray-200 shadow-sm mb-6">
            <RefreshCw className="w-6 h-6 text-[#0f2447] animate-spin mr-2" />
            <span className="text-sm font-medium text-gray-500">Sincronizando apuestas con la base de datos...</span>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm mb-6">
            {error}
          </div>
        )}

        {/* Dashboard Layout */}
        {!loading && !error && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

            {/* CHART PANEL (Takes 3 columns) */}
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm lg:col-span-3 space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm text-[#0f2447] uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-600" /> Gráfico de Demanda por Animalito ({summaryData.lotteryName})
                </h3>
                <span className="text-xs text-gray-400">Ordenado por mayor recaudación</span>
              </div>

              {/* Structured Horizontal Bar Chart */}
              <div className="space-y-4">
                {orderedAnimals.length > 0 ? (
                  orderedAnimals.map((animal, index) => {
                    const barPercentage =
                      maxAmountValue > 0 ? ((animal.currentAmount || 0) / maxAmountValue) * 100 : 0;
                    const riskPercentage =
                      animal.maxQuota > 0 ? ((animal.currentAmount || 0) / animal.maxQuota) * 100 : 0;
                    const isCritical = riskPercentage >= 85;

                    return (
                      <div key={animal.number} className="space-y-1">
                        {/* Identification Data Row */}
                        <div className="flex justify-between items-center text-xs">
                          <div className="flex items-center gap-2">
                            <span className="w-5 text-gray-400 font-bold text-center">#{index + 1}</span>
                            <div className="bg-gray-100 px-2 py-0.5 font-mono font-bold rounded text-gray-700">
                              {animal.number}
                            </div>
                            <span className="font-bold text-slate-900">{animal.name}</span>

                            {isCritical && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-red-50 text-red-600 font-medium text-[10px] border border-red-200 animate-pulse">
                                <ShieldAlert className="w-3 h-3" /> Tope Crítico
                              </span>
                            )}
                          </div>
                          <div className="space-x-2">
                            <span className="font-bold text-slate-800">{formatBs(animal.currentAmount)}</span>
                            <span className="text-gray-400 text-[11px]">(Cupo: {Math.round(riskPercentage)}%)</span>
                          </div>
                        </div>

                        {/* Visual Bar Container */}
                        <div className="w-full bg-gray-100 h-6 rounded-md overflow-hidden relative shadow-inner">
                          <div
                            style={{ width: `${barPercentage}%` }}
                            className={`h-full transition-all duration-500 rounded-r-md ${
                              isCritical
                                ? 'bg-gradient-to-r from-red-500 to-rose-600'
                                : 'bg-gradient-to-r from-[#0f2447] to-blue-800'
                            }`}
                          />
                          {/* Green accent line indicating inner progress */}
                          <div
                            style={{ width: `${barPercentage}%` }}
                            className="absolute top-0 h-1 bg-emerald-500 opacity-60"
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-center text-sm text-gray-400 py-8">No se registraron apuestas en el rango seleccionado.</p>
                )}
              </div>
            </div>

            {/* LATERAL COMPONENT: RISK SUMMARY AND TOTALS */}
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
                <h4 className="font-bold text-xs uppercase tracking-wider text-gray-400">Resumen Financiero</h4>

                <div>
                  <span className="text-xs text-gray-500">Monto Total del Período</span>
                  <h3 className="text-lg font-bold text-[#0f2447] mt-0.5">{formatBs(summaryData.totalLotteryAmount)}</h3>
                </div>

                <div className="pt-3 border-t border-gray-100">
                  <span className="text-xs text-gray-500">Promedio por Animalito</span>
                  <p className="text-sm font-semibold text-slate-700 mt-0.5">{formatBs(summaryData.averageTicket)}</p>
                </div>
              </div>

              <div className="bg-gradient-to-br from-[#0f2447] to-[#173566] text-white p-5 rounded-xl shadow-md space-y-3">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-emerald-400" />
                  <h4 className="font-bold text-xs uppercase tracking-wider text-gray-200">Análisis de Alertas</h4>
                </div>
                <p className="text-xs text-gray-300 leading-relaxed">
                  El sistema monitoriza el cupo asignado por la administración. Cuando un animalito cambie a color <span className="text-red-400 font-bold">Rojo</span>, significa que está cerca de sobrepasar el límite de pérdida permitida para el próximo sorteo.
                </p>
              </div>
            </div>

          </div>
        )}
      </div>
    </AuthenticatedLayout>
  );
}
