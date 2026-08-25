import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Clock, CheckCircle2, XCircle, Search } from 'lucide-react';
import { useTranslation } from "@/TranslationContext";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { formatAmount, formatDate } from "@/Utils/Formats";
import { getImage } from '@/Utils/GetImages';
import NavLink from '@/Components/NavLink';
import ViewTicket from "@/Utils/ViewTicket";

// Adaptado para mostrar jugadas del día utilizando una API
export default function TodayBets({ typePlay = "simple"}) {
  const { t, language } = useTranslation();
  const [bets, setBets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [myTicket, setMyTicket] = useState('');
  const [typeTicket, setTypeTicket] = useState('');

  const showTicket = (id) => {
    setMyTicket(null);
    setTypeTicket(null);
    setTimeout(() => {
      setMyTicket(id);
    }, 10); // Un pequeño delay para garantizar remount
  };

  // Cargar jugadas del día desde API
  useEffect(() => {
    // Cambia '/api/today-bets' por la ruta que tú adaptes en tu backend
    const fetchBets = async () => {
      setLoading(true);
      try {
        const response = await axios.get('/today-bets');
        // Puedes ajustar la estructura según tu API
        setBets(response?.data?.data || []);
      } catch (error) {
        setNotify({
          status: true,
          type: 'error',
          title: t('Error'),
          message: error?.message || 'Error loading bets'
        });
        CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 5000);
      }
      setLoading(false);
    };

    fetchBets();
    // eslint-disable-next-line
  }, []);


  // Calcular totales de apuesta y premios
  const totalAmount = bets.reduce((acc, bet) => acc + (Number(bet.amount) || 0), 0);
  const totalPrize = bets.reduce((acc, bet) => acc + (Number(bet.prize) || 0), 0);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'won':
      case 1:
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
      case 3:
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-green-600 text-white border border-slate-200">
            <CheckCircle2 size={14} /> {t('Winner / pending')}
          </span>
        );
      case 'pending':
      case 0:
      default:
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-600 border border-amber-200 animate-pulse">
            <Clock size={14} /> {t('Pending')}
          </span>
        );
    }
  };

  return (
    <div className="w-full bg-[#F9FAFB] p-2 flex flex-col max-h-[100dvh]">

      <ViewTicket ticket={myTicket} typePlay={typeTicket} />

      {/* Contenedor con Scroll de las tarjetas de apuestas */}
      <div className="flex-1 overflow-y-auto px-2 space-y-3 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent max-w-full">
        {loading && (
          <div className="flex justify-center items-center w-full py-6">
            <span className="text-gray-400">{t('Loading')}...</span>
          </div>
        )}
        {!loading && bets
          .filter(bet => {
            // Verificar si existe bet.details[0] y comparar typePlay con su type
            if (bet.details && bet.details[0] && bet.details[0].type && typePlay) {
              return bet.details[0].type === typePlay;
            }
            return false;
          })
          .map((bet) => (
            <div
              key={String(bet.id) + '-' + String(bet.serial)}
              className="bg-white rounded-lg p-3.5 border border-gray-100 shadow-xs flex flex-1  sm:flex-wrap sm:justify-between items-start sm:items-center gap-4 transition-all duration-200 hover:border-blue-200 hover:shadow-sm w-full max-w-full overflow-x-auto"
            >
              {/* Detalle Izquierdo: Icono y Nombre del Animalito */}
              <div className="flex justify-between items-center gap-3.5 w-full min-w-0">
                <div className="min-w-0 justify-between flex flex-1 flex-col">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">

                    <div className="flex w-full items-center justify-between">
                      <div className="font-bold text-base text-[#0f172a] truncate">
                        #{bet.serial}
                      </div>
                      {/* Acciones y Estado Derecho */}
                      <div className="flex sm:flex-col items-end justify-between sm:justify-center w-full sm:w-auto gap-2 border-t sm:border-t-0 pt-2 sm:pt-0 border-gray-50 min-w-[96px] sm:min-w-0">
                        {getStatusBadge(
                          bet.status === 1
                            ? 'won'
                            : bet.status === 0
                            ? 'pending'
                            : bet.status === 3
                            ? 'winner-pending'
                            : 'finalized'
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] text-gray-400 font-medium px-1.5 py-0.5 bg-gray-50 rounded border border-gray-100 truncate">
                      {bet.lottery}
                    </span>

                    <span
                      key={`multi_play_${bet.id}_${bet.serial}`}
                      className='bg-blue-50 border-[1px] border-blue-100 px-1 rounded-lg text-blue-500 text-[10px] truncate'
                    >
                      {bet?.draws && bet.draws.length > 1 && (
                        <span>{ t('Multiple play') }</span>
                      )}
                    </span>

                  </div>

                  <div className="rounded-sm flex place-items-center justify-between text-2xl shadow-xs min-h-[3rem]">
                    <img
                      src={
                        bet.folder
                          ? getImage(`logo_${bet.folder}`, `${bet.folder}`)
                          : getImage('lottoactivo', 'lottoactivo')
                      }
                      className="w-12 h-12 object-contain rounded-full"
                      style={{ minWidth: '3rem', minHeight: '3rem', maxWidth: '36px', maxHeight: '36px' }}
                      alt={bet.lottery || 'lottoactivo'}
                    />
                    <div className='justify-end'>
                      <p className="text-xs text-gray-500 mt-0.5 truncate">
                        {t('Amount')}: <span className="font-semibold text-gray-700">{formatAmount(bet.amount, language)}</span>
                      </p>
                      <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                        {bet.prize > 0 && (
                          <>
                            {bet.status ? t('Prize') : t('Potential Prize')}: <span className={bet.status === 1 ? 'text-emerald-600 font-bold' : 'text-black font-bold'}>
                              {formatAmount(bet.prize, language)}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    className="flex w-fit border-[1px] border-white text-[11px] text-gray-400 hover:text-blue-400 px-1 rounded-lg mt-1"
                    onClick={() => showTicket(bet.serial)}
                  >
                    <FontAwesomeIcon icon="list" className="me-2" />
                    <span>{t('View ticket')}</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        }

        {!loading && bets.length === 0 && (
          <div className='mt-8 grid place-items-center w-full'>
            <FontAwesomeIcon icon="warning" className='flex text-4xl text-yellow-400' />
            <span className="flex text-center text-gray-400 py-4">{t('No bets to show')}.</span>
            {/* <NavLink
              href={route('room')}
              active={route().current('room')}
            >
              <button className="mt-8 w-fit flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-white bg-blue-50 hover:bg-blue-600 border border-blue-100 hover:border-blue-600 px-3 py-1.5 rounded-md transition-all duration-200 shadow-2xs">
                {t('I want to place a bet')}
              </button>
            </NavLink> */}
          </div>
        )}
      </div>

      <div className="mt-4 pr-6 justify-between">
        {/* Solo mostrar resumen si hay apuestas filtradas */}
        {(() => {
          // Filtrar apuestas por typePlay
          const filteredBets = bets.filter(
            bet => Array.isArray(bet.details) && bet.details.some(detail => detail.type === typePlay)
          );


          if (filteredBets.length === 0) {
            // Si no hay apuestas filtradas, no mostrar los totales
            return null;
          }

          // Calcular totales filtrados
          const totalAmountFiltered = filteredBets.reduce((acc, bet) => acc + (parseFloat(bet.amount) || 0), 0);
          const totalPrizeFiltered = filteredBets.reduce((acc, bet) => acc + (bet.status === 1 ? (parseFloat(bet.prize) || 0) : 0), 0);

          return (
            <div className='text-xs text-end gap-2 items-center'>
              <div className='text-gray-600 font-bold'>
                {t('Total bet')}: <span className='text-blue-600'>{formatAmount(totalAmountFiltered, language)}</span>
              </div>
              <div className='text-gray-600 font-bold'>
                {t('Winning tickets')}: <span className='text-green-600'>{formatAmount(totalPrizeFiltered, language)}</span>
              </div>
              <div className='text-gray-600 font-bold'>
                {t('Balance')}: <span className={totalAmountFiltered - totalPrizeFiltered > 0 ? 'text-green-600' : 'text-red-600'}>
                  {formatAmount(totalAmountFiltered - totalPrizeFiltered, language)}
                </span>
              </div>
            </div>
          );
        })()}
        <NavLink
          href={route('plays')}
          active={route().current('plays')}
        >
          <button className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-white hover:bg-gray-50 border border-gray-100 px-3 py-1.5 rounded-lg shadow-3xs transition-all">
            <Search size={12} /> {t('View full history')}
          </button>
        </NavLink>
      </div>
    </div>
  );
}
