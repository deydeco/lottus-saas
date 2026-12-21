import React, { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import axios from 'axios';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import Alert from '@/Components/Alert';
import Processing from '@/Components/Processing';
import { fixNumber } from "@/Utils/Formats";
import { getImage } from '@/Utils/GetImages';
import { useTranslation } from '../../../../TranslationContext';

export default function AnimalCombination({
  lottery,
  folder,
  finalSelectionCombination,
  idLotto,
  onReloadCallBet,
  handleCheckAllCombination,
  betsTemp
  // , setCheckedDraws
}) {
  const { t } = useTranslation();
  const drawsSelected = finalSelectionCombination || [];
  const [idLottoOld, setIdLottoOld] = useState(null);
  const [animals, setAnimals] = useState([]);
  const [numberToSelect, setNumberToSelect] = useState([]);
  const [btnAddBet, setBtnAddBet] = useState(true);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [isAdd, setIsAdd] = useState(false);
  const [error, setError] = useState(null);
  const [lastNumber, setLastNumber] = useState(0);
  const [alert, setAlert] = useState({
    show: false,
    title: '',
    message: null,
    type: '',
  });
  const [addToAllDraws, setAddToAllDraws] = useState(false);

  let baseUrl;
  try {
    baseUrl = new URL('../../../../../img/' + folder, import.meta.url).href;
  } catch {
    baseUrl = '/img/lottoactivo';
  }

  // UseRef for debouncing alertTimeout
  const alertTimeoutRef = useRef();

  // Helper: Chequear números existentes al cargar betsTemp
  // const numberBetsTemp = () => {
  //   if (!Array.isArray(betsTemp)) return;
  //   betsTemp.forEach((a) => {
  //     // Chequear sólo sobre el(los) sorteo(s) seleccionado(s)
  //     const drawsToCheck = addToAllDraws && Array.isArray(finalSelectionCombination)
  //       ? finalSelectionCombination
  //       : [finalSelectionCombination && finalSelectionCombination[0]].filter(Boolean);

  //     if (
  //       a.lotto_id === parseInt(idLotto) &&
  //       drawsToCheck.includes(a.draw_id + '') // los ids pueden ser string o number
  //     ) {
  //       selectAnimal(a.number, false);
  //     }
  //   });
  // };

  const numberBetsTemp = () => {
    // setNumberToSelect([]);
    betsTemp.map((a) => {
      if (a.lotto_id === parseInt(idLotto) && a.draw_id === parseInt(finalSelectionCombination[0])) {
        selectAnimal(a.number);
      }
    });
  };

  async function fetchAnimals() {
    setLoading(true);
    try {
      const response = await axios.get(`/roullete/list?type=${idLotto}`);
      const animals = response.data;
      setAnimals(animals);
      if (Array.isArray(animals) && animals.length > 0) {
        const lastAnimal = animals[animals.length - 1];
        const numberLastAnimal = lastAnimal.number;
        setLastNumber(numberLastAnimal);
      }

      if (onReloadCallBet) {
        onReloadCallBet();
      }
    } catch (e) {
      console.error('Fallo al cargar los datos de animales:', e);
      const errorMessage =
        e.response && e.response.data
          ? `Error del servidor: ${e.response.status}`
          : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar la lista de animales. ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (idLotto !== idLottoOld) {
      setIdLottoOld(idLotto);
      fetchAnimals();
      setNumberToSelect([]);
    }
    numberBetsTemp();

    const fieldNumber = document.querySelector('#number_bet');
    if (drawsSelected.length > 0 && fieldNumber) {
      setTimeout(() => {
        fieldNumber.focus();
      }, 500);
    }
    // eslint-disable-next-line
  }, [finalSelectionCombination]);

  function handleKeyPress(event) {
    if (event.key === 'Enter') {
      fetchAddBetManual();
    }
  }

  async function fetchAddBetManual() {
    clearTimeout(alertTimeoutRef.current);
    try {
      const numberBetEl = document.querySelector('#number_bet');
      const number_bet = numberBetEl.value;
      if (numberBetEl) {
        // Validar que number_bet no esté vacío, no sea sólo espacios, sea numérico y no supere lastNumber
        if (
          number_bet &&
          number_bet.trim() !== '' &&
          // Number(number_bet) > 0 &&
          Number(number_bet) <= lastNumber
        ) {
          if (!numberToSelect.includes(fixNumber(number_bet))) {
            selectAnimal(fixNumber(number_bet), true); // true para focus en input
          }
        }
        numberBetEl.value = '';
      }

      if (!numberBetEl) {
        setIsAdd(false);
        return;
      }
    } catch (e) {
      console.error('No fue posible agregar el numero' + e.message);
    }
  }

  // Añadir/apostar números a uno o a todos los sorteos seleccionados
  async function fetchAddBet() {
    clearTimeout(alertTimeoutRef.current);
    try {
      setProcessing(true);
      let selectedNumbers = [...numberToSelect];
      setIsAdd(true);

      const data = {
        lotteryBet: lottery,
        idLotteryBet: idLotto,
        drawBet: finalSelectionCombination,
        numberBet: selectedNumbers,
        addToAllDraws,
      };

      const response = await axios.post('/roullete/add-bet-combination-temp', data);

      if (response && response.data.success) {
        // Éxito, se puede recargar las apuestas
        if (onReloadCallBet) {
          onReloadCallBet();
          handleCheckAllCombination();
        }
        setNumberToSelect([]); // limpia los seleccionados
        setIsAdd(false);
        setBtnAddBet(true);
      } else {
        setAlert({
          show: true,
          title: t('Error processing request'),
          message: t('The number entered is invalid; it must be within the range shown in the number table.'),
          type: 'error',
        });
        alertTimeoutRef.current = setTimeout(() => {
          setAlert({ show: false });
        }, 8000);
        setIsAdd(false);
      }
    } catch (e) {
      console.error('Fallo al cargar los datos de animales:', e);
      const errorMessage =
        e.response && e.response.data
          ? `Error del servidor: ${e.response.status}`
          : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar la lista de animales. ${errorMessage}`);
    } finally {
      setLoading(false);
      setProcessing(false);
    }
  }

  // selectAnimal ahora acepta segundo parámetro para no quitar focus en input cuando es selección manual
  function selectAnimal(value, manual = false) {
    // Chequear si el número existe en el array de animales
    const allowNumber = animals.some((num) => num.number === value);

    if (!allowNumber) return false;

    setNumberToSelect((prev) => {
      let newSelected;
      if (prev.includes(value)) {
        newSelected = prev.filter((n) => n !== value);
      } else {
        newSelected = [...prev, value];
      }
      setBtnAddBet(newSelected.length === 0);
      return newSelected;
    });

    // Si es selección manual, no modificar el focus en input para mejor UX
    if (!manual) {
      const inputEl = document.querySelector('#number_bet');
      if (inputEl && document.activeElement !== inputEl) {
        inputEl.blur();
      }
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <p className="text-md font-semibold text-gray-600 animate-pulse">
          <FontAwesomeIcon icon="spinner" className="animate-spin-slow" />
          {t('Loading data')}...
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

  return (
    <div className="p-4">
      {alert.show && (
        <Alert className="mb-4 fixed top-[10%] right-5" typeTitle={alert.type} title={alert.title}>
          {t(alert.message)}
        </Alert>
      )}
      <div className="mx-auto max-w-full">
        <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
          <div className="text-gray-900">
            <div className="bg-green-50 shadow-xl sm:rounded-b-lg p-6 mt-0">
              <Processing
                show={processing}
                className=""
                context={`${t('Processing')}...`}
                classContext="font-bold"
              />
              <div className="xl:text-xl text-md font-bold mb-1 border-b text-indigo-600">
                <div className="hidden">
                  {t('Numbers')} ({animals.length})
                </div>

                <div className="flex mb-2 rounded-md xl:justify-between items-center gap-2 flex-wrap">
                  <TextInput
                    id="number_bet"
                    name="number_bet"
                    disabled={drawsSelected.length === 0}
                    placeholder={t('Add number')}
                    type="text"
                    minLength={2}
                    maxLength={2}
                    className="text-center  xl:w-auto w-[100%] xl:placeholder:text-[12px] placeholder:text-gray-300"
                    onKeyUp={handleKeyPress}
                  />
                  <PrimaryButton
                    className="flex items-center justify-center gap-2 cursor-pointer xl:w-auto w-[100%] border-[1px] shadow-md !border-gray-300 !bg-gray-100 text-gray-950"
                    onClick={() => setAddToAllDraws(!addToAllDraws)}
                  >
                    <label className={`font-normal flex text-[13px] cursor-pointer ${addToAllDraws ? 'text-gray-900 !font-bold' : 'text-gray-500'}`}>
                      {t('Add to all draws')}
                    </label>
                    <button
                      type="button"
                      id="add_all"
                      aria-pressed={addToAllDraws}
                      className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors
                        ${addToAllDraws ? 'bg-green-400' : 'bg-gray-200'}
                        focus:outline-none focus:ring-2 focus:ring-green-400`}

                      tabIndex={0}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform
                          ${addToAllDraws ? 'translate-x-6' : 'translate-x-1'}`}
                      />
                    </button>
                  </PrimaryButton>

                  <PrimaryButton
                    id="btn_add_bet"
                    name="btn_add_bet"
                    disabled={btnAddBet}
                    accessKey="a"
                    title={t('Press Alt and the (a) key to activate (Alt + a)')}
                    className="flex justify-center gap-2 2xl:w-auto w-[100%] h-[40px]"
                    onClick={fetchAddBet}
                  >
                    {isAdd ? (
                      <FontAwesomeIcon icon="spinner" spin />
                    ) : (
                      <>
                        {t('Add')}{' '}
                        <FontAwesomeIcon icon="arrow-alt-circle-right" className="ms-2 text-[16px]" />
                      </>
                    )}
                  </PrimaryButton>
                </div>
              </div>

              <div className="overflow-x-hidden overflow-y-auto min-h-fit py-4 bg-green-100 rounded-lg">
                <div
                  className={
                    'relative grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-7 4xl:grid-cols-12 place-items-center min-h-[100%] lg:px-6  gap-2'
                  }
                >
                  <div
                    className={
                      drawsSelected.length === 0
                        ? 'absolute -top-[3%] left-0 w-[100%] h-[106%] bg-black/40 rounded-md items-center flex justify-center min-w-min'
                        : 'hidden'
                    }
                  >
                    <p className="text-shadow-sm text-white bg-gray-900 lg:p-4 lg:w-[auto] rounded-md p-2 text-center w-[90%]">
                      {t('You must select a draw before choosing a number to bet')}
                    </p>
                  </div>

                  {animals.map((animal) => (
                    <div
                      key={animal.id}
                      className={`${
                        drawsSelected.length === 0
                          ? 'cursor-not-allowed'
                          : 'cursor-pointer transition duration-300 hover:shadow-lg transform hover:scale-[1.1] hover:z-20'
                      } p-2 w-[80px] max-h-[160px] bg-white rounded-xl shadow-md text-center
                    ${
                      animal.color === 'red'
                        ? 'border-red-200'
                        : animal.color === 'black'
                        ? 'border-gray-200'
                        : 'border-green-200'
                    } border-2`}
                      onClick={() => {
                        if (drawsSelected.length > 0) selectAnimal(animal.number, false);
                      }}
                      role="button"
                      tabIndex={drawsSelected.length > 0 ? 0 : undefined}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && drawsSelected.length > 0) selectAnimal(animal.number, false);
                      }}
                      title={animal.name}
                    >
                      <FontAwesomeIcon
                        className="absolute left-2/4 bottom-4 w-auto text-green-600 bg-green-100 rounded-full text-[28px]"
                        icon={numberToSelect.includes(animal.number) ? 'check-circle' : undefined}
                      />
                      <div className="bg-white rounded-full block justify-center w-[100%] px-0 text-[10px] truncate">
                        {animal.name}
                      </div>
                      <img
                        src={getImage(animal.number, folder)}
                        alt={animal.name || animal.number}
                      />
                      <div className="flex justify-center items-end">
                        <span className="w-[20px] h-[20px] font-bold bg-gray-100 border-2 border-gray-200 p-[1px] rounded-full text-xs text-gray-800 ">
                          {animal.number}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

AnimalCombination.propTypes = {
  lottery: PropTypes.any,
  finalSelectionCombination: PropTypes.array,
  idLotto: PropTypes.any,
  onReloadCallBet: PropTypes.func,
  handleCheckAllCombination: PropTypes.func,
  folder: PropTypes.string,
  betsTemp: PropTypes.array,
  // setCheckedDraws is defined but never used, comment for lint compliance
  // setCheckedDraws: PropTypes.func,
};
