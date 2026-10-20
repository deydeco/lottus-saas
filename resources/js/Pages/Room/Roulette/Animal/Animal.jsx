import React, { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import axios from 'axios';
import TextInput from '@/Components/TextInput';
import PrimaryButton from '@/Components/PrimaryButton';
import Alert from '@/Components/Alert';
import SecondaryButton from '@/Components/SecondaryButton';
import ModalCustom from '@/Components/ModalCustom';
import Processing from '@/Components/Processing';
import { useTranslation } from '../../../../TranslationContext';
import { formatAmount } from "@/Utils/Formats";
import CopyTicket from "./Utils/CopyTicket";
import { Button } from '@headlessui/react';
import { getImage } from '@/Utils/GetImages';

export default function Animal({ lottery, folder, finalSelection, idLotto, onReloadCallBet, minMaxAmount /*, setCheckedDraws*/ }) {
  const { t, language } = useTranslation();
  const drawsSelected = finalSelection || [];
  const [idLottoOld, setIdLottoOld] = useState(null);
  const [animals, setAnimals] = useState([]);
  const [animalsColor, setAnimalsColor] = useState(null);
  const [animalsParity, setAnimalsParity] = useState(null);
  const [numberToSelect, setNumberToSelect] = useState([]);
  const [btnAddBet, setBtnAddBet] = useState(true);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [isAdd, setIsAdd] = useState(false);
  const [error, setError] = useState(null);
  const [copyTicket, setCopyTicket] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [alert, setAlert] = useState({
    show: false,
    title: '',
    message: null,
    type: ''
  });
  const numberBetRef = useRef(null);

  // Corrección: calcular correctamente el valor mínimo para la lotería seleccionada
  const minAmount = minMaxAmount.find((lot) => lot.id === parseInt(idLotto))?.minimum_bet || 0;
  const maxAmount = minMaxAmount.find((lot) => lot.id === parseInt(idLotto))?.maximum_bet || 0;

  let baseUrl;
  try {
    baseUrl = new URL('../../../../../img/' + folder, import.meta.url).href;
  } catch {
    baseUrl = '/img/lottoactivo';
  }

  useEffect(() => {
    if (!loading) {
      validateInputBets('Add manually');
    }
  }, [loading]);

  useEffect(() => {
    if (finalSelection) {
      setTimeout(() => {
        const modalityEl = document.querySelector('#modality');
        if (!modalityEl) return;
        if (modalityEl.value === 'Add to select') {
          validateInputBets('Add to select', numberToSelect);
        } else {
          validateInputBets('Add manually', []);
        }
      }, 500);
    }
    if (idLotto !== idLottoOld) {
      setIdLottoOld(idLotto);
      fetchAnimals();
      setNumberToSelect([]);
    }

    // Esperar que los inputs existan, y enfocar number_bet si amount_bet cumple monto, sino enfocar amount_bet
    const focusInputsWhenReady = (retries = 10) => {
      const numberBetInput = document.querySelector('#number_bet');
      const amountBetInput = document.querySelector('#amount_bet');
      numberBetRef.disabled = true;
      if (!numberBetInput || !amountBetInput) {
        if (retries > 0) {
          setTimeout(() => {
            numberBetRef.disabled = false;
            focusInputsWhenReady(retries - 1), 100
          });
        }
        return;
      }
      // Solo aplicamos lógica si drawsSelected tiene seleccionados
      if (drawsSelected.length > 0) {
        const amountVal = parseFloat(amountBetInput.value);
        if (!isNaN(amountVal) && amountVal >= minAmount) {
          // amount_bet es válido, hacer focus a number_bet
          setTimeout(() => {
            numberBetInput.focus();
          }, 100);
          numberBetRef.disabled = false;

        } else {
          // amount_bet no cumple, hacer focus allí
          setTimeout(() => {
            amountBetInput.focus();
          }, 100);
          numberBetRef.disabled = false;
        }

      }
    };
    setTimeout(() => focusInputsWhenReady(), 10);
  }, [finalSelection]);

  let alertTimeout;

  function groupCopyTicketByLottoAndDraw(bets) {
    return bets.reduce((grouped, bet) => {
      const key = `${bet.lotto_id}-${bet.draw_id}`;
      if (!grouped[key]) {
        grouped[key] = {
          lotto_id: bet.lotto_id,
          draw_id: bet.draw_id,
          lottery_name: bet.lottery_name,
          draw: bet.draw,
          serial: bet.serial,
          bets: [],
        };
      }
      grouped[key].bets.push(bet);
      return grouped;
    }, {});
  }

  async function copyPlay() {
    const serial = document.querySelector('#copy_play');
    if (!serial?.value) {
      return;
    }
    setProcessing(true);
    try {
      const response = await axios.get(`/roullete/copy-ticket?serial=${serial.value}`);
      if (response.data?.success && Array.isArray(response.data.data)) {
        setCopyTicket(groupCopyTicketByLottoAndDraw(response.data.data));
        setIsModalOpen(copyTicket && Object.keys(copyTicket).length > 0);

      } else {
        setAlert({
          show: true,
          title: t('The action could not be completed'),
          message: response.data?.message || t('Ticket not found'),
          type: 'error',
        });
      }
    } catch (e) {
      console.error("Fallo al copiar el ticket:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      setAlert({
        show: true,
        title: t('The action could not be completed'),
        message: errorMessage,
        type: 'error',
      });
    } finally {
      setProcessing(false);
    }
  }

  async function fetchAnimals() {
    setLoading(true);
    try {
      const response = await axios.get(`/roullete/list?type=${idLotto}`);
      setAnimals(response.data);
      if (onReloadCallBet) {
        onReloadCallBet();
      }
    } catch (e) {
      console.error("Fallo al cargar los datos de animales:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar la lista de animales. ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  }

  async function fetchAddBet() {
    clearTimeout(alertTimeout);
    setAlert({ show: false });
    try {
      setProcessing(true);
      const modalityEl = document.querySelector('#modality');
      const amountEl = document.querySelector('#amount_bet');
      const numberBetEl = document.querySelector('#number_bet');
      const amountValue = parseFloat(amountEl.value);
      if (amountValue < minAmount || amountValue > maxAmount) {
        amountEl.focus();
        setAlert({
          show: true,
          title: t('The action could not be completed'),
          message: `${t('The amount wagered is not valid; it must be within these ranges.')}  (min: ${formatAmount(minAmount, language)} max: ${formatAmount(maxAmount, language)})`,
          type: 'error'
        });
        alertTimeout = setTimeout(() => {
          setAlert({ show: false });
        }, 8000);
        return;
      }
      if (!modalityEl || !amountEl || !numberBetEl) {
        setIsAdd(false);
        return;
      }
      const modality = modalityEl.value;
      const amount = amountEl.value;
      const number_bet = numberBetEl.value;
      let selectedNumbers = [];

      setIsAdd(true);

      if (modality === 'Add to select') {
        selectedNumbers = [...numberToSelect];
      } else {
        selectedNumbers = [number_bet];
      }

      if (modality === 'Add manually') {
        if (
          !selectedNumbers?.length ||
          !finalSelection?.length ||
          amount === '' ||
          number_bet === ''
        ) {
          setIsAdd(false);
          return;
        }
      }

      setNumberToSelect(selectedNumbers);

      const data = {
        lotteryBet: lottery,
        idLotteryBet: idLotto,
        drawBet: finalSelection,
        amountBet: amount,
        numberBet: selectedNumbers,
        modalityBet: modality,
      };

      const response = await axios.post('/roullete/add-bet-temp', data);

      // Verifica si la respuesta incluye mensajes para los números apostados
      if (response && response.data.success) {
        // Mostramos mensajes personalizados si están presentes en la respuesta
        if (
          response.data.notAcceptedNumbers &&
          Array.isArray(response.data.notAcceptedNumbers)
        ) {
          const notAcceptedItems = response.data.notAcceptedNumbers.map((msgObj, idx) => {
            const animal = `${t(msgObj.name)} (${msgObj.number})`;
            const draw = msgObj.draw;
            const message = msgObj.message;
            // Creamos un elemento de lista con información relevante
            return (
              <li key={idx}>
                <strong>{animal}</strong> - {draw} <br />
                {message}
              </li>
            );
          });

          // Solo mostrar la lista/alerta si hay algún elemento en notAcceptedItems
          if (notAcceptedItems.length > 0) {
            const notAcceptedList = (
              <ul style={{ paddingLeft: '1.2em', listStyleType: 'disc' }}>
                {notAcceptedItems}
              </ul>
            );

            setAlert({
              show: true,
              title: t('Numbers Not Accepted'),
              message: notAcceptedList,
              type: 'warning'
            });

          } else {
            setAlert({
              show: true,
              title: t('Add number'),
              message: t('Number(s) added successfully'),
              type: 'success'
            });
          }
          alertTimeout = setTimeout(() => {
            setAlert({ show: false });
          }, 10000);
        }

        if (onReloadCallBet) {
          onReloadCallBet();
        }
        setNumberToSelect([]);
        if (modality === 'Add to select') {
          validateInputBets('Add to select');
        } else {
          if (numberBetEl) numberBetEl.value = '';
          validateInputBets('Add manually');
        }
        setIsAdd(false);
      } else {
        numberBetEl.value = '';
        setTimeout(() => {
          numberBetEl.focus();
        }, 100);
        setAlert({
          show: true,
          title: t('Error processing request'),
          message: t('The number entered is invalid; it must be within the range shown in the number table.'),
          type: 'error'
        });
        alertTimeout = setTimeout(() => {
          setAlert({ show: false });
        }, 8000);
        setIsAdd(false);
      }
    } catch (e) {
      console.error("Fallo al cargar los datos de animales:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar la lista de animales. ${errorMessage}`);
    } finally {
      setLoading(false);
      setProcessing(false);
    }
  }

  function selectAnimal(value) {
    const modalityEl = document.querySelector('#modality');
    // 1. Verificamos si existe el número en el array de animales
    const allowNumber = animals.some((num) => num.number === value);

    // 2. Si no existe, retornamos false para detener la ejecución
    if (!allowNumber) {
      return false;
    }

    setNumberToSelect((prev) => {
      if (prev.includes(value)) {
        const selected = prev.filter((v) => v !== value);
        if (!selected?.length) {
          if (modalityEl) modalityEl.value = 'Add manually';
          validateInputBets('Add manually');
        }
        if (modalityEl === 'Add to select') {
          validateInputBets('Add to select', selected);
        }
        return selected;
      } else {
        const changeBet = [...prev, value];
        if (modalityEl) modalityEl.value = 'Add to select';
        validateInputBets('Add to select', changeBet);
        return changeBet;
      }
    });
  }

  function changeToNumberField(event) {
    const numberBet = document.querySelector('#number_bet');
    if (event.key === 'Enter') {
      numberBet.focus();
    }
  }

  function handleKeyPress(event) {
    if (event.key === 'Enter') {
      fetchAddBet();
    }
  }

  function selectAnimalColor(color) {
    if (numberToSelect?.length > 0 && animalsColor === color) {
      setAnimalsColor(null);
      setNumberToSelect([]);
      validateInputBets('Add to select');
    } else {
      if (numberToSelect?.length > 0 && animalsColor !== color) {
        setNumberToSelect([]);
      }
      setAnimalsColor(color);
      animals
        .filter((animal) => animal.color === color)
        .forEach((animal) => selectAnimal(animal.number));
    }
  }

  function selectAnimalColorParity(parity) {
    if (numberToSelect?.length > 0 && animalsParity === parity) {
      setAnimalsParity(null);
      setNumberToSelect([]);
      validateInputBets('Add to select');
    } else {
      if (numberToSelect?.length > 0 && animalsParity !== parity) {
        setNumberToSelect([]);
      }
      setAnimalsParity(parity);
      animals
        .filter((animal) => animal.parity === parity)
        .forEach((animal) => selectAnimal(animal.number));
    }
  }

  function validateInputBets(value, numToSel = []) {
    const numberBet = document.querySelector('#number_bet');
    const amountBet = document.querySelector('#amount_bet');
    if (!numberBet || !amountBet || finalSelection?.length === 0) {
      if (value === 'Add manually') setBtnAddBet(true);
      return;
    }
    numberBet.disabled = false;
    if (value === 'Add to select') {
      numberBet.disabled = true;
      if (
        amountBet.value !== '' &&
        ((Array.isArray(numToSel) && numToSel.length >= 1) || numberToSelect?.length > 0)
      ) {
        numberBet.value = '';
        setBtnAddBet(false);
      } else {
        setBtnAddBet(true);
      }
    } else {
      if (numberBet.value !== '' && amountBet.value !== '') {
        setBtnAddBet(false);
      } else {
        setBtnAddBet(true);
      }
    }
  }

  const closeModal = () => setIsModalOpen(false);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <p className="text-md font-semibold text-gray-600 animate-pulse">
          <FontAwesomeIcon icon="spinner" className="animate-spin-slow" />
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

  const addPlaySelected = (ticketGroup) => {
    if (Array.isArray(ticketGroup.bets)) {
      ticketGroup.bets.forEach(ticket => {
        selectAnimal(ticket.number);
      });
      setIsModalOpen(false);
      setTimeout(() => {
        document.querySelector('#number_bet').value = '';
        document.querySelector('#amount_bet').value = '';
        document.querySelector('#amount_bet').focus();
      }, 200);
    } else {
      selectAnimal(ticketGroup.number);
      setIsModalOpen(false);
    }
  };

  return (
    <div className="p-4">
      {alert.show && (
        <Alert
          className="mb-4 z-50 fixed top-[10%] right-5 border-[1px] border-gray-200"
          typeTitle={alert.type}
          title={alert.title}
          onClick={() => setAlert({ ...alert, show: false })}
        >
          {t(alert.message)}
        </Alert>
      )}


      <ModalCustom
        className="!p-2 !m-0"
        dialogClassName="sm:!px-4 !px-0"
        titleClassName="!px-4"
        open={isModalOpen}
        onClose={closeModal}
        maxWidth='2xl'
        id="modalCopyticket"
        iconTitle="refresh"
        titleModal={t(`Change the draw time`)}
        showBtnClose="true">
          <CopyTicket data={copyTicket} addPlaySelected={addPlaySelected} />
      </ModalCustom>

      <div className="mx-auto max-w-full">
        <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
          <div className="text-gray-900">
            <div className="bg-green-50 shadow-xl sm:rounded-b-lg p-6 mt-0">
              <Processing show={processing} className="" context={`${t('Processing')}...`} classContext='font-bold' />
              <div className="xl:text-xl text-md font-bold mb-1 border-b text-indigo-600">
                {/* <div className="hidden">{t("Numbers")} ({animals.length})</div> */}
                <div className="bg-white mb-4 px-1 rounded-md flex justify-between">
                  <TextInput
                    id="copy_play"
                    name="copy_play"
                    placeholder={t("Add serial")}
                    type="number"
                    step="1"
                    className="h-8 w-[80%] text-center xl:placeholder:text-[12px] placeholder:text-gray-300 mr-2"
                  />
                  <Button onClick={() => copyPlay() } className='min-w-[120px] bg-orange-400 text-white rounded-md py-auto px-2 flex items-center justify-center'>
                    <span className='text-xs'>{t('Copy play')}</span><FontAwesomeIcon icon="retweet" className="text-sm" />
                  </Button>
                </div>
                <div className="bg-gray-50 p-2 rounded-md">
                  <div className="grid xl:grid-cols-4 gap-y-1 gap-x-1.5 bg-gray-100 rounded-md">
                    <TextInput
                      id="amount_bet"
                      name="amount_bet"
                      placeholder={t("Add amount")}
                      type="number"
                      step="1"
                      onKeyUp={changeToNumberField}
                      min={minAmount}
                      max={maxAmount}
                      className="text-center xl:placeholder:text-[12px] placeholder:text-gray-300"
                      onInput={() => validateInputBets(document.querySelector('#modality')?.value)}
                    />
                    <TextInput
                      ref={numberBetRef}
                      id="number_bet"
                      name="number_bet"
                      placeholder={t("Add number")}
                      type="text"
                      minLength={2}
                      maxLength={2}
                      disabled={false}
                      className="text-center xl:placeholder:text-[12px] placeholder:text-gray-300"
                      onKeyUp={handleKeyPress}
                      onInput={() => validateInputBets(document.querySelector('#modality')?.value)}
                    />
                    <select
                      id="modality"
                      name="modality"
                      className="text-center border-gray-300 rounded-md xl:text-xs"
                      onChange={(e) => {
                        validateInputBets(e.target.value);
                      }}
                    >
                      <option value="Add manually">{t("Manual")}</option>
                      <option value="Add to select">{t("Select")}</option>
                    </select>

                    <PrimaryButton
                      id="btn_add_bet"
                      name="btn_add_bet"
                      disabled={btnAddBet}
                      className="flex justify-center"
                      onClick={fetchAddBet}
                    >
                      {isAdd ? (
                        <FontAwesomeIcon icon="spinner" spin />
                      ) : (
                        <>
                          {t('Add')} <FontAwesomeIcon icon="arrow-alt-circle-right" className='ms-2 text-[16px]' />
                        </>
                      )}
                    </PrimaryButton>
                  </div>
                </div>
              </div>
              <div className="flex justify-stretch mb-1">
                <SecondaryButton
                  className="!bg-green-100 text-green-600 w-1/5 flex justify-center border-[1px] border-e-0 border-green-300 rounded-e-none"
                  onClick={() => selectAnimalColor('green')}
                >
                  <span className='hidden sm:flex'>{t("Green")}</span>
                  <div className='flex sm:hidden bg-green-900 w-4 h-4 rounded-full' />
                </SecondaryButton>
                <SecondaryButton
                  className="!bg-red-100 text-red-600 w-1/5 flex justify-center border-[1px] border-e-0 border-s-0 border-red-300 rounded-none"
                  onClick={() => selectAnimalColor('red')}
                >
                  <span className='hidden sm:flex'>{t("Red")}</span>
                  <div className='flex sm:hidden bg-red-900 w-4 h-4 rounded-full' />
                </SecondaryButton>
                <SecondaryButton
                  className="!bg-gray-100 text-gray-900 w-1/5 flex justify-center border-[1px] border-s-0 border-e-0 border-gray-300 rounded-none"
                  onClick={() => selectAnimalColor('black')}
                >
                  <span className='hidden sm:flex'>{t("Black")}</span>
                  <div className='flex sm:hidden bg-black w-4 h-4 rounded-full' />
                </SecondaryButton>
                <SecondaryButton
                  className="!bg-blue-100 !text-blue-700 w-1/5 flex justify-center border-[1px] border-s-0 border-e-0 border-blue-300 rounded-none"
                  onClick={() => selectAnimalColorParity(0)}
                >
                  {t("Pair")}
                </SecondaryButton>
                <SecondaryButton
                  className="!bg-orange-100 text-orange-900 w-1/5 flex justify-center border-[1px] border-s-0 border-orange-300 rounded-s-none"
                  onClick={() => selectAnimalColorParity(1)}
                >
                  {t("Odd")}
                </SecondaryButton>
              </div>
              <div className="overflow-x-hidden overflow-y-auto min-h-fit py-4 bg-green-100 rounded-lg">
                <div className={`relative grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-7 4xl:grid-cols-12 place-items-center min-h-[100%] lg:px-6  gap-2`}>
                  <div className={`${drawsSelected.length === 0 ? 'absolute -top-[3%] left-0 w-[100%] h-[106%] bg-black/40 rounded-md items-center flex justify-center min-w-min' : 'hidden'}`}>
                    <p className=" text-shadow-sm text-white bg-gray-900 lg:p-4 lg:w-[auto] rounded-md p-2 text-center w-[90%]">
                      {t("You must select a draw before choosing a number to bet")}
                    </p>
                  </div>

                  {animals.map((animal) => (
                    <div
                      key={animal.id}
                      className={`${drawsSelected.length === 0  ? 'cursor-not-allowed' : 'cursor-pointer transition duration-300 hover:shadow-lg transform hover:scale-[1.1] hover:z-20'} p-1 w-[80px] h-[120px] bg-white rounded-xl shadow-md text-center
              ${animal.color === 'red' ? 'border-red-200' : animal.color === 'black' ? 'border-gray-200' : 'border-green-200'} border-2`}
                      onClick={() => {
                        selectAnimal(animal.number);
                        // if (drawsSelected.length > 0 && animal.active) selectAnimal(animal.number);
                      }}
                      role="button"
                      tabIndex={drawsSelected.length > 0 ? 0 : undefined}
                      onKeyDown={(e) => { if (e.key === 'Enter' && drawsSelected.length > 0) selectAnimal(animal.number); }}
                      title={animal.name}
                    >
                      <FontAwesomeIcon
                        className="absolute left-2/4 bottom-4 w-auto text-green-600 bg-green-100 rounded-full text-[28px]"
                        icon={numberToSelect.includes(animal.number) ? 'check-circle' : undefined}
                      />
                      <div className='bg-white rounded-full block justify-center w-[100%] px-0 text-[10px] truncate'>{animal.name}
                      </div>
                      <img
                        // src={`${baseUrl}/${String(animal.number).replace(/\s+/g, '')}.png`}
                        src={getImage(animal.number, folder)}
                        alt={animal.name || animal.number}
                        // className={!animal.active ? 'opacity-30 rounded-full': ''}
                      />
                      <div className='flex justify-center items-center'>
                        <span className={`w-[20px] h-[20px] font-bold bg-gray-100 border-2 border-gray-200 p-[1px] rounded-full text-xs text-gray-800`}>{animal.number}</span>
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
};

Animal.propTypes = {
  lottery: PropTypes.any,
  finalSelection: PropTypes.array,
  idLotto: PropTypes.any,
  onReloadCallBet: PropTypes.func,
  folder: PropTypes.string,
  minMaxAmount: PropTypes.array,
  // setCheckedDraws is defined but never used, comment for lint compliance
  // setCheckedDraws: PropTypes.func,
};
