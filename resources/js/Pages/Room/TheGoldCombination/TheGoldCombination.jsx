import React, { useReducer, useEffect, useCallback, useState } from 'react';
import axios from 'axios';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import AnimalCombination from '@/Pages/Room/Roulette/Animal/AnimalCombination';
import DrawsCombination from '@/Pages/Room/Roulette/Animal/DrawsCombination';
import BetsCombination from '@/Pages/Room/Roulette/Animal/BetsCombination';
import HistoryBets from '@/Pages/Plays/HistoryBets';
import Section from '@/Components/Section';
import { useDrawsSelection } from './../Actions/useDrawsSelection';
import { useTranslation } from '../../../TranslationContext';
import SecondaryButton from '@/Components/SecondaryButton';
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

// Remove the unused eslint-disable directive (as required by linter warning)
export default function TheGoldCombination() {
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
  const {
    checkedDrawsCombination,
    allCheckedCombination,
    finalSelectionCombination,
    handleCheckAllCombination,
    handleCheckradioChange,
    setCheckedDrawsCombination,
  } = useDrawsSelection(draws);

  // Mutable ref for timeDraws (to avoid closure bugs)
  const timeDrawsRef = React.useRef();

  const fetchLotteries = async () => {
    const apiUrl = `/roullete/listlottery`;
    try {
      const response = await axios.get(apiUrl);
      const lottoId = response.data[0]?.id;
      const folderImg = response.data[0]?.folder;
      const lottoName = response.data[0]?.name;
      dispatch({ type: 'SET_FOLDER', payload: folderImg });
      dispatch({ type: 'SET_LOTTERIES', payload: response.data });
      if (lottoId && lottoName) {
        fetchDraws(lottoId, lottoName);
        fetchBets();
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
      }

      dispatch({ type: 'SET_DRAWS', payload: response.data[0] || [] });
      const total = response?.data[0]?.length;
      timeDrawsRef.current = setTimeout(() => {
        fetchDraws(nLoto, nameLotto, total);
        fetchBets();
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

  const fetchBets = useCallback(async () => {
    // 1. No limpies el array al inicio para evitar parpadeos innecesarios
    const apiUrl = '/roullete/list-bets-combination-temp?type=1';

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
    };
  }, []);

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

  const listLotteries = (
    <select
      id="lotterries"
      className='border-none rounded-md'
      disabled={listBets.length > 0}
      onChange={(e) => {
        const selectedOption = e.target.options[e.target.selectedIndex];
        const nameLotto = selectedOption.getAttribute('data-name');
        dispatch({ type: 'SET_FOLDER', payload: selectedOption.getAttribute('data-folder') });
        fetchDraws(e.target.value, nameLotto);
        fetchBets();
        setFinalSelectionCombination();
      }}
    >
      {lotteries.map((lottery) => (
        <option
          key={lottery.id}
          value={lottery.id}
          data-name={lottery.name}
          data-folder={lottery.folder}
        >
          {lottery.name}
        </option>
      ))}
    </select>
  );

  const drawsForBets = Array.isArray(draws)
    ? draws.map((draw) => (Array.isArray(draw) ? draw : []))
    : [];

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          <FontAwesomeIcon icon="gamepad" /> {t("The gold combination")}
          <Link href={route('room')}><SecondaryButton className='float-end'>{t('Game room')}</SecondaryButton></Link>
          <Link href={route('parlay')}><SecondaryButton className='float-end mr-4'>{t('Parlay')}</SecondaryButton></Link>
        </h2>
      }
    >
      <Head title={t("The gold combination")} />

      <div className="py-6">
        <div className="mx-auto max-w-full sm:px-6 lg:px-8">
          <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
            <Section
              title={<> <span className='pe-4'>{t("Agency")}</span> {listLotteries} <a href="resources/img/ruleta_lotto_activo.jpg" target="blank_" title="Ruleta animalitos"><FontAwesomeIcon icon="image" className='float-end pr-4 pt-2 items-center' /></a></>}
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
                    onReloadCallBet={fetchBets}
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
                        onReloadCallBet={fetchBets}
                        bets={bets}
                        draws={drawsForBets}
                        accountPlays={accountPlay}
                        betsAmountMin={betsAmountMin}
                        totalAmount={totalAmount}
                      />
                    )}
                    {tabActive === 'history' && (
                      <HistoryBets type="bc" />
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
