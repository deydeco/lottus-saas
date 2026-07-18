import React, { useState, useEffect } from 'react';
import { useTranslation } from "../../TranslationContext";
import { BarChart3, AlertCircle, History, ChevronDown, ChevronUp } from 'lucide-react';
import { fixNumber } from "@/Utils/Formats";

// Tab component (con logo por cada lotería)
const Tabs = ({ tabs, selected, setSelected, baseUrl, fallbackFolder }) => (
  <div className="flex gap-1 mb-6 flex-wrap">
    {tabs.map((tab, idx) => (
      <button
        key={tab.value}
        onClick={() => setSelected(tab.value)}
        className={`flex items-center gap-2 px-3 py-1 rounded-md font-semibold text-xs ${selected === tab.value ? "bg-blue-300 text-white" : "bg-slate-100 text-slate-700 hover:bg-blue-100"}`}
        type="button"
      >
        {tab.logoSrc &&
          <img
            src={tab.logoSrc}
            alt={tab.label}
            className="w-8 h-8 xl:w-12 xl:h-12 2xl:w-6 2xl:h-6 object-contain rounded-full border border-gray-200 bg-white"
            // style={{ minWidth: '1.5rem', minHeight: '1.5rem', maxWidth: '24px', maxHeight: '24px' }}
            onError={e => {
              e.target.onerror = null;
              e.target.style.display = 'none';
            }}
          />
        }
        <span className='hidden 2xl:block truncate 2xl:max-w-[80px] 3xl:max-w-[160px] 4xl:max-w-full'>{tab.label}</span>
      </button>
    ))}
  </div>
);

// Barra circular de progreso reducida para máximo ajuste visual
const CircularProgress = ({ percentage, className = '' }) => {
  const radius = 18; // menor para mantener todo dentro de límites
  const strokeWidth = 4;
  const circumference = 2 * Math.PI * radius;
  const percent = isFinite(percentage) ? Math.max(0, Math.min(percentage, 100)) : 0;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <div className={`relative flex items-center justify-center w-9 h-9 ${className}`}>
      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 44 44">
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="transparent"
          stroke="#f1f5f9"
          strokeWidth={strokeWidth}
        />
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="transparent"
          stroke={percent > 80 ? '#ef4444' : '#3b82f6'}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.5s ease-in-out' }}
        />
      </svg>
      <span className="absolute text-[9px] font-extrabold text-slate-700">{percent}%</span>
    </div>
  );
};

function getPercentage(current, maxReference = 45) {
  if (typeof current !== 'number') current = parseInt(current, 10);
  if (isNaN(current) || current < 0) return 0;
  let pct = Math.round((current * 100) / maxReference);
  return pct > 100 ? 100 : pct;
}

