import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import axios from 'axios';
import Draws from '@/Pages/Room/Roulette/Animal/Draws';
import Section from '@/Components/Section';
import TextInput from '@/Components/TextInput';
import SecondaryButton from '@/Components/SecondaryButton';
import { useDrawsSelection } from '@/Pages/Room/Actions/useDrawsSelection';
import { useTranslation } from '../../../../../TranslationContext';
import { formatAmount } from "@/Utils/Formats";

// Remove the unused eslint-disable hint (as per warning in file_context_0)


function ChangeDrawTime({ changeNumber, onClose, onSuccess }) {
  const { t, language } = useTranslation();
  // If changeNumber is an array, pick the first element or fallback to default object.
  // This fixes the warning of invalid prop type and handles usage gracefully.
  const normalizedChangeNumber = Array.isArray(changeNumber) && changeNumber.length > 0
    ? changeNumber[0]
    : (Array.isArray(changeNumber) ? {} : changeNumber);

  const [drawsChange, setDrawsChange] = useState([]);
  const [lotteryChange, setLotteryChange] = useState([]);
  const [lotteriesChange, setLotteriesChange] = useState([]);
  const [selectedLotteryId, setSelectedLotteryId] = useState(normalizedChangeNumber.lotto_id || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [amount, setAmount] = useState(normalizedChangeNumber.amount || '');
  const {
    checkedDraws,
    setCheckedDraws,
    allChecked,
    finalSelection,
    handleCheckAll,
    handleCheckboxChange,
  } = useDrawsSelection(drawsChange);

  let baseUrl;
  try {
    baseUrl = new URL('../../../../../../img/', import.meta.url).href;
  } catch {
    baseUrl = '/img/lottoactivo';
  }

  const fetchLotteries = async () => {
    const apiUrl = `/roullete/listlottery`;
    try {
      const response = await axios.get(apiUrl);
      let lotteriesData = response.data;
      if (normalizedChangeNumber.number === '00') {
        lotteriesData = lotteriesData.filter(lottery => lottery.id !== 3); // esto oculta la loteria ruleta royal que no posee el numero 00
      }
      setLotteriesChange(lotteriesData);

      // Use new reference throughout
      const lottoId = normalizedChangeNumber.lotto_id && response.data.find(l => l.id === normalizedChangeNumber.lotto_id)
        ? normalizedChangeNumber.lotto_id
        : response.data[0].id;

      const selectedLottery = response.data.find(l => l.id === lottoId) || response.data[0];
      const lottoName = selectedLottery.name;

      setSelectedLotteryId(lottoId);
      fetchDraws(lottoId, lottoName);
    } catch (e) {
      console.error("Fallo al cargar los datos de las loterias:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar la lista de animales. ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchDraws = async (nLoto, nameLotto) => {
    setLotteryChange(nameLotto);
    const apiUrl = `/roullete/listdraw?type=${nLoto}`;
    try {
      const response = await axios.get(apiUrl);
      // Ensure drawsChange is always an array
      let drawsArray = response.data[0] || [];
      setDrawsChange(drawsArray);
      if (
        drawsArray &&
        drawsArray[0] &&
        drawsArray[0].lotto_id === normalizedChangeNumber.lotto_id
      ) {
        setCheckedDraws([normalizedChangeNumber.draw_id]);
      } else {
        setCheckedDraws([]);
      }
    } catch (e) {
      console.error("Fallo al cargar los datos de animales:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar la lista de animales. ${errorMessage}`);
      setDrawsChange([]); // fallback to an empty array on error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLotteries();
    // (eslint-disable removed as per warning)
  }, []);

  const handleChangeDrawTime = async () => {
    if (!finalSelection || finalSelection.length === 0) {
      console.error("Error: Debes seleccionar al menos un sorteo (draw).");
      setError("Por favor, selecciona al menos un sorteo de la lista.");
      return;
    }
    const apiUrl = `/roullete/change-draw`;
    const dataToSend = {
      infoNumber: { ...normalizedChangeNumber, amount: amount },
      hour: finalSelection,
      lottery: lotteryChange,
      idLottery: document.querySelector('#lotteries').value,
      new_amount: document.querySelector('#new_amount').value,
    };
    try {
      const response = await axios.post(apiUrl, dataToSend);
      if (response.data && response.data.success === true) {
        onSuccess();
        onClose();
      }
    } catch (e) {
      console.error("Fallo al cambiar los datos:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar los datos. ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <p className="text-xl font-semibold text-gray-600 animate-pulse">
          <FontAwesomeIcon icon="spinner" className='animate-spin-slow' />
          Loading data...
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
      id="lotteries"
      className='border-none rounded-md max-w-full'
      value={selectedLotteryId || ''}
      onChange={(e) => {
        const selectedOption = e.target.options[e.target.selectedIndex];
        const nameLotto = selectedOption.getAttribute('data-name');
        const lottoId = e.target.value;
        setSelectedLotteryId(lottoId);
        fetchDraws(lottoId, nameLotto);
      }}
    >
      {lotteriesChange.map((lottery) => (
        <option
          key={lottery.id}
          value={lottery.id}
          data-name={lottery.name}
        >
          {lottery.name}
        </option>
      ))}
    </select>
  );

  return (
    <div className="py-2">
      <div className="mx-auto max-w-full">
        <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg px-0">
          <Section
            title={<> <div className="flex flex-wrap justify-center items-center -ms-8"><div className='pe-2 text-lg'>Agency</div> <div>{listLotteries}</div> </div></>}
            className='!shadow-none h-auto'
            classTitle='!bg-blue-100 !text-blue-800 !text-left ps-8'
          >
            <div className='flex justify-center items-center'>
              <div className='flex justify-center items-center w-[97%] bg-gray-200 rounded-lg'>
                <div className='w-[25%] sm:px-auto px-2 flex justify-center'>
                  <img src={`${baseUrl}/${normalizedChangeNumber.lottery_folder}/${normalizedChangeNumber.number}.png`} className='rounded-full w-[112px]' alt={normalizedChangeNumber.number} />
                </div>
                <div className='grid p-2 gap-1 w-[75%] sm:text-[16px] text-[12px] text-blue-800'>
                  <div className=''>
                    <span className='text-gray-800 font-semibold'>{t("Number")}:</span> {normalizedChangeNumber.number}
                  </div>
                  <div className=''>
                    <span className='text-gray-800 font-semibold'>{t("Name")}:</span> {normalizedChangeNumber.name}
                  </div>
                  <div className=''>
                    <span className='text-gray-800 font-semibold'>{t("Current draw")}:</span> {normalizedChangeNumber.draw}
                  </div>
                  <div className=''>
                    <span className='text-gray-800 font-semibold'>{t("Current lottery")}:</span> {normalizedChangeNumber.lottery_name}
                  </div>
                  <div className='flex items-center'>
                    <span className='text-gray-800 font-semibold pe-1'>{t("Amount")}:</span>
                    <span className='px-1 h-[32px] bg-gray-300 rounded-s-md flex items-center'>{formatAmount('', language)}</span>
                    <TextInput
                      id="new_amount"
                      type="number"
                      name="new_amount"
                      value={amount}
                      step="0.01"
                      min="0.01"
                      onChange={(e) => setAmount(e.target.value)}
                      className="block h-[32px] w-[86px] rounded-s-none"
                    />
                  </div>
                </div>
              </div>
            </div>
            <Draws
              classColumn="sm:grid-cols-2 grid-cols-1"
              classBox="h-auto"
              className="p-0 m-0 flex flex-wrap"
              lottery={lotteryChange}
              draws={Array.isArray(drawsChange) ? drawsChange : []}
              checkedDraws={checkedDraws}
              allChecked={allChecked}
              finalSelection={finalSelection}
              handleCheckAll={handleCheckAll}
              handleCheckboxChange={handleCheckboxChange}
            />
            <div className='flex justify-center pt-2'>
              <SecondaryButton
                onClick={handleChangeDrawTime}
                disabled={loading || !finalSelection || finalSelection.length === 0}
              >
                <FontAwesomeIcon icon="refresh" className='pe-2' />
                {t("Change")}
              </SecondaryButton>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

// Accept either an object or an array (with shape validation for array items) for changeNumber
ChangeDrawTime.propTypes = {
  changeNumber: PropTypes.oneOfType([
    PropTypes.shape({
      lotto_id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      amount: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      number: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      name: PropTypes.string,
      draw: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      draw_id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      lottery_name: PropTypes.string,
    }),
    PropTypes.arrayOf(
      PropTypes.shape({
        lotto_id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        amount: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        number: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        name: PropTypes.string,
        draw: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        draw_id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        lottery_name: PropTypes.string,
      })
    )
  ]).isRequired,
  onClose: PropTypes.func.isRequired,
  onSuccess: PropTypes.func.isRequired
};

export default ChangeDrawTime;
