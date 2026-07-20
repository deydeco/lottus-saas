import React, { useState, useEffect } from 'react';
import { Layers, Lock, Unlock, ShieldAlert, CheckCircle, RefreshCw } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { getImageNumber } from "@/Utils/GetImages";
import { useTranslation } from '../../TranslationContext';
import axios from 'axios';

function AnimalImage({ number, alt, className, folder }) {
  const [error, setError] = useState(false);

  const src = !error && folder ? getImageNumber(number, folder) : '/resources/img/logo_lottus.png';

  return (
    <div className="rounded-full bg-white border border-gray-200 flex items-center justify-center w-14 h-14 overflow-hidden">
      <img
        src={src}
        alt={alt}
        className={`object-contain w-11 h-11 rounded-full bg-white ${className || ''}`}
        onError={() => setError(true)}
        draggable={false}
      />
    </div>
  );
}

function createLotterySelection(id, folder) {
  return [id, folder];
}

export default function ManagerAnimals() {
  const { t } = useTranslation();

  const [lotteries, setLotteries] = useState([]);
  const [selectedLottery, setSelectedLotteryRaw] = useState(null);
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [message, setMessage] = useState(null);
  const [loadingLotteries, setLoadingLotteries] = useState(true);

  const folder = selectedLottery && selectedLottery[1] ? selectedLottery[1] : null;

  const setSelectedLottery = (id, folderVal) => {
    setSelectedLotteryRaw(createLotterySelection(id, folderVal));
  };

  const fetchLotteries = async () => {
    setLoadingLotteries(true);
    try {
      const response = await axios.get('/manager-animals/list');
      let data = response.data;

      if (data && typeof data === "object" && data.error === "Server error" && data.message) {
        setMessage({
          type: 'error',
          text: data.message
        });
        setLotteries([]);
      }
      else if (
        typeof data === 'string' &&
        (
          data.trim().startsWith('<!DOCTYPE html') || data.trim().startsWith('<html')
        )
      ) {
        setMessage({
          type: 'error',
          text: 'Error: Could not fetch lotteries. Please try again.'
        });
        setLotteries([]);
      } else if (!Array.isArray(data)) {
        setMessage({
          type: 'error',
          text: 'Server did not return a valid lottery list.'
        });
        setLotteries([]);
      } else {
        setLotteries(data);
        if (data.length > 0 && (!selectedLottery || !Array.isArray(selectedLottery))) {
          setSelectedLottery(data[0].id, data[0].folder);
        }
      }
    } catch (error) {
      if (
        error.response &&
        error.response.data &&
        typeof error.response.data === 'object' &&
        error.response.data.error &&
        error.response.data.message
      ) {
        setMessage({
          type: 'error',
          text: error.response.data.message
        });
      } else {
        setMessage({
          type: 'error',
          text: 'An error occurred while loading lotteries. Check your connection.'
        });
      }
      setLotteries([]);
    } finally {
      setLoadingLotteries(false);
    }
  };

  useEffect(() => {
    fetchLotteries();
  }, []);

  useEffect(() => {
    if (
      Array.isArray(lotteries) &&
      lotteries.length > 0 &&
      (
        !selectedLottery ||
        !Array.isArray(selectedLottery) ||
        !lotteries.some(l => String(l.id) === String(selectedLottery[0]))
      )
    ) {
      setSelectedLottery(lotteries[0].id, lotteries[0].folder);
    }
  }, [lotteries]);

  const fetchAnimals = async () => {
    if (!selectedLottery || !Array.isArray(selectedLottery) || !selectedLottery[0]) return;
    setLoading(true);
    try {
      const response = await axios.get('/manager-animals', {
        params: { lotto_id: selectedLottery[0] }
      });
      let animalData = response.data;

      if (
        typeof animalData === 'string' &&
        (
          animalData.trim().startsWith('<!DOCTYPE html') ||
          animalData.trim().startsWith('<html')
        )
      ) {
        setMessage({
          type: 'error',
          text: 'Data error: Server response is invalid. Please try again or report this issue.'
        });
        setAnimals([]);
      } else if (!Array.isArray(animalData)) {
        setMessage({
          type: 'error',
          text: 'Could not fetch the animals list. Please try again.'
        });
        setAnimals([]);
      } else {
        setAnimals(animalData);
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'An error occurred while loading the animals. Please check your connection and try again.'
      });
      setAnimals([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedLottery && Array.isArray(selectedLottery) && selectedLottery[0] != null) {
      fetchAnimals();
    }
  }, [selectedLottery]);

  const handleToggleBlock = async (animal) => {
    setActionLoadingId(animal.id);
    // Correction: isBlocked is true if animal.isBlocked == 0 (blocked), false if == 1 (enabled)
    // To toggle: new value should be inverted
    const currentBlocked = animal.isBlocked === 0; // true means is currently blocked
    const newBlocked = !currentBlocked; // new state (true if will be blocked, false if will be enabled)
    // Therefore, send isBlocked as 0 if blocked, 1 if enabled
    const newIsBlockedValue = newBlocked ? 0 : 1;
    try {
      if (!selectedLottery || !Array.isArray(selectedLottery) || !selectedLottery[0]) {
        setMessage({ type: 'error', text: "Invalid lottery for this operation" });
        return;
      }
      const response = await axios.put('/manager-animals/toggle', {
        lotto_id: selectedLottery[0],
        number: animal.number,
        is_blocked: newIsBlockedValue
      });

      if (response.data && response.data.success) {
        setAnimals(prev =>
          Array.isArray(prev)
            ? prev.map(item =>
                item.id === animal.id
                  ? { ...item, isBlocked: newIsBlockedValue }
                  : item
              )
            : []
        );
        setMessage({
          type: 'success',
          text: `${t('Animal number')} ${animal.number} - ${animal.name} ${t('has been')} ${newBlocked ? t('blocked') : t('enabled')} ${t('successfully')}.`
        });
        setTimeout(() => setMessage(null), 3000);
      } else if (
        response.data &&
        (typeof response.data === 'string') &&
        (
          response.data.trim().startsWith('<!DOCTYPE html') ||
          response.data.trim().startsWith('<html')
        )
      ) {
        setMessage({
          type: 'error',
          text: 'Unexpected server error. Please reload the page or report the problem.'
        });
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'An error occurred while processing the request.'
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
        </h2>
      }
    >
      <Head title={t("Manager Animals")} />
      <div>
        <div className="p-6 bg-gray-50 min-h-screen font-sans text-slate-800">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 pb-4 border-b border-gray-200 gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0f2447] flex items-center gap-2">
                <Layers className="w-5 h-5" /> {t('Admission Control Matrix')}
              </h2>
              <p className="text-xs text-gray-500">{t('Block or enable numbers in real time to prevent new bets')}.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-500 uppercase">{t('Lottery')}:</span>
              {loadingLotteries ? (
                <span className="text-xs text-gray-400 flex items-center gap-1"><RefreshCw className="w-3 h-3 animate-spin" />{t('Loading')}...</span>
              ) : (
                <select
                  value={
                    selectedLottery && Array.isArray(selectedLottery) && selectedLottery[0] != null
                      ? selectedLottery[0]
                      : ''
                  }
                  onChange={
                    (e) => {
                      const id = Number(e.target.value);
                      const found = lotteries.find(l => String(l.id) === String(id));
                      if (found) {
                        setSelectedLottery(found.id, found.folder);
                      }
                    }
                  }
                  className="border border-gray-200 rounded-lg p-2 text-xs font-semibold bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0f2447]"
                  disabled={lotteries.length === 0}
                >
                    <option value="" disabled>{t('Select a lottery')}</option>
                  {lotteries.map((lottery) => (
                    <option key={lottery.id} value={lottery.id}>
                      {lottery.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          {message && (
            <div className={`p-3 mb-4 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              message.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-red-50 border border-red-200 text-red-800'
            }`}>
              {message.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
              {message.text}
            </div>
          )}
          {loading ? (
            <div className="flex flex-col items-center justify-center p-20 bg-white rounded-xl border border-gray-100 shadow-sm">
              <RefreshCw className="w-8 h-8 text-[#0f2447] animate-spin mb-2" />
              <span className="text-sm text-gray-500 font-medium">{t('Loading control board')}...</span>
            </div>
          ) : (
            Array.isArray(animals) && animals.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-9 gap-4">
                {animals.map((animal) => {
                  // Correction: isBlocked is true if animal.isBlocked == 0 (BLOCKED), false if 1 (ENABLED)
                  const isBlocked = animal.isBlocked === 0;
                  const isProcessing = actionLoadingId === animal.id;

                  return (
                    <div
                      key={animal.id}
                      className={`relative bg-white rounded-xl border p-3 flex flex-col items-center justify-between transition-all shadow-sm ${
                        isBlocked
                          ? 'border-red-200 bg-red-50/40 opacity-75 shadow-none'
                          : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                      }`}
                    >
                      <span className={`text-[11px] font-bold uppercase tracking-wide truncate w-full text-center mb-1 ${
                        isBlocked ? 'text-red-700' : 'text-slate-700'
                      }`}>
                        {animal.name}
                      </span>
                      <div className="relative w-14 h-14 flex justify-center items-center my-2">
                        <AnimalImage
                          number={animal.number}
                          alt={animal.name}
                          className={isBlocked ? "grayscale opacity-70" : ""}
                          folder={folder}
                        />
                        {isBlocked && (
                          <div className="absolute inset-0 bg-red-600/10 flex items-center justify-center rounded-full pointer-events-none">
                            <Lock className="w-5 h-5 text-red-600 drop-shadow-sm" />
                          </div>
                        )}
                      </div>
                      <div className="font-mono font-black text-sm px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-800 shadow-inner mb-3">
                        {animal.number}
                      </div>
                      <button
                        onClick={() => handleToggleBlock(animal)}
                        disabled={isProcessing}
                        className={`w-full py-1 px-2 rounded-lg text-[10px] font-bold uppercase transition-all flex items-center justify-center gap-1.5 border select-none ${
                          isProcessing
                            ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                            : isBlocked
                            ? 'bg-white text-emerald-600 border-emerald-200 hover:bg-emerald-50'
                            : 'bg-white text-red-600 border-red-200 hover:bg-red-50'
                        }`}
                      >
                        {isProcessing ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : isBlocked ? (
                          <>
                              <Unlock className="w-3 h-3" /> {t('Enable')}
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" /> {t('Block')}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-10 text-gray-400 text-sm">
                {Array.isArray(animals) && animals.length === 0
                  ? t("There are no animals to show")
                  : t("An error occurred with the animal list")}
              </div>
            )
          )}
        </div>
      </div>
    </AuthenticatedLayout>
  );
}
