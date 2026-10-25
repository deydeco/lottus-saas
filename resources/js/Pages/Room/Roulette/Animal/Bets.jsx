import React, { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import Tooltip from '@/Components/Tooltip/Tooltip';
import Alert from '@/Components/Alert';
import ModalCustom from '@/Components/ModalCustom';
import Processing from '@/Components/Processing';
import ChangeDrawTime from './Utils/ChangeDrawTime';
import ViewTicket from "@/Utils/ViewTicket";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../../../TranslationContext';
import { formatAmount } from "@/Utils/Formats";
import axios from 'axios';
import { handlePrintDirect } from '@/Utils/PrintTicket';
import { usePage } from '@inertiajs/react';

export default function Bets({ onReloadCallBet, bets }) {
  // Optimized: Safely log operator_id of the first bet, with additional null checks and more informative output
  let operator = null;
  let firstLottoId = null;
  if (Array.isArray(bets) && bets.length > 0 && Array.isArray(bets[0][1]) && bets[0][1].length > 0) {
    operator = bets[0][1][0]?.operator_id;
    firstLottoId = bets[0][1][0]?.lotto_id || null;
  }

  const user = usePage().props.auth.user;
  const { t, language } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [numberToChange, setNumberToChange] = useState([]);
  const [notify, setNotify] = useState({});
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [accodion, setAccodion] = useState([]);
  const [betActive, setBetActive] = useState(false);

  const [myTicket, setMyTicket] = useState('');
  const [typeTicket, setTypeTicket] = useState('');
  const [pendingLottoId, setPendingLottoId] = useState(''); // Nuevo state opcional para pasar lottoId entre padres/hijo

  // Corrige el error "lottoId is not defined", similar a BetsCombination:
  const showTicketTemp = () => {
    // Encuentra el primer lottoId válido de los bets (si existe)
    let resolvedLottoId = null;
    if (Array.isArray(bets) && bets.length > 0) {
      // Busca el primer betItems válido con un lotto_id
      for (let i = 0; i < bets.length; i++) {
        const betItems = bets[i][1];
        if (Array.isArray(betItems) && betItems.length > 0 && betItems[0].lotto_id) {
          resolvedLottoId = betItems[0].lotto_id;
          break;
        }
      }
    }
    setMyTicket(null);
    setTypeTicket(null);
    setPendingLottoId(resolvedLottoId || ''); // Si no hay, ''
    setTimeout(() => {
      setMyTicket(operator);
      setTypeTicket('bets');
      setPendingLottoId(resolvedLottoId || '');
    }, 10);
  };

  // Helper function to open/close modal and set number to change
  const openModalChangeHourDraw = (obj) => {
    setIsModalOpen(true);
    setNumberToChange(obj);
  };
  const closeModal = () => setIsModalOpen(false);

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
  // Utility for badge color
  const badgeColor = (color) => {
    const colors = {
      'green': 'bg-green-50 border-green-600 border-[2px]',
      'red': 'bg-red-100 border-red-600 border-[2px]',
      'black': 'bg-gray-200 border-gray-600 border-[2px]',
    };
    return colors[color];
  };

  // Utility for border color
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

  // Save bets (send bet to API)
  const saveBets = useCallback(async (lottoId = '') => {
    const apiUrl = `/roullete/save-bet`;
    try {
      setProcessing(true);
      const response = await axios.post(apiUrl);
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
    const apiUrl = `/roullete/remove-number`;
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
    const apiUrl = `/roullete/remove-lottery-all/${id}`;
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

  // Compute totals using reduce
  // bets: Array<[lotteryName, betItems]>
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
                  <span className='text-xs text-gray-600 flex items-center' onClick={() => openModalChangeHourDraw(betItem)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') openModalChangeHourDraw(betItem); }}>
                    <FontAwesomeIcon icon="clock-rotate-left" className='pe-1 text-blue-500' />
                    {betItem.draw}
                  </span>

                  {/* Monto Apostado con Tooltip */}
                  <Tooltip content={`${t('Potential profit')}: ${formatAmount((betItem.amount * betItem.lottery_awards).toFixed(2), language)}`} className="place-left">
                    <span className="font-bold text-sm text-green-700 ml-4">
                      {formatAmount(parseFloat(betItem.amount).toFixed(2), language)}
                    </span>
                  </Tooltip>
                  <FontAwesomeIcon
                    icon="trash"
                    className='px-1 text-red-500'
                    onClick={() => removeNumber(betItem)}
                  />
                </div>
              ))}
            </div>
            {/* Optionally show subtotal here (uncomment if needed) */}
            <div className='flex justify-between text-sm mt-2'>
              <div className='bg-gray-100 border-[1px] border-gray-300 rounded-md py-1 px-2 w-[96px] flex justify-between items-center'>
                <Tooltip content={t(`Change the overall amount of the numbers`)} className="place-right" classSize="!w-[186px]">
                  <FontAwesomeIcon icon="refresh" className='cursor-pointer text-gray-400 hover:text-blue-600' />
                </Tooltip>
                <span className='text-gray-300'>|</span>
                <Tooltip content={t(`Remove lottery`)} className="place-right">
                  <FontAwesomeIcon icon="trash" className='cursor-pointer text-gray-400 hover:text-red-600' onClick={() => removeNumberLottery(betItems[0].lotto_id)}/>
                </Tooltip>
              </div>
              <div className='flex items-end'>
                <span className='pe-2 font-bold '>Nº</span>
                <span className='font-bold text-blue-600'>{ betItems.length }</span>
                <span className='text-gray-500 px-2'>|</span>
                <span className='pe-2 font-bold '>Subtotal</span>
                <span className='font-bold text-green-800'>{formatAmount(subtotal.toFixed(2), language)}</span>
              </div>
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

  const onChildSaveBets = useCallback(
    (lottoId = '') => {
      saveBets(lottoId || pendingLottoId);
    },
    [saveBets, pendingLottoId]
  );
  return (
    <div className="p-4">
      <ModalCustom
        className="!p-2 !m-0"
        dialogClassName="sm:!px-4 !px-0"
        titleClassName="!px-4"
        open={isModalOpen}
        onClose={closeModal}
        maxWidth='2xl'
        id="modalHourDraw"
        iconTitle="refresh"
        titleModal={t(`Change the draw time`)}
        showBtnClose="true">
        <ChangeDrawTime
          changeNumber={numberToChange}
          onClose={closeModal}
          onSuccess={onReloadCallBet}
        />
      </ModalCustom>

      <ViewTicket
        ticket={myTicket}
        typePlay={typeTicket}
        saveBets={onChildSaveBets}
        pendingLottoId={pendingLottoId}
      />

      {notify.status && (
        <Alert className="mb-4 fixed z-50 top-[5%] right-[5%] shadow-lg shadow-gray-400" typeTitle={notify.type} title={t(notify.title)}>
          {
            (() => {
              const translationKeys = [
                'Your bet has been successfully generated, under ticket number',
              ];
              const matchingKey = translationKeys.find(key => notify.message && notify.message.startsWith(key));
              if (matchingKey) {
                const variablePart = notify.message.substring(matchingKey.length);
                return (
                  <>
                    {t(matchingKey)}
                    {variablePart}
                  </>
                );
              }
              return t(`${notify.message}`);
            })()
          }
        </Alert>
      )}
      {error && (
        <Alert className="mb-4 fixed z-50 top-[10%] right-[5%] shadow-lg shadow-red-200" typeTitle="error" title="Error">
          {t(error)}
        </Alert>
      )}
      <div className="mx-auto max-w-full">
        <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
          <div className="text-gray-900">
            <div className="bg-green-100 shadow-xl sm:rounded-b-lg p-3 mt-0">
              <Processing show={processing} className="" context={`${t('Processing')}...`} classContext='font-bold' />
              <h2 className="text-xl font-bold mb-4 border-b pb-2 text-green-950 flex justify-between ">
                <div className='flex flex-col text-center w-[100%]'>{t("Place bet")}
                  <div className='flex text-center gap-2 px-4 justify-center'>
                    <button
                      disabled={!betActive}
                      onClick={() => removeNumber({}, 1)}
                      className={`flex items-center justify-between ${!betActive ? 'bg-gray-400' : 'bg-red-800'} text-green-100 rounded-md px-2 py-0.5 w-[auto] hover:opacity-80`}>
                      <FontAwesomeIcon icon="trash" className='text-[16px]' />
                      <span className='ms-1 text-[12px] text-nowrap'>{t("Remove All")}</span>
                    </button>
                    <button
                      disabled={!betActive}
                      onClick={showTicketTemp}
                      accessKey='*'
                      title={t("Press Alt and the asterisk (*) key to activate (Alt + *)")}
                      className={`flex items-center flex-wrap justify-between ${!betActive ? 'bg-gray-400' : 'bg-green-800'}  text-green-100 rounded-md px-2 py-0.5 w-[auto] hover:opacity-80`}>
                      <FontAwesomeIcon icon="plus-circle" className='text-[16px]' />
                      <span className='ms-1 text-[12px]'>{t("Bet")}</span>
                    </button>
                  </div>
                </div>
              </h2>
              <div className='overflow-x-hidden overflow-y-auto h-[74.5vh]'>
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
                <div className='p-2 bg-gray-50 fixed bottom-0 left-0 flex justify-end w-full'>
                  <span className='pe-2 font-bold '>Total</span>
                  <span className='pe-[64px] font-bold text-lg text-green-600'>{formatAmount(total.toFixed(2), language)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

Bets.propTypes = {
  onReloadCallBet: PropTypes.func.isRequired,
  bets: PropTypes.arrayOf(
    PropTypes.array
  )
};
