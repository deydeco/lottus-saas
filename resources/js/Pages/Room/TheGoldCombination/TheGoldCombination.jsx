import React, { useReducer, useEffect, useCallback, useState } from 'react';
import axios from 'axios';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import AnimalCombination from '@/Pages/Room/Roulette/Animal/AnimalCombination';
import DrawsCombination from '@/Pages/Room/Roulette/Animal/DrawsCombination';
import BetsCombination from '@/Pages/Room/Roulette/Animal/BetsCombination';
// import HistoryBets from '@/Pages/Plays/HistoryBets';
import TodayBets from '@/Pages/Plays/TodayBets';
import Section from '@/Components/Section';
import { useDrawsSelection } from './../Actions/useDrawsSelection';
import { useTranslation } from '@/TranslationContext';
import SecondaryButton from '@/Components/SecondaryButton';
import ModalCustom from "@/Components/ModalCustom";
import { getImage  } from "@/Utils/GetImages";
import { route } from 'ziggy-js';

const initialState = {
  bets: [],
  draws: [],
  lottery: [],
  folder: '',
  idLotto: [],
  lotteries: [],
  loading: true,
  error: null,
};

function reducerFn(state, action) {
  switch (action.type) {
    case 'SET_BETS': return { ...state, bets: action.payload };
    case 'SET_DRAWS': return { ...state, draws: action.payload };
    case 'SET_LOTTERY': return { ...state, lottery: action.payload };
    case 'SET_FOLDER': return { ...state, folder: action.payload };
    case 'SET_ID_LOTTO': return { ...state, idLotto: action.payload };
    case 'SET_LOTTERIES': return { ...state, lotteries: action.payload };
    case 'SET_LOADING': return { ...state, loading: action.payload };
    case 'SET_ERROR': return { ...state, error: action.payload };
    default: return state;
  }
}

