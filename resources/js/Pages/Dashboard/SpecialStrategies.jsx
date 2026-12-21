import React, { useMemo, useState } from 'react';
import { Target, TrendingUp } from 'lucide-react';
import { useTranslation } from "@/TranslationContext";
import NavLink from '@/Components/NavLink';
import { fixNumber } from "@/Utils/Formats";

// Leyenda por nivel de certidumbre/probabilidad según escala 0-100
function getLevel(prob, t) {
  if (prob >= 70) return t('High certainty');
  if (prob >= 50) return t('Moderate');
  if (prob >= 30) return t('Frequent');
  if (prob >= 15) return t('Possible');
  return t('Low');
}

// Componente interno para renderizar el Medidor Semicircular (Gauge) usando SVG
const SemiCircleGauge = ({ value }) => {
  // El valor ahora va de 0 a 100 (porcentaje)
  const percent = Math.max(0, Math.min(Math.round(value), 100));
  const radius = 40;
  const strokeWidth = 10;
  const normalizedRadius = radius - strokeWidth / 2;
  const circumference = normalizedRadius * Math.PI;
  const progressCircumference = circumference;
  const progressOffset = progressCircumference - (percent / 100) * progressCircumference;

  return (
    <div className="relative flex flex-col items-center justify-center w-24 h-12 overflow-hidden">
      <svg width="80" height="44" viewBox="0 0 80 44" className="block">
        {/* Fondo semicircular */}
        <path
          d="M 10 40 A 30 30 0 0 1 70 40"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        {/* Barra de progreso */}
        <path
          d="M 10 40 A 30 30 0 0 1 70 40"
          fill="none"
          stroke="#2563eb"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${progressCircumference} ${progressCircumference}`}
          strokeDashoffset={progressOffset}
          style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
        />
      </svg>
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-center">
        <span className="text-base font-black text-[#0f172a]">{Number(value).toFixed(1)}</span>
        <span className="text-xs font-medium text-gray-400 ml-0.5 align-middle">%</span>
      </div>
    </div>
  );
};

export default function SpecialStrategies({ dataStrategies = [], lottery }) {
  // Obtener folder de cada lotería según ID, como en DrawResults.jsx
  const { t, language } = useTranslation();
  let baseUrl;
  try {
    baseUrl = new URL('../../../img/', import.meta.url).href;
  } catch {
    baseUrl = '/img/lottoactivo';
  }
  // Mapa de id de lotería a folder
  const LOTTO_ID_TO_FOLDER = useMemo(() => {
    if (!Array.isArray(lottery)) return {};
    const map = {};
    lottery.forEach((lot) => {
      if (lot && lot.id && lot.folder) {
        map[lot.id] = lot.folder;
      }
    });
    return map;
  }, [lottery]);

  // Normalizar y agrupar por lotto_id, cada grupo ordenado de mayor a menor probabilidad
  const groupedStrategies = useMemo(() => {
    if (!Array.isArray(dataStrategies)) return {};

    // Detectar escala
    const needsScaling_01 = dataStrategies.some(
      d => typeof d.probability === 'number' && d.probability > 0 && d.probability <= 1
    );
    const needsScaling_10 =
      !needsScaling_01 &&
      dataStrategies.some(
        d =>
          typeof d.probability === 'number' &&
          d.probability > 1 &&
          d.probability <= 10
      );

    // Normalizar
    const normalized = dataStrategies.map(d => {
      let prob = Number(d.probability);
      if (needsScaling_01) prob = prob * 100;
      else if (needsScaling_10) prob = prob * 10;
      return { ...d, probability: prob };
    });

    // Agrupar por lotto_id
    const groups = {};
    normalized.forEach(d => {
      const key = d.lotto_id;
      if (!groups[key]) groups[key] = [];
      groups[key].push(d);
    });

    // Ordenar cada grupo por probabilidad descendente
    Object.keys(groups).forEach(key => {
      groups[key].sort((a, b) => b.probability - a.probability);
    });

    // Devuelve un objeto { [lotto_id]: [estrategias ordenadas...] }
    return groups;
  }, [dataStrategies]);

  // Para obtener el src de imagen del animal
  function getAnimalImgSrc(data) {
    const folder = LOTTO_ID_TO_FOLDER[data.lotto_id];
    const imgNum = fixNumber(String(data.number));
    if (folder) {
      return `${baseUrl}/${folder}/${imgNum}.png`;
    }
    return `${baseUrl}/${imgNum}.png`;
  }

  // Para obtener el src de logo de la lotería
  function getLottoLogoImgSrc(data) {
    const folder = LOTTO_ID_TO_FOLDER[data.lotto_id];
    if (folder) {
      // logo_${folder}.png
      return `${baseUrl}/${folder}/logo_${folder}.png`;
    }
    // fallback?
    return null;
  }

  // Componente de tarjeta de estrategia individual
  function StrategyCard({ data }) {

    const folder = LOTTO_ID_TO_FOLDER[data.lotto_id];
    const lottoLogo = getLottoLogoImgSrc(data);
    return (
      <div
        key={data.number + data.name}
        className="bg-white rounded-xl p-2 min-w-[160px] xs:w-full 4xl:w-full border border-gray-100 flex flex-col items-center justify-between shadow-2xs hover:border-blue-200 hover:shadow-xs transition-all group"
      >
        {/* Cabecera de la Tarjeta del Animalito */}
        <div className="flex flex-col items-center gap-3 w-full pb-2 border-b border-gray-50">
          {/* Imagenes: Animalito y Lotería */}
          <div className="relative flex flex-col items-center justify-center">
            {/* Imagen del animalito según folder */}
            <div className="w-24 h-24 rounded-full bg-slate-50 border border-gray-100 flex items-center justify-center text-xl shadow-3xs group-hover:bg-blue-50/50 transition-colors overflow-hidden relative">
              <img
                src={getAnimalImgSrc(data)}
                alt={`Animal ${data.number} - ${data.name}`}
                className="w-24 h-24 object-contain rounded-full opacity-80"
                style={{
                  position: 'absolute',
                  zIndex: 1,
                }}
                onError={e => {
                  e.target.onerror = null;
                  e.target.style.display = 'none';
                }}
              />
            </div>
            {/* Imagen del logo de la lotería */}
            {lottoLogo && (
              <img
                src={lottoLogo}
                alt={`Logo Lotería ${folder}`}
                className="w-10 h-10 object-contain rounded-full border border-gray-200 bg-white shadow-md absolute -bottom-[14px] -right-6 -translate-x-2"
                style={{ zIndex: 2 }}
                onError={e => {
                  e.target.onerror = null;
                  e.target.style.display = 'none';
                }}
              />
            )}
          </div>
          <div className="mt-2 text-center">
            <h4 className="font-bold text-sm text-[#0f172a]">
              #{data.number} - {data.name
                ? data.name.charAt(0) + data.name.slice(1).toLowerCase()
                : ''}
            </h4>
            <span className="text-[10px] text-blue-600 font-semibold bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
              {getLevel(data.probability, t)}
            </span>
          </div>
        </div>
        {/* Medidor Central */}
        <div className="my-3 flex justify-center items-center w-full">
          <SemiCircleGauge value={data.probability} />
        </div>
      </div>
    )
  }

  // Obtener arreglo de tabs de loterías
  const lottoTabs = useMemo(() => {
    if (!lottery || !Array.isArray(lottery)) return [];
    // Solo mostrar tabs para las loterías que tengan datos disponibles
    return lottery.filter(lot => groupedStrategies[lot.id] && groupedStrategies[lot.id].length > 0);
  }, [lottery, groupedStrategies]);

  // Estado para tab activa (id de lotería)
  const [activeTab, setActiveTab] = useState(
    lottoTabs.length > 0 ? String(lottoTabs[0].id) : ""
  );

  // Si cambia lista de lotteries/tabs, actualizar tab activa si ya no existe
  React.useEffect(() => {
    if (lottoTabs.length === 0) return;
    if (!lottoTabs.find(lot => String(lot.id) === String(activeTab))) {
      setActiveTab(String(lottoTabs[0].id));
    }
  }, [lottoTabs, activeTab]);

  // Modulo principal
  return (
    <div className="w-full bg-[#fff] rounded-xl p-5 border border-gray-200 shadow-sm">
      {/* Encabezado de la Sección */}
      <div className="flex justify-between items-center mb-5 pb-3 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-blue-600 text-white rounded-lg">
            <Target size={16} />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-[#1e293b]">
              {t('Special Strategies')}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">{t('Probability Algorithms for Upcoming Draws')}</p>
          </div>
        </div>
      </div>

      {/* Tabs de Loterías */}
      <div className="mb-5 border-b border-blue-100">
        <div className="flex flex-wrap gap-1 items-end">
          {lottoTabs.length > 0 ? (
            lottoTabs.map(lot => {
              const isActive = String(lot.id) === String(activeTab);
              const folder = LOTTO_ID_TO_FOLDER[lot.id];
              const logoSrc = folder ? `${baseUrl}/${folder}/logo_${folder}.png` : null;
              return (
                <button
                  key={lot.id}
                  className={`flex items-center gap-2 bg-white border rounded-t-md px-2 py-2 text-xs font-semibold shadow-xs transition
                    ${isActive
                      ? 'border-blue-400 border-b-0 text-blue-600 z-10 bg-blue-800'
                      : 'border-gray-200 !bg-gray-100 text-gray-500 hover:text-blue-700 hover:border-blue-100'
                    }`}
                  onClick={() => setActiveTab(String(lot.id))}
                  style={{ marginBottom: isActive ? '-1px' : 0 }}
                >
                  {logoSrc && (
                    <img
                      src={logoSrc}
                      alt={lot.name}
                      className="w-8 h-8 sm:w-10 sm:h-10  object-contain rounded-full border border-gray-200 bg-white"
                      onError={e => {
                        e.target.onerror = null;
                        e.target.style.display = 'none';
                      }}
                    />
                  )}
                  <span className="truncate hidden xl:block xl:max-w-[120px]  2xl:max-w-[300px] ">{lot.name}</span>
                </button>
              );
            })
          ) : (
            <span className="text-gray-400 text-xs">{t('No lotteries available')}</span>
          )}
        </div>
      </div>

      {/* Grilla de Números para la lotería activa */}
      <div className="h-auto overflow-auto ">
        {activeTab && groupedStrategies[activeTab] && groupedStrategies[activeTab].length > 0 ? (
          (() => {
            // nombre/folder de la loteria:
            const folder = LOTTO_ID_TO_FOLDER[activeTab];
            const logoSrc = folder ? `${baseUrl}/${folder}/logo_${folder}.png` : null;
            const lottoDetails = Array.isArray(lottery) ? lottery.find(lot => String(lot.id) === String(activeTab)) : null;
            const strategies = groupedStrategies[activeTab];
            return (
              <div key={activeTab} className="mb-8">
                <div className="flex items-center flex-wrap gap-3 mb-2 justify-between">
                  <div className="flex items-center">
                    {logoSrc && (
                      <img
                        src={logoSrc}
                        alt={lottoDetails?.name || `Lotería ${folder}`}
                        className="w-10 h-10 object-contain rounded-full border border-gray-200 bg-white shadow-2xs"
                        onError={e => {
                          e.target.onerror = null;
                          e.target.style.display = 'none';
                        }}
                      />
                    )}
                    <span className="ms-2 text-md font-bold text-blue-800">{lottoDetails?.name || `Lotería ${folder || activeTab}`}</span>
                  </div>
                  {/* Botón de Acción / Jugada Rápida */}
                  <NavLink
                    href={route('room')}
                    active={route().current('room')}
                  >
                    {/* <button className="w-full mt-1 flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3 py-2 rounded-lg transition-all shadow-2xs hover:shadow-xs">
                      <TrendingUp size={13} />
                      {t('Bet on these data')}
                    </button> */}
                  </NavLink>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5 4xl:grid-cols-6 gap-6 overflow-auto place-items-center">
                  {strategies.map(data => (
                    <StrategyCard key={data.number + data.name + data.lotto_id} data={data} />
                  ))}
                </div>
              </div>
            );
          })()
        ) : (
          <div className="md:col-span-3 text-center text-gray-400 text-sm py-8">
            {t('No special strategy data currently available')}.
          </div>
        )}
      </div>
      {/* Leyenda Técnica al pie del módulo */}
      <div className="mt-3.5 flex justify-center items-center gap-4 text-[10px] text-gray-400 font-medium">
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 bg-blue-600 rounded-full"></span> {t('Historical Popularity')}
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 bg-gray-300 rounded-full"></span> {t('Closing Frequency')}
        </div>
      </div>
    </div>
  );
}
