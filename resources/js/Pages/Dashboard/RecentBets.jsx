import React, { useState, useRef, useCallback } from 'react';
import { Clock, CheckCircle2, XCircle, Search, Ban } from 'lucide-react';
import { useTranslation } from "@/TranslationContext";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { formatAmount, formatDate } from "@/Utils/Formats";
import NavLink from '@/Components/NavLink';
import ViewTicket from "@/Utils/ViewTicket";

export default function RecentBets({ dataBets, dataLottery }) {
  const { t, language } = useTranslation();
  const [myTicket, setMyTicket] = useState('');
  const [typeTicket, setTypeTicket] = useState('');

  let baseUrl;
  try {
    baseUrl = new URL('../../../img/', import.meta.url).href;
  } catch {
    baseUrl = '/img/lottoactivo';
  }

  const showTicket = (id) => {
    setMyTicket(null);
    setTypeTicket(null);
    setTimeout(() => {
      setMyTicket(id);
    }, 10); // Un pequeño delay para garantizar remount
  };
  // Calcular el monto total de jugada y el monto total de ganancia
  const totalAmount = dataBets.reduce((acc, bet) => acc + (Number(bet.amount) || 0), 0);
  const totalPrize = dataBets.reduce((acc, bet) => acc + (Number(bet.prize) || 0), 0);


  const selectLottery = useCallback((id) => {
    if (!Array.isArray(dataLottery)) return null;
    return dataLottery.find((l) => l.id === id) || null;
  }, [dataLottery]);

  const getStatusBadge = (status) => {

    switch (status) {
      case 'won':
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
            <CheckCircle2 size={14} /> {t('Won')}
          </span>
        );
      case 'finalized':
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-red-100 text-red-300 border border-slate-200">
            <XCircle size={14} /> {t('Finalized')}
          </span>
        );
      case 'winner-pending':
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-green-600 text-white border border-slate-200">
            <CheckCircle2 size={14} /> {t('Winner / pending')}
          </span>
        );
      case 'canceled':
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-600 text-white border border-slate-200">
            <Ban size={14} /> {t('Canceled')}
          </span>
        );
      case 'pending':
      default:
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-600 border border-amber-200 animate-pulse">
            <Clock size={14} /> {t('Pending')}
          </span>
        );
    }
  };

  return (
    <div className="w-full bg-[#f4f6fa] rounded-xl p-5 border border-gray-200 shadow-sm flex flex-col !h-[80dvh]">

      <ViewTicket ticket={myTicket} typePlay={typeTicket} />

      {/* Encabezado */}
      <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-[#1e293b]">
          {t('My latest bets')} <span className='text-blue-600 font-bold'>({t('Little animals')})</span>
        </h2>
        <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded-md border border-gray-100 font-medium">
          {t('Today')}: {formatDate(new Date(), language)}
        </span>
      </div>

      {/* Contenedor con Scroll de las tarjetas de apuestas */}
      <div className="flex-1 overflow-y-auto pr-2 space-y-3 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent max-w-full">
        {dataBets.map((bet) => (
          <div
            key={String(bet.id) + '-' + String(bet.serial)}
            className="bg-white rounded-lg p-3.5 border border-gray-100 shadow-xs flex flex-row items-center gap-4 transition-all duration-200 hover:border-blue-200 hover:shadow-sm overflow-x-auto"
          >
            {/* Imagen a la izquierda, detalles en todo el ancho disponible a la derecha */}
            <div className="flex-shrink-0 rounded-full bg-slate-50 border border-gray-100 flex items-center justify-center text-2xl shadow-xs w-12 h-12 min-w-[3rem] min-h-[3rem] max-w-[36px] max-h-[36px]">
              <img
                src={
                  bet.details && bet.details[0]?.lottery_id && selectLottery(bet.details[0].lottery_id)
                    ? `${baseUrl}/${selectLottery(bet.details[0].lottery_id).folder}/logo_${selectLottery(bet.details[0].lottery_id).folder}.png`
                    : '/img/lottoactivo/lottoactivo.png'
                }
                className="w-12 h-12 object-contain rounded-full"
                style={{ minWidth: '3rem', minHeight: '3rem', maxWidth: '36px', maxHeight: '36px' }}
                alt="lottery-logo"
              />
            </div>
            <div className="flex flex-col flex-1  min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-base text-[#0f172a] truncate">
                  #{bet.serial}
                </h3>
                <span className="text-[10px] text-gray-400 font-medium px-1.5 py-0.5 bg-gray-50 rounded border border-gray-100 truncate">
                  {bet.lottery}
                </span>
                {bet?.draws && bet.draws.length > 1 && (
                  <span
                    key={`multi_play_${bet.id}_${bet.serial}`}
                    className='bg-blue-50 border-[1px] border-blue-100 px-1 rounded-lg text-blue-500 text-[10px] truncate'
                  >
                    {t('Multiple play')}
                  </span>
                )}
              </div>
              <div className="text-xs text-gray-500 mt-0.5 truncate">
                {t('Amount')}: <span className="font-semibold text-gray-700">{formatAmount(bet.amount, language)}</span>
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5 truncate">
                {bet.prize !== 3 && (
                  <>
                    {bet.status ? t('Prize') : t('Potential Prize')}: <span className={bet.status === 1 ? 'text-emerald-600 font-bold' : 'font-medium'}>
                      {formatAmount(bet.prize, language)}
                    </span>
                  </>
                )}
              </div>
              <div className='flex flex-wrap w-full justify-between mt-2'>
                <button
                  className="text-[11px] text-gray-600 hover:text-blue-400 hover:border-blue-200 rounded-lg"
                  onClick={() => showTicket(bet.serial)}
                >
                  <FontAwesomeIcon icon="list" className="me-2" />
                  <span>{t('View ticket')}</span>
                </button>
                <div className="flex sm:flex-col items-end justify-between sm:justify-center w-full sm:w-auto gap-2 border-t sm:border-t-0 pt-2 sm:pt-0 border-gray-50 min-w-[96px] sm:min-w-0">
                  { bet.details[0].type === 'combination' && bet.prize === 3 ? getStatusBadge('finalized') : bet.canceled  ? getStatusBadge('canceled'): getStatusBadge(bet.status === 1 ? 'won' : (bet.status === 0) ? 'pending' : (bet.status === 3) ? 'winner-pending' : 'finalized')}
                </div>
              </div>
            </div>
          </div>
        ))}

        {
          dataBets.length === 0 && (
            <div className='mt-8 grid place-items-center w-full'>
              <FontAwesomeIcon icon="warning" className='flex text-4xl text-yellow-400' />
              <span className="flex text-center text-gray-400 py-4">{t('No bets to show')}.</span>
              <NavLink
                href={route('room')}
                active={route().current('room')}
              >
                <button className="mt-8 w-fit flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-white bg-blue-50 hover:bg-blue-600 border border-blue-100 hover:border-blue-600 px-3 py-1.5 rounded-md transition-all duration-200 shadow-2xs">
                  {t('I want to place a bet')}
                </button>
              </NavLink>
            </div>
          )
        }
      </div>


      {/* Pie del Módulo */}
      <div className="mt-4 flex flex-wrap justify-between">
        <div className='flex text-xs justify-between gap-20 items-center'>
          <span className='text-gray-600 font-bold'>{t('Total bet')}: <span className='text-blue-600'>{ formatAmount(totalAmount)}</span></span>
          <span className='text-gray-600 font-bold'>{t('Winning tickets')}: <span className='text-green-600'>{ formatAmount(totalPrize)}</span></span>
          <span className='text-gray-600 font-bold'>{t('Balance')}: <span className={totalAmount - totalPrize > 0 ? 'text-green-600' : 'text-red-600'}>{ formatAmount(totalAmount - totalPrize)}</span></span>
        </div>
        <NavLink
          href={route('plays')}
          active={route().current('plays')}
        >
          <button className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-white hover:bg-gray-50 border border-gray-100 px-3 py-1.5 rounded-lg shadow-3xs transition-all">
            <Search size={12} /> { t('View full history')}
          </button>
        </NavLink>
      </div>
    </div>
  );
}