export default function TheGoldCombination() {
  const user = usePage().props.auth;
  const { t } = useTranslation();
  const [state, dispatch] = useReducer(reducerFn, initialState);
  const { bets, draws, lottery, folder, idLotto, lotteries, loading, error } = state;
  const [listBets, setListBets] = useState([]);
  const [factor, setFactor] = useState(0);
  const [baseBet, setBaseBet] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [accountPlay, setAccountPlay] = useState([]);
  const [accumulatedPrize, setAccumulatedPrize] = useState({});
  const [betsAmountMin, setBetsAmountMin] = useState(0);
  const [tabActive, setTabActive] = useState('plays');
  const [openModalInfo, setOpenModalInfo] = useState(false);
  // Cambia el estado inicial a null para saber si debe ser asignado después
  const [activeLotteryTab, setActiveLotteryTab] = useState(null);

  // Nuevo estado: tab bloqueados si bets tiene apuestas (al menos una)
  const [lotteryTabsLocked, setLotteryTabsLocked] = useState(false);

  const {
    checkedDrawsCombination,
    allCheckedCombination,
    finalSelectionCombination,
    handleCheckAllCombination,
    handleCheckradioChange,
    setCheckedDrawsCombination,
  } = useDrawsSelection(draws);

  const timeDrawsRef = React.useRef();

  // Revisar si se debe bloquear/desbloquear los tabs loteria basandonos en bets
  useEffect(() => {
    let hasBets = false;
    // bets tiene la forma: [[lottery1, [bets...]], [lottery2, [bets...]], ...]
    if (bets && Array.isArray(bets)) {
      for (let i = 0; i < bets.length; i++) {
        if (Array.isArray(bets[i]) && Array.isArray(bets[i][1]) && bets[i][1].length > 0) {
          hasBets = true;
          break;
        }
      }
    }
    setLotteryTabsLocked(hasBets);
  }, [bets]);

  // Para que el tab de la lotería por defecto esté seleccionado visualmente
  useEffect(() => {
    if (
      activeLotteryTab === null &&
      Array.isArray(lotteries) &&
      lotteries.length > 0
    ) {
      const firstActiveLottery = lotteries.find(
        l => l.active === 1 && l.is_blocked === 0
      );
      if (firstActiveLottery) {
        setActiveLotteryTab(firstActiveLottery.id);
      }
    }
  }, [lotteries, activeLotteryTab]);

  const fetchLotteries = async () => {
    const apiUrl = `/roullete/listlottery`;
    try {
      const response = await axios.get(apiUrl);
      const mydata = response.data.filter((loto) => {
          if (loto.is_blocked === 0)
            return loto.id;
        })[0]
      const lottoId = mydata?.id;
      const folderImg = mydata?.folder;
      const lottoName = mydata?.name;

      dispatch({ type: 'SET_FOLDER', payload: folderImg });
      dispatch({ type: 'SET_LOTTERIES', payload: response.data });
      if (lottoId && lottoName) {
          fetchDraws(lottoId, lottoName);
          await fetchBets(lottoId);
      } else {
        dispatch({ type: 'SET_ERROR', payload: `No se encontraron loterías.` });
      }
    } catch (e) {
      console.error("Fallo al cargar los datos de las loterias:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      dispatch({ type: 'SET_ERROR', payload: `Error al cargar la lista de loterias. ${errorMessage}` });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const fetchDraws = async (nLoto, nameLotto, refresh = 0) => {
    if (timeDrawsRef.current) clearTimeout(timeDrawsRef.current);
    dispatch({ type: 'SET_LOTTERY', payload: nameLotto });
    dispatch({ type: 'SET_ID_LOTTO', payload: nLoto });
    const apiUrl = `/roullete/listdraw?type=${nLoto}&refresh=${refresh}`;
    try {
      const response = await axios.get(apiUrl);

      if (refresh !== response.data?.total && (checkedDrawsCombination.length > 0 && finalSelectionCombination.length > 0)) {
        handleCheckAllCombination();
        setCheckedDrawsCombination([]);
        dispatch({ type: 'SET_DRAWS', payload: [] });
        setTabActive('plays');
      }

      dispatch({ type: 'SET_DRAWS', payload: response.data[0] || [] });
      const total = response?.data[0]?.length;
      timeDrawsRef.current = setTimeout(() => {
        fetchDraws(nLoto, nameLotto, total);
        fetchBets(nLoto);
      }, 30000);
    } catch (e) {
      console.error("Fallo al cargar los datos:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      dispatch({ type: 'SET_ERROR', payload: `Error al cargar la lista de sorteos. ${errorMessage}` });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const setFinalSelectionCombination = () => {
    if (Array.isArray(finalSelectionCombination) && finalSelectionCombination.length > 0) {
      if (checkedDrawsCombination.length > 0) {
        handleCheckAllCombination();
        setCheckedDrawsCombination([]);
      }
    }
  };

  const fetchBets = useCallback(async (idLotto = null) => {
    // 1. No limpies el array al inicio para evitar parpadeos innecesarios
    const apiUrl = `/roullete/list-bets-combination-temp?type=${idLotto}`;

    try {
      const response = await axios.get(apiUrl);

      let allBetsAccumulator = []; // Para guardar TODO lo que venga del server
      setFactor(response.data.factor);
      setBaseBet(response.data.base_amount);
      setBetsAmountMin(response.data.bets_amount_min);
      setTotalAmount(response.data.total_bets);
      setAccountPlay(response.data.accumulated_counts);
      setAccumulatedPrize(response.data.accumulated_prize);
      const cleanedData = Object.entries(response.data.plays).map(([lotteryName, betItems]) => {
        const seenIds = new Set();
        const uniqueBetItems = betItems.filter((betItem) => {
          const uniqueKey = `${betItem.id}-${betItem.draw_id}-${betItem.lotto_id}-${betItem.number}`;
          if (seenIds.has(uniqueKey)) return false;
          seenIds.add(uniqueKey);
          return true;
        });

        // 2. Acumulamos las apuestas únicas de esta lotería en nuestro array global
        allBetsAccumulator = [...allBetsAccumulator, ...uniqueBetItems];

        return [lotteryName, uniqueBetItems];
      });

      // 3. Actualizamos una sola vez con toda la data consolidada
      setListBets(allBetsAccumulator);
      setTabActive('plays');
      dispatch({ type: 'SET_BETS', payload: cleanedData });

    } catch (e) {
      console.error("Fallo al cargar apuestas:", e);
      dispatch({ type: 'SET_ERROR', payload: `Error al cargar apuestas.` });
    }
  }, [dispatch]);

  useEffect(() => {
    fetchLotteries();
    return () => {
      if (timeDrawsRef.current) clearTimeout(timeDrawsRef.current);
      setTabActive('plays');
    };
  }, []);

  // Manejar cuando cambia el tab de lottery
  const handleLotteryTabChange = (lottery) => {
    if (lotteryTabsLocked) return; // Bloquea el cambio cuando hay apuestas temporales
    setActiveLotteryTab(lottery.id);
    dispatch({ type: 'SET_FOLDER', payload: lottery.folder });
    fetchDraws(lottery.id, lottery.name);
    setFinalSelectionCombination();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <p className="text-xl font-semibold text-gray-600 animate-pulse">
          <FontAwesomeIcon icon="spinner" className='animate-spin-slow' />
          {t("Loading data")}...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <p className="text-xl font-semibold text-red-600">{error}</p>
      </div>
    );
  }

  // TABS EN VEZ DE SELECT
  const lotteriesTabs = (
    <div className="flex flex-wrap gap-2 text-[13px]">
      {lotteries
        .filter(lottery => lottery.active === 1 && lottery.is_blocked === 0)
        .map((lottery) => {
          const isSelected = activeLotteryTab === lottery.id;
          return (
            <button
              key={lottery.id}
              className={`px-2 rounded-md border transition-all duration-200
                ${isSelected
                  ? 'bg-blue-600 text-white font-bold border-blue-700'
                  : 'bg-blue-200 text-blue-800 border-blue-200 hover:bg-blue-300'
                }
                ${lotteryTabsLocked && !isSelected ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''}
              `}
              style={{ minWidth: 100 }}
              onClick={() => handleLotteryTabChange(lottery)}
              disabled={lotteryTabsLocked && !isSelected}
              tabIndex={lotteryTabsLocked && !isSelected ? -1 : 0}
              title={lotteryTabsLocked && !isSelected ? t('Complete your plays to change the lottery') : undefined}
            >
              <span className="flex items-center gap-2">
                <img
                  src={getImage('logo_' + lottery.folder, lottery.folder)}
                  alt={lottery.name}
                  className="w-7 h-7 object-contain rounded-full border border-blue-200 bg-white shadow-sm"
                  style={{ minWidth: '1.75rem', minHeight: '1.75rem', maxWidth: '28px', maxHeight: '28px' }}
                />
                <span className="truncate">{lottery.name}</span>
              </span>
            </button>
          );
        })}
    </div>
  );

  const drawsForBets = Array.isArray(draws)
    ? draws.map((draw) => (Array.isArray(draw) ? draw : []))
    : [];

  const openModalImage = () => {
    setOpenModalInfo(true);
  };
  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-bold leading-tight text-white  md:text-yellow-700" style={{ textShadow: '1px 1px 8px rgba(0,0,0,0.8)' }}>

          <FontAwesomeIcon icon='shield-dog' className='text-2xl text-yellow-700' /> {t("The gold combination")}

          {user.operator === null && (
            <Link href={route('bets-config-manager')}>
              <SecondaryButton className='float-end ms-3'>
                <FontAwesomeIcon icon='gears' className='text-gray-700 md:me-2 me-auto text-lg' /> <span className='hidden md:flex'>{t('Configuration')}</span>
              </SecondaryButton>
            </Link>
          )}

          <Link href={route('room')}>
            <SecondaryButton className='float-end'>
              <FontAwesomeIcon icon='shield-dog' className='text-cyan-700 md:me-2 me-auto text-lg' /> <span className='hidden md:flex'>{t('Little animals')}</span>
            </SecondaryButton>
          </Link>
        </h2>
      }
      bgImage='banner_selva_right_animals'
    >
      <Head title={t("The gold combination")} />
      <ModalCustom
        open={openModalInfo}
        titleModal=''
        iconTitle=''
        showBtnClose={true}
        maxWidth = '3xl'
        onClose={() => setOpenModalInfo(false)}
        dialogClassName='flex justify-center'
      >
        <img src={getImage(`afiche_${ folder }`, folder) ?? getImage('logo_lottus')} />
      </ModalCustom>

      <div className="py-6">
        <div className="mx-auto max-w-full sm:px-6 lg:px-8">
          <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
            <Section
              title={
                <>
                  <button
                    onClick={() => openModalImage()}
                    className='float-end'
                    title={ t('Show poster')}
                  >
                    <FontAwesomeIcon icon="image" className='w-auto float-end pr-4 pt-2 items-center' />
                  </button>
                  <span className='pe-4 hidden'>{t("Agency")}</span>
                  {lotteriesTabs}
                  {lotteryTabsLocked && (
                    <span className="ml-2 text-xs text-yellow-700 align-middle">
                      <FontAwesomeIcon icon="lock" className="mr-1" />
                      {t('Finish or cancel your plays to change the lottery.')}
                    </span>
                  )}
                </>
              }

              className='!shadow-none'
              classTitle='!bg-blue-100 !text-blue-800 !text-left ps-8'
            >
              <div className="text-gray-900 grid grid-cols-1 lg:grid-cols-12">
                <div className='col-span-3 mt-2'>
                  <DrawsCombination
                    lottery={lottery}
                    folder={folder}
                    draws={draws}
                    checkedDrawsCombination={checkedDrawsCombination}
                    allCheckedCombination={allCheckedCombination}
                    finalSelectionCombination={finalSelectionCombination}
                    setCheckedDrawsCombination={setCheckedDrawsCombination}
                    handleCheckAllCombination={handleCheckAllCombination}
                    handleCheckradioChange={handleCheckradioChange}
                    betsTemp={listBets}
                    factor={factor}
                    baseBet={baseBet}
                    totalAmount={totalAmount}
                    accountPlays={accountPlay}
                    accumulatedPrize={accumulatedPrize}
                    betsAmountMin={betsAmountMin}
                  />
                </div>
                <div className='col-span-6'>
                  <AnimalCombination
                    lottery={lottery}
                    folder={folder}
                    idLotto={idLotto}
                    handleCheckAllCombination={handleCheckAllCombination}
                    finalSelectionCombination={finalSelectionCombination}
                    onReloadCallBet={() => fetchBets(activeLotteryTab)}
                    betsTemp={listBets}
                  />
                </div>
                <div className='col-span-3 border-[1px] mx-2 bg-gray-50 rounded-[10px] mb-2'>
                  {/* Tabs control for BetsCombination ("Jugada") and HistoryBets ("Histórico") */}
                  <div className="flex justify-between mx-0 bg-blue-100 border-[1px] rounded-t-lg">
                    <button
                      className={`w-[50%] text-center py-2 rounded-tl-lg font-bold transition-colors ${
                        tabActive === 'plays'
                          ? 'bg-white text-green-900 border-b-2 border-green-700'
                          : 'bg-gray-100 text-gray-600 !font-normal'
                      }`}
                      onClick={() => setTabActive('plays')}
                    >
                      <FontAwesomeIcon icon="list" /> {t("Plays")}
                    </button>
                    <button
                      className={`w-[50%] text-center py-2 rounded-tr-lg font-bold transition-colors ${
                        tabActive === 'history'
                          ? 'bg-white text-orange-900 border-b-2 border-yellow-400'
                          : 'bg-gray-100 text-gray-600 !font-normal'
                      }`}
                      onClick={() => setTabActive('history')}
                    >
                      <FontAwesomeIcon icon="history" /> {t("History")}
                    </button>
                  </div>

                  <div className="">
                    {tabActive === 'plays' && (
                      <BetsCombination
                        onReloadCallBet={() => fetchBets(activeLotteryTab)}
                        bets={bets}
                        draws={drawsForBets}
                        accountPlays={accountPlay}
                        betsAmountMin={betsAmountMin}
                        totalAmount={totalAmount}
                      />
                    )}
                    {tabActive === 'history' && (
                      <TodayBets typePlay="combination" />
                    )}
                  </div>

                </div>
              </div>
            </Section>
          </div>
        </div>
      </div>
    </AuthenticatedLayout >
  );
}