export default function DelayAnalytics({ dataDelay, dataLottery }) {
  const { t } = useTranslation();

  // Base URL para imágenes
  let baseUrl;
  try {
    baseUrl = new URL('../../../img/', import.meta.url).href;
  } catch {
    baseUrl = '/img/lottoactivo';
  }
  const fallbackFolder = 'logo_lottus';

  // Hooks
  const [expandedLotteries, setExpandedLotteries] = useState({});
  // selectedTab se inicializa cuando hay dataDelay (info del primer tab)
  const [selectedTab, setSelectedTab] = useState(null);

  // Actualiza el selectedTab si a dataDelay llega y no está seleccionado
  useEffect(() => {
    if (Array.isArray(dataDelay) && dataDelay.length > 0) {
      setSelectedTab(String(dataDelay[0].lottery_id));
    }
  }, [dataDelay]);

  const selectLottery = React.useCallback((id) => {
    if (!Array.isArray(dataLottery)) return null;
    return dataLottery.find((l) => l.id === id || String(l.id) === String(id)) || null;
  }, [dataLottery]);

  const toggleExpand = (lotteryId) => {
    setExpandedLotteries((prev) => ({
      ...prev,
      [lotteryId]: !prev[lotteryId],
    }));
  };

  if (!Array.isArray(dataDelay) || dataDelay.length === 0) {
    return (
      <div className="w-full bg-[#f4f6fa] rounded-xl p-5 border border-gray-200 shadow-sm text-center text-gray-500">
        {t('No delay data available')}
      </div>
    );
  }

  // Cada tab representa una lotería, label con el nombre correspondiente y logo
  const tabs = dataDelay.map((l) => {
    // Busca folder del dataLottery para el logo
    let folder = fallbackFolder;
    if (Array.isArray(dataLottery)) {
      const lotto = dataLottery.find((lot) => lot.id === l.lottery_id || String(lot.id) === String(l.lottery_id));
      if (lotto && lotto.folder) folder = lotto.folder;
    }
    return {
      label: l.lottery_name,
      value: String(l.lottery_id),
      logoSrc: folder ? `${baseUrl}/${folder}/logo_${folder}.png` : `${baseUrl}/${fallbackFolder}.png`
    };
  });

  // Encuentra los datos de la lotería actualmente seleccionada
  const currentDelay = dataDelay.find(
    (l) => String(l.lottery_id) === String(selectedTab)
  );
  const currentLottery = currentDelay ? selectLottery(currentDelay.lottery_id) : null;
  const logoFolder = currentLottery && currentLottery.folder ? currentLottery.folder : fallbackFolder;

  return (
    <div className="w-full bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
      {/* Encabezado */}
      <div className="flex justify-between items-center mb-5 pb-3 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-slate-800 text-white rounded-lg">
            <BarChart3 size={16} />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-[#1e293b]">
              {t('Delay Analytics')}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">{t('Animals with the fewest appearances')}</p>
          </div>
        </div>

        <span className="flex items-center gap-1 text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-1 rounded-md border border-slate-300 uppercase tracking-wider">
          <History size={10} /> {t('Live Stats')}
        </span>
      </div>
      <Tabs tabs={tabs} selected={selectedTab} setSelected={setSelectedTab} baseUrl={baseUrl} fallbackFolder={fallbackFolder} />

      {currentDelay ? (
        <>
          <div className="mb-6">
            {/* Nombre de Lotería */}
            <div className='border-[1px] border-blue-100 rounded-xl  bg-blue-50'>
              <h3 className="text-[24px] font-bold !italic text-blue-900 mb-2 flex items-center rounded-t-xl gap-4 p-2 bg-blue-100 border-b-[4px] border-blue-200">
                <img
                  src={
                    logoFolder
                      ? `${baseUrl}/${logoFolder}/logo_${logoFolder}.png`
                      : `${baseUrl}/${fallbackFolder}.png`
                  }
                  className="w-11 h-11 object-contain rounded-full"
                  style={{ minWidth: '2.75rem', minHeight: '2.75rem', maxWidth: '44px', maxHeight: '44px' }}
                  alt={currentDelay.lottery_name}
                />
                <span className="text-[14px] xl:text-[24px]">{currentDelay.lottery_name}</span>
              </h3>
              {/* Animales/números de esta lotería */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 px-2">
                {(expandedLotteries[currentDelay.lottery_id] ? currentDelay.least_drawn_numbers : currentDelay.least_drawn_numbers.slice(0, 4)).map((item, idx) => {
                  const maxReference = 45;
                  const percentage = getPercentage(item.appearances, maxReference);
                  return (
                    <div
                      key={item.number + item.name}
                      className="bg-white rounded-xl px-3 py-2 border border-gray-200 flex items-center justify-between shadow-2xs hover:border-blue-200 transition-all group min-h-[68px]"
                    >
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        {/* Ajuste avatar: cuadrado, pequeño */}
                        <div className="w-14 h-14 rounded-full bg-slate-50 border border-gray-100 flex items-center justify-center text-xl shadow-3xs group-hover:bg-blue-50/50 transition-colors overflow-hidden shrink-0">
                          <img
                            src={
                              logoFolder
                                ? `${baseUrl}/${logoFolder}/${fixNumber(item.number)}.png`
                                : `${baseUrl}/logo_lottus.png`
                            }
                            className="w-12 h-12 object-contain rounded-full"
                            style={{ minWidth: '3.25rem', minHeight: '3.25rem', maxWidth: '36px', maxHeight: '36px' }}
                            alt={`#${item.number} ${item.name}`}
                          />
                        </div>
                        {/* Métricas, nombre y número */}
                        <div className="flex flex-wrap  min-w-0">
                          <h4 className="font-bold text-xs text-[#0f172a] truncate me-2">
                            <span className="inline-block align-middle text-blue-700 tabular-nums w-[29px]">{`#${item.number}`}</span>
                            <span className="inline-block align-middle ml-1 truncate max-w-[70px] sm:max-w-[100px]">{item.name}</span>
                          </h4>
                          <p className="text-[11px] text-blue-600 font-semibold mt-0.5 me-2 flex items-center gap-1">
                            {t('Appearances')}: <span className="font-bold ml-0.5">{item.appearances}</span>
                          </p>
                          <div className="w-full sm:w-40 bg-green-50 h-1.5 rounded-full mt-1.5 overflow-hidden flex">
                            <div
                              className={`h-full rounded-full ${percentage < 30 ? 'bg-red-500' : percentage < 60 ? 'bg-green-400' : 'bg-blue-500'}`}
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                          <p className="text-[9px] text-gray-400 mt-1">
                            {t('Reference (total draws)')}: {maxReference} {t('draws')}
                          </p>
                        </div>
                      </div>
                      {/* Indicador Circular con número más pequeño */}
                      <div className="flex flex-col items-center gap-0 pl-2">
                        <CircularProgress percentage={percentage} className="bg-white rounded-full" />
                        <span className="text-[8px] text-gray-400 font-medium tracking-tight">{t('Relative Level')}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              {/* Ver más / Ver menos */}
              {currentDelay.least_drawn_numbers.length > 4 && (
                <div className="flex justify-center mt-2">
                  <button
                    className="flex items-center gap-1 text-xs text-blue-700 font-semibold py-1 px-2 rounded hover:bg-blue-50 transition"
                    onClick={() => toggleExpand(currentDelay.lottery_id)}
                  >
                    {expandedLotteries[currentDelay.lottery_id] ? t('See less') : t('See more')}
                    {expandedLotteries[currentDelay.lottery_id] ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="text-center text-gray-400 py-6">{t('No delay data available for this lottery')}</div>
      )}

      {/* Alerta de Sugerencia Técnica */}
      <div className="mt-4 bg-amber-50/60 border border-amber-200 rounded-lg p-3 flex items-start gap-2.5">
        <AlertCircle size={15} className="text-amber-600 mt-0.5 shrink-0" />
        <p className="text-[11px] text-amber-800 leading-relaxed">
          <strong>{t('Data Council')}:</strong> {t('Animals that exceed 80% of their historical delay limit have an exponentially higher probability of appearing in the afternoon/evening draws. Keep an eye on them!')}
        </p>
      </div>
    </div>
  );
}
