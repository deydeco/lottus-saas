import React, { useReducer, useEffect, useCallback, useState } from 'react';
import axios from 'axios';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Animal from '@/Pages/Room/Roulette/Animal/Animal';
import Draws from '@/Pages/Room/Roulette/Animal/Draws';
import Bets from '@/Pages/Room/Roulette/Animal/Bets';
import HistoryBets from '@/Pages/Plays/HistoryBets';
import Section from '@/Components/Section';
import { useDrawsSelection } from './Actions/useDrawsSelection';
import { useTranslation } from '../../TranslationContext';
import SecondaryButton from '@/Components/SecondaryButton';
import { getImage } from "@/Utils/GetImages";
import ModalCustom from "@/Components/ModalCustom";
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
export default function Room() {
  const { t } = useTranslation();
  const [state, dispatch] = useReducer(reducerFn, initialState);
  const { bets, draws, lottery, folder, idLotto, lotteries, loading, error } = state;
  const [ minMaxAmount, setMinMaxAmount] = useState([]);
  const [imageCartel, setImageCartel] = useState('');
  const [openModalInfo, setOpenModalInfo] = useState(false);

  const {
    checkedDraws,
    allChecked,
    finalSelection,
    handleCheckAll,
    handleCheckboxChange,
    setCheckedDraws,
  } = useDrawsSelection(draws);
  const [tabActive, setTabActive] = useState('plays');

  // Mutable ref for timeDraws (to avoid closure bugs)
  const timeDrawsRef = React.useRef();

  const fetchLotteries = async () => {
    const apiUrl = `/roullete/listlottery`;
    try {
      const response = await axios.get(apiUrl);
      const lottoId = response.data[0]?.id;
      const folderImg = response.data[0]?.folder;
      const lottoName = response.data[0]?.name;
      setMinMaxAmount(response.data);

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

      if (refresh !== response.data?.total && (checkedDraws.length > 0 && finalSelection.length > 0)) {
        handleCheckAll();
        setCheckedDraws([]);
        dispatch({ type: 'SET_DRAWS', payload: [] });
                setTabActive('plays');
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

  const setFinalSelection = () => {
    if (Array.isArray(finalSelection) && finalSelection.length > 0) {
      if (checkedDraws.length > 0) {
        handleCheckAll();
        setCheckedDraws([]);
      }
    }
  };

  const fetchBets = useCallback(async () => {
    const apiUrl = '/roullete/listbetstemp?type=1';
    try {
      const response = await axios.get(apiUrl);
      const cleanedData = Object.entries(response.data).map(([lotteryName, betItems]) => {
        const seenIds = new Set();
        const uniqueBetItems = betItems.filter((betItem) => {
          const uniqueKey = `${betItem.id}-${betItem.draw_id}-${betItem.lotto_id}-${betItem.number}`;
          if (seenIds.has(uniqueKey)) {
            return false;
          }
          seenIds.add(uniqueKey);
          return true;
        });
        return [lotteryName, uniqueBetItems];
      });
      dispatch({ type: 'SET_BETS', payload: cleanedData });

    } catch (e) {
      console.error("Fallo al cargar los datos de animales:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;

      dispatch({ type: 'SET_ERROR', payload: `Error al cargar la lista de animales. ${errorMessage}` });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [dispatch]);

  useEffect(() => {
    fetchLotteries();
    return () => {
      if (timeDrawsRef.current) clearTimeout(timeDrawsRef.current);
        setTabActive('plays');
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
      onChange={(e) => {
        const selectedOption = e.target.options[e.target.selectedIndex];
        const nameLotto = selectedOption.getAttribute('data-name');
        dispatch({ type: 'SET_FOLDER', payload: selectedOption.getAttribute('data-folder') });
        fetchDraws(e.target.value, nameLotto);
        setFinalSelection();
      }}
    >
      {lotteries.map((lottery) => (
        lottery.active === 1 && lottery.is_blocked === 0 && (
        <option
          key={lottery.id}
          value={lottery.id}
          data-name={lottery.name}
          data-folder={lottery.folder}
        >
          {lottery.name}
          </option>
        )
      ))}
    </select>
  );

  const openModalImage = (folder) => {
    const img = getImage(`afiche_${folder}`);
    setImageCartel(img);
    setOpenModalInfo(true);
  };
  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          <FontAwesomeIcon icon="gamepad" /> {t("Game room")}
          <Link href={route('thegoldcombination')}><SecondaryButton className='float-end'>{t('The gold combination')}</SecondaryButton></Link>
          <Link href={route('parlay')}><SecondaryButton className='float-end mr-4'>{t('Parlay')}</SecondaryButton></Link>
        </h2>
      }
    >
      <Head title="Game room" />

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
                  <span className='pe-4'>{t("Agency")}</span>
                  {listLotteries}
                  <button
                    onClick={() => openModalImage(folder)}
                    className='float-end'
                    title={ t('Show poster')}
                  >
                    <FontAwesomeIcon icon="image" className='w-auto float-end pr-4 pt-2 items-center' />
                  </button>
                </>
              }

              className='!shadow-none'
              classTitle='!bg-blue-100 !text-blue-800 !text-left ps-8'
            >
              <div className="text-gray-900 grid grid-cols-1 lg:grid-cols-12">
                <div className='col-span-3 mt-2'>
                  <Draws
                    lottery={lottery}
                    folder={folder}
                    draws={draws}
                    checkedDraws={checkedDraws}
                    allChecked={allChecked}
                    finalSelection={finalSelection}
                    setCheckedDraws={setCheckedDraws}
                    handleCheckAll={handleCheckAll}
                    handleCheckboxChange={handleCheckboxChange}
                  />
                </div>
                <div className='col-span-6'>
                  <Animal
                    lottery={lottery}
                    folder={folder}
                    idLotto={idLotto}
                    finalSelection={finalSelection}
                    onReloadCallBet={fetchBets}
                    minMaxAmount={minMaxAmount}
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
                      <Bets
                        onReloadCallBet={fetchBets}
                        bets={bets}
                      />
                    )}
                    {tabActive === 'history' && (
                      <HistoryBets type="bs" nreg="9" />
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
