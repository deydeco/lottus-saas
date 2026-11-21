import React, { useState, useMemo, useEffect } from 'react';
import { Clock, Search } from 'lucide-react';
import NavLink from '@/Components/NavLink';
import { useTranslation } from "@/TranslationContext";
import { fixNumber, formatAmount } from "@/Utils/Formats";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
// Formatear hora de 24h a 12h AM/PM
function formatHour(hourStr) {
  if (!hourStr) return '';
  const [hour, minute] = hourStr.split(':');
  const date = new Date();
  date.setHours(Number(hour));
  date.setMinutes(Number(minute));
  const options = { hour: "2-digit", minute: "2-digit", hour12: true };
  return date.toLocaleTimeString('es-VE', options);
}

export default function DrawResults({ data, lottery, lotteryName, lotteryFolder }) {

  const { t, language } = useTranslation();

  let baseUrl;
  try {
    baseUrl = new URL('../../../img/', import.meta.url).href;
  } catch {
    baseUrl = '/img/lottoactivo';
  }
  // Genera un mapa de nombres de loterías a partir del prop `lottery`
  const LOTTERY_NAMES = useMemo(() => {
    if (!Array.isArray(lottery)) return {};
    const names = {};
    lottery.forEach(lot => {
      if (lot && lot.id && lot.name) {
        names[lot.id] = lot.name;
      }
    });
    return names;
  }, [lottery]);

  const selectLottery = (id) => {
    if (!Array.isArray(lottery)) return null;
    return lottery.find((l) => l.id === id) || null;
  };

  // Agrupar resultados por lotería usando los nombres
  const groupedResults = useMemo(() => {

    if (!Array.isArray(data)) return {};
    return data.reduce((acc, draw) => {
      // Combina nombre e id para una clave única, pero preservando el nombre visual
      const lottoName = LOTTERY_NAMES[draw.lotto_id];
      const lottoKey = `${lottoName}`; // clave única con name__id
      if (!acc[lottoKey]) acc[lottoKey] = [];
      acc[lottoKey].push(draw);
      return acc;
    }, {});
  }, [data, LOTTERY_NAMES]);

  const lotteries = Object.keys(groupedResults);
  const [activeTab, setActiveTab] = useState(lotteryName);
  const [folder, setFolder] = useState(lotteryFolder);

  // Fix: avoid error if selectLottery returns null, or .folder is not found
  const activeTabLottery = (lotto, id) => {
    const selected = selectLottery(id);
    setFolder(selected && selected.folder ? selected.folder : '');
    setActiveTab(lotto);
  };

  useEffect(() => {
    if (Array.isArray(lottery) && lottery.length > 0 && lottery[0] && lottery[0].name && lottery[0].id) {
      activeTabLottery(lottery[0].name, lottery[0].id);
    }
  }, [lottery]);


  return (
    <div className="w-full  rounded-xl p-[24px] shadow-sm">

      {/* Encabezado con Selector de Loterías (Tabs) */}
      <div className="block justify-between items-start sm:items-center gap-3 mb-5 pb-3 border-b border-gray-200">
        <div className='text-center'>
          <h2 className="text-xl font-semibold text-[#1e293b] flex items-center justify-center gap-2">
            { t('Draw Results')}
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">{t('Latest official results of the day')}</p>
        </div>

        {/* Botones de Navegación de Loterías */}
        <div className="flex bg-gray-200/70 p-1 rounded-lg w-full sm:w-auto overflow-x-auto gap-1">
          {lotteries.map((lotteryName) => {
            // Buscar la lotería (objeto) cuyo nombre corresponde a 'lotteryName'
            const matchedLotto = Array.isArray(lottery)
              ? lottery.find(lot => LOTTERY_NAMES[lot.id] === lotteryName)
              : null;
            const matchedId = matchedLotto ? matchedLotto.id : null;
            return (
              <button
                key={lotteryName}
                onClick={() => activeTabLottery(lotteryName, matchedId)}
                className={`text-xs w-[100%] font-medium px-3 py-1.5 rounded-md transition-all place-content-center justify-items-center flex-wrap ${
                  activeTab === lotteryName
                    ? 'bg-white text-blue-600 shadow-xs font-semibold'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-white/40'
                }`}
              >
                <img
                    src={
                      folder
                        ? `${baseUrl}/${selectLottery(matchedId).folder}/logo_${selectLottery(matchedId).folder}.png`
                        : `${baseUrl}/${folder}.png`
                    }
                    className="w-14 h-14 object-contain rounded-full"
                />
                <span className="hidden 2xl:flex">{lotteryName}</span>
              </button>
            );
          })}

        </div>
      </div>

      {/* Contenedor de Fichas de Sorteos */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-2">
        {groupedResults[activeTab]?.slice().reverse().map((draw, index) => (
          <div
            key={draw.id}
            className={`bg-gray-50 rounded-xl p-2 border transition-all duration-200 flex items-center justify-between shadow-2xs group hover:shadow-xs ${
              index === 0
                ? 'border-emerald-200 bg-emerald-50/20 ring-1 ring-emerald-100'
                : 'border-gray-200 hover:border-blue-200'
            }`}
          >
            {/* Información del Sorteo e Icono */}
            <div className="bg-white rounded-xl w-full h-full">
              {/* Círculo del Animalito */}
              <div className='flex items-center justify-center'>
                <div className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl border  relative ${
                  index === 0
                    ? 'bg-emerald-100 border-emerald-200 text-emerald-800 scale-105 shadow-2xs'
                    : 'bg-slate-50 border-gray-100 group-hover:bg-blue-50/50'
                  }`}>

                  <img
                    src={
                      folder
                        ? `${baseUrl}/${folder}/${String(fixNumber(draw.number))}.png`
                        : `${baseUrl}/${String(draw.number).padStart(2, '0')}.png`
                    }
                    alt={`Animal ${draw.number} - ${draw.name}`}
                    className="w-14 h-14 object-contain rounded-full"
                  />

                </div>
              </div>
              {/* Hora y Detalle */}
              <div className='relative'>
                {index === 0 && (
                  <span className="text-[9px] bg-emerald-400 text-white font-bold px-0.5 rounded-md uppercase tracking-wide absolute -top-[70px]">
                    { t('New')}
                  </span>
                )}
                <div className="flex justify-center text-gray-400">
                  <Clock size={11} />
                  <span className="ms-2 text-[11px] font-medium">{formatHour(draw.hour_draw || draw.hour)}</span>
                </div>
                <h4 className="font-bold text-center text-sm text-[#0f172a] mt-0.5">
                  <span className={`text-xs font-black px-2.5 py-1 rounded-md tracking-wider ${
                    index === 0
                      ? 'bg-emerald-400 text-white shadow-3xs'
                      : 'bg-slate-100 border-[1px] text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-700'
                  }`}>
                    {draw.number}
                  </span>

                  <span className='text-[12px] ms-1'>
                    {draw.name}
                  </span>
                </h4>
                {draw.winning_tickets_count ? (
                  <div className='bg-green-100 border-[1px] border-green-200 px-1 rounded-md text-[11.5px]  justify-center items-center flex text-green-800 mt-2'>
                    {t('Winners')}: <span className='font-bold'>{formatAmount(draw.winning_tickets_count, language, 2)}</span>
                  </div>
                ): (
                  <div className='py-3'></div>
                )}
                <p className="text-center mt-1 text-[10px] text-gray-400 font-medium">{activeTab}</p>
              </div>
            </div>


          </div>
        ))}
      </div>

      {/* Pie del Módulo */}
      <div className="mt-4 ">
        <div className='text-[12px] grid row-span-1 w-auto float-start'>
          {t('Source')}:

          <a href="https://loteriadehoy.com/animalitos/resultados/" target='_blank' className='text-[12px] text-blue-600'>{t('Loteria de hoy')} <FontAwesomeIcon icon="link" /></a>
          <a href="https://triples.bet/products-results/ruleta-royal-resultados?draw_id=78" target='_blank' className='text-[12px] text-blue-600'>{t('Ruleta Royal')} <FontAwesomeIcon icon="link" /></a>
        </div>
        <div className='flex justify-end'>
        <NavLink
          href={route('results')}
          active={route().current('results')}
        >
          <button className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-white hover:bg-gray-50 border border-gray-100 px-3 py-1.5 rounded-lg shadow-3xs transition-all">
            <Search size={12} /> { t('View full history')}
          </button>
          </NavLink>
          </div>
      </div>

    </div>
  );
}
