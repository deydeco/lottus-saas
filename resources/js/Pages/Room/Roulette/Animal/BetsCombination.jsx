import React, { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import Tooltip from '@/Components/Tooltip/Tooltip';
import Alert from '@/Components/Alert';
import Processing from '@/Components/Processing';
import ViewTicket from "@/Utils/ViewTicket";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../../../TranslationContext';
import { handlePrintDirect } from '@/Utils/PrintTicket';
import axios from 'axios';
import { usePage } from '@inertiajs/react';

export default function BetsCombination({ onReloadCallBet, bets, draws, accountPlays, betsAmountMin, totalAmount }) {
  let operator = null;
  if (Array.isArray(bets) && bets.length > 0 && Array.isArray(bets[0][1]) && bets[0][1].length > 0) {
    operator = bets[0][1][0]?.operator_id;
  }
  const user = usePage().props.auth.user;
  const { t } = useTranslation();
  const [notify, setNotify] = useState({});
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [accodion, setAccodion] = useState([]);
  const [betActive, setBetActive] = useState(false);
  const [betActiveBtnAll, setBetActiveBtnAll] = useState(false);
  const [myTicket, setMyTicket] = useState('');
  const [typeTicket, setTypeTicket] = useState('');
  const [pendingLottoId, setPendingLottoId] = useState(''); // Nuevo state opcional para pasar lottoId entre padres/hijo

  // Ahora showTicketTemp acepta opcionalmente un lottoId para guardar y lo pasa a ViewTicket
  const showTicketTemp = (lottoId = '') => {
    setMyTicket(null);
    setTypeTicket(null);
    setPendingLottoId(lottoId || '');
    setTimeout(() => {
      setMyTicket(operator);
      setTypeTicket('betsCombination');
      setPendingLottoId(lottoId || '');
    }, 10);
  };

  // Mostrar solo los últimos 6 registros de draws
  const drawsToShow = Array.isArray(draws) ? draws.slice(-6) : [];

  // Obtener el total de registros por lotto_id para cada lotería
  let countsByLottery = {};
  if (Array.isArray(bets)) {
    bets.forEach(([lotteryName, betItems]) => {
      const lottoId = betItems[0]?.lotto_id;
      let count = 0;
      if (Array.isArray(betItems)) {
        count = betItems.filter(item => item.lotto_id !== undefined).length;
      }
      countsByLottery[lottoId] = {
        lottoId,
        lotteryName,
        count // solo la cantidad, no un objeto
      };
    });
  }

  const totalPlays = Object.keys(countsByLottery).length * drawsToShow.length;
  const sumCurrentPlays = Object.keys(accountPlays).length;

  useEffect(() => {
    setBetActiveBtnAll(sumCurrentPlays === totalPlays);
  }, [sumCurrentPlays, totalPlays]);

  const checkBetActive = (bets) => {
    if (Array.isArray(bets) && bets.length > 0) {
      setBetActive(bets.some((betEntry) => Array.isArray(betEntry[1]) && betEntry[1].length > 0));
    } else {
      setBetActive(false);
    }
  };

  useEffect(() => {
    checkBetActive(bets);
  }, [bets]);

  const badgeColor = (color) => {
    const colors = {
      'green': 'bg-green-50 border-green-600 border-[2px]',
      'red': 'bg-red-100 border-red-600 border-[2px]',
      'black': 'bg-gray-200 border-gray-600 border-[2px]',
    };
    return colors[color];
  };

  const getBorderColor = (animalColor) => {
    const color = animalColor ? animalColor.trim().toLowerCase() : 'default';
    switch (color) {
      case 'red': return 'border-red-400';
      case 'black': return 'border-gray-400';
      case 'green': return 'border-green-400';
      default: return 'border-gray-400';
    }
  };

  let baseUrl;
  try {
    baseUrl = new URL('../../../../../img/', import.meta.url).href;
  } catch {
    baseUrl = '/img/lottoactivo';
  }

  // Cambiar saveBets a useCallback para estabilidad si se pasa como prop
  // Recibe opcionalmente un lottoId (por si quieres soportar apostar por lotería desde el modal)
  const saveBets = useCallback(async (lottoId = '') => {
    const apiUrl = `/roullete/save-bet-combination`;
    try {
      setProcessing(true);
      const response = await axios.post(apiUrl, { lottoId });

      if (response.data.success) {
        setNotify({
          status: true,
          type: 'success',
          title: 'Successful bet',
          message: response.data.message,
        });
        handlePrintDirect(response.data.ticketsPrint, user.id);
        onReloadCallBet();
        window.dispatchEvent(new Event('update-balance'));
      } else {
        setNotify({
          status: true,
          type: 'error',
          title: 'Bet failed',
          message: response.data.message,
        });
      }
    } catch (e) {
      console.error("Fallo al cargar los datos de animales:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar la lista de animales. ${errorMessage}`);
    } finally {
      setProcessing(false);
      setTimeout(() => {
        setNotify({ status: false });
        setError(null);
      }, 8000);
    }
  }, [onReloadCallBet]);

  // Remove one or all bets
  const removeNumber = async (bet, typeRemove = 0) => {
    const apiUrl = `/roullete/remove-number-combination`;
    try {
      setProcessing(true);
      const response = await axios.post(apiUrl, { betId: bet.id, number: bet.number, name: bet.name, type: typeRemove });
      if (response.data.success) {
        setNotify({
          status: true,
          type: 'success',
          title: 'Successful bet',
          message: response.data.message,
        });
        onReloadCallBet();
      } else {
        setNotify({
          status: true,
          type: 'error',
          title: 'Bet failed',
          message: response.data.message,
        });
      }
    } catch (e) {
      console.error("Fallo al cargar los datos de animales:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar la lista de animales. ${errorMessage}`);
    } finally {
      setProcessing(false);
      setTimeout(() => {
        setNotify({ status: false });
        setError(null);
      }, 8000);
    }
  };

  // remove all lottery selected
  const removeNumberLottery = async (id) => {
    const apiUrl = `/roullete/remove-lottery-all-combination/${id}`;
    try {
      setProcessing(true);
      const response = await axios.delete(apiUrl);
      if (response.data.success) {
        setNotify({
          status: true,
          type: 'success',
          title: 'Successful bet',
          message: response.data.message,
        });
        onReloadCallBet();
      } else {
        setNotify({
          status: true,
          type: 'error',
          title: 'Bet failed',
          message: response.data.message,
        });
      }
    } catch (e) {
      console.error("Fallo al cargar los datos", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar la lista de animales. ${errorMessage}`);
    } finally {
      setProcessing(false);
      setTimeout(() => {
        setNotify({ status: false });
        setError(null);
      }, 8000);
    }
  };

  // Defensive: Handle loading state
  if (!Array.isArray(bets)) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <p className="text-md font-semibold text-gray-600 animate-pulse">
          <FontAwesomeIcon icon="spinner" className='animate-spin-slow' />
          {t("Loading data")}
        </p>
      </div>
    );
  }

  let total = 0;
  const betsContent = bets && bets.length > 0
    ? bets.map(([lotteryName, betItems]) => {
        // Subtotal for this lottery section
        const subtotal = (Array.isArray(betItems) ? betItems : []).reduce(
          (acc, betItem) => acc + parseFloat(betItem.amount || 0), 0
        );
        total += subtotal;
      return (
        Array.isArray(betItems) && betItems.length > 0 ? (
          <div key={lotteryName} className={`bg-white p-2 rounded-xl shadow-lg border border-gray-100`}>
            <h4 className="text-md font-semibold text-gray-700 mb-4 pb-2 px-2 border-b truncate">
              {lotteryName}

              <FontAwesomeIcon
                onClick={() =>
                  setAccodion(prev => ({
                    ...prev,
                    [lotteryName]: !prev[lotteryName]
                  }))
                }
                icon={accodion[lotteryName] ? 'chevron-up' : 'chevron-down'}
                className="float-right flex place-items-center cursor-pointer"
              />
            </h4>
            <div className={`space-y-1 ${!accodion[lotteryName] ? '' : 'hidden'}`}>
              {(Array.isArray(betItems) ? betItems : []).map((betItem, index) => (
                <div
                  key={`bet-${betItem.id || 'no-id'}-${betItem.draw_id || 'no-draw'}-${betItem.lotto_id || 'no-lotto'}-${betItem.number || 'no-number'}-${index}`}
                  className={`cursor-pointer px-2 py-3 w-full items-center flex justify-between
                    bg-gray-50 rounded-xl shadow-sm transition duration-300 hover:shadow-md
                    transform hover:scale-[1.01] border-l-4 ${getBorderColor(betItem.animal_color)}`}
                >
                  {/* Número de Apuesta (Badge) */}
                  <span className={`text-sm font-bold w-[32px] h-[32px] !p-0 text-white badge ${badgeColor(betItem.animal_color)}`}>
                    <div className='rounded-full w-[32px] flex place-items-center'>
                      <span className='absolute top-0 left-0 bg-white text-black rounded-full text-[12px] border-2 !z-10'>
                        {betItem.number}
                      </span>
                      <img src={`${baseUrl}/${betItem.lottery_folder}/${betItem.number}.png`} className='rounded-full' alt={betItem.number} />
                    </div>
                  </span>

                  {/* Nombre del Animal/Número */}
                  <span className='flex-grow text-center font-semibold text-gray-800 text-xs'>
                    {betItem.name}
                  </span>

                  {/* Hora del Sorteo */}
                  <span className='text-xs text-gray-600 flex items-center' role="button">
                    <FontAwesomeIcon icon="clock-rotate-left" className='pe-1 text-blue-500' />
                    {betItem.draw}
                  </span>
                  <FontAwesomeIcon
                    icon="trash"
                    className='px-1 text-red-500'
                    onClick={() => removeNumber(betItem)}
                  />
                </div>
              ))}
            </div>
            <div className='flex justify-between text-sm mt-2'>
              <div className='bg-gray-100 border-[1px] border-gray-300 rounded-md py-1 px-2 w-[96px] flex justify-between items-center'>
                <Tooltip content={t(`Remove lottery`)} className="place-right">
                  <FontAwesomeIcon icon="trash" className='cursor-pointer text-gray-400 hover:text-red-600' onClick={() => removeNumberLottery(betItems[0].lotto_id)}/>
                </Tooltip>
                <span className='ps-2 font-bold text-gray-300'>|</span>
                <span className='ps-2 font-bold '>Nº</span>
                <span className='font-bold text-blue-600'>{ betItems.length }</span>
              </div>
              <button
                disabled={(sumCurrentPlays < drawsToShow.length) || (totalAmount < betsAmountMin)}
                onClick={() => showTicketTemp(betItems[0].lotto_id)}
                accessKey='*'
                title={t("Press Alt and the asterisk (*) key to activate (Alt + *)")}
                className={`float-end ${(sumCurrentPlays < drawsToShow.length) || (totalAmount < betsAmountMin) ? 'bg-gray-400' : 'bg-green-800'} rounded-lg px-2 text-green-100`}>
                <FontAwesomeIcon icon="plus-circle" /> {t('Bet')}
              </button>
            </div>
          </div>
        ) : (
            <div key={lotteryName} className="justify-items-center text-center text-gray-500 mt-[10vh]">
              <FontAwesomeIcon icon="frown" className='text-[48px] text-blue-300 ' />
              <div className='mt-4 w-[90%] bg-white p-4 rounded-lg border-[2px] border-gray-200'>
                {t("There are no registered bets for this lottery.")}
              </div>
            </div>
        ))
      })
    : null;

  // Handler para el hijo, que permite que ViewTicket ejecute saveBets y además (opcionalmente) cierre el ticket
  // OnChildSaveBets previously did not expose props or context error,
  // the stacktrace suggests that props is referenced in ViewTicket onClick handler, maybe by mistake.
  // To ensure correct context here, do NOT reference 'props', only the expected lottoId arg or fallbacks.

  const onChildSaveBets = useCallback(
    (lottoId = '') => {
      // Only reference component state, not any 'props' that don't exist
      // Just call saveBets with the correct id (from param or fallback to pendingLottoId)
      saveBets(lottoId || pendingLottoId);
      // If modal needs to close on save, it could clear myTicket/typeTicket here.
      // setMyTicket(null);
      // setTypeTicket(null);
    },
    [saveBets, pendingLottoId]
  );

  return (
    <div className="p-4">

      {notify.status && (
        <Alert className="mb-4 fixed z-50 top-[5%] right-[5%] shadow-lg shadow-gray-400" typeTitle={notify.type} title={notify.title}>
          {t(notify.message)}
        </Alert>
      )}
      {error && (
        <Alert className="mb-4 fixed z-50 top-[10%] right-[5%] shadow-lg shadow-red-200" typeTitle="error" title="Error">
          {t(error)}
        </Alert>
      )}

      {/* Ahora ViewTicket recibe la función para que el hijo la dispare */}
      <ViewTicket
        ticket={myTicket}
        typePlay={typeTicket}
        saveBets={onChildSaveBets}
        pendingLottoId={pendingLottoId}
      />

      <div className="mx-auto max-w-full">
        <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
          <div className="text-gray-900">
            <div className="bg-green-100 shadow-xl sm:rounded-b-lg p-3 mt-0">
              <Processing show={processing} className="" context={`${t('Processing')}...`} classContext='font-bold' />
              <h2 className="text-xl font-bold mb-4 border-b pb-2 text-green-950 flex justify-between ">
                <div className='flex flex-col text-center w-[100%]'>{t("Place bet")}
                  <div className='flex gap-2 text-center justify-center w-auto'>
                    <button
                      disabled={!betActive}
                      onClick={() => removeNumber({}, 1)}
                      className={`flex items-center justify-between ${!betActive ? 'bg-gray-400' : 'bg-red-800'} text-green-100 rounded-md px-2 py-0.5 w-[auto] hover:opacity-80`}>
                      <FontAwesomeIcon icon="trash" className='text-[16px]' />
                      <span className='ms-1 text-[12px] text-nowrap'>{t("Remove All")}</span>
                    </button>
                    <button
                      disabled={!betActiveBtnAll || !betActive || (totalAmount < betsAmountMin)}
                      onClick={() => showTicketTemp()}
                      className={`flex items-center justify-between ${!betActiveBtnAll || !betActive || (totalAmount < betsAmountMin) ? 'bg-gray-400' : 'bg-green-800'}  text-green-100 rounded-md px-2 py-0.5 w-[auto] hover:opacity-80`}>
                      <FontAwesomeIcon icon="plus-circle" className='text-[16px]' />
                      <span className='ms-1 text-[12px]'>{t("Bet it all")}</span>
                    </button>
                  </div>
                </div>
              </h2>
              <div className='overflow-x-hidden overflow-y-auto min-h-[54vh] max-h-[56vh]'>
                <div className="grid grid-cols-1 gap-2 min-h-[92.5%] lg:px-auto px-auto content-start">
                  {Array.isArray(bets) && bets.length > 0 ? (
                    betsContent
                  ) : (
                      <div className="justify-items-center text-center text-gray-500 mt-[10vh]">
                        <FontAwesomeIcon icon="frown" className='text-[48px] text-blue-300 ' />
                        <div className='mt-4 w-[90%] bg-white p-4 rounded-lg border-[2px] border-gray-200'>
                          {t("There are no registered bets for this lottery.")}
                        </div>
                      </div>
                  )}
                </div>
                <div className='p-2 bg-gray-50 fixed bottom-0 left-0 hidden justify-end w-full'>
                  <span className='pe-2 font-bold '>Total</span>
                  <span className='pe-[64px] font-bold text-lg text-green-600'>${total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

BetsCombination.propTypes = {
  onReloadCallBet: PropTypes.func.isRequired,
  bets: PropTypes.arrayOf(
    PropTypes.array
  ),
  draws: PropTypes.arrayOf(
    PropTypes.array
  ),
  accountPlays: PropTypes.oneOfType([
    PropTypes.array,
    PropTypes.object,
  ]),
  betsAmountMin: PropTypes.number,
  totalAmount: PropTypes.number,
};
