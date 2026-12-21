import React, { useState, useEffect } from 'react';
import { Layers, Lock, Unlock, ShieldAlert, CheckCircle, RefreshCw } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { getImage } from "@/Utils/GetImages";
import { useTranslation } from '../../TranslationContext';
import LotteriesManager from './LotteriesManager';
import ModalCustom from "@/Components/ModalCustom";
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

// Helpers para el estado visual
function StatusButton({ active, loading, onClick, label }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={`
        flex items-center px-2 py-0.5 text-[10px] font-bold rounded-lg border
        gap-1 transition-all
        select-none
        uppercase
        ${loading
          ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
          : active
            ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
            : "bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
        }
      `}
      style={{ minWidth: 88 }}
    >
      {loading
        ? <RefreshCw className="w-3 h-3 animate-spin" />
        : active
          ? <CheckCircle className="w-3 h-3" />
          : <ShieldAlert className="w-3 h-3" />
      }
      {label || (active ? "Activo" : "Inactivo")}
    </button>
  );
}

function AnimalImage({ number, alt, className, folder }) {
  const [error, setError] = useState(false);
  const src = !error && folder ? getImage(number, folder) : '/resources/img/logo_lottus.png';
  return (
    <div className="rounded-full bg-white border border-gray-200 flex items-center justify-center w-[120px] h-[120px] overflow-hidden">
      <img
        src={src}
        alt={alt}
        className={`object-contain w-[110px] h-[110px] rounded-full bg-white ${className || ''}`}
        onError={() => setError(true)}
        draggable={false}
      />
    </div>
  );
}

function createLotterySelection(lotteryId, folder, drawId = null) {
  return [lotteryId, folder, drawId];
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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lotteryToggleLoading, setLotteryToggleLoading] = useState(null);
  const [drawToggleLoading, setDrawToggleLoading] = useState(null);

  const folder = selectedLottery && selectedLottery[1] ? selectedLottery[1] : null;

  const selectedLottoObj = Array.isArray(selectedLottery) && lotteries.length
    ? lotteries.find(l => String(l.id) === String(selectedLottery[0]))
    : null;
  const draws = selectedLottoObj?.draws || [];

  const selectedDrawId = selectedLottery && selectedLottery[2] ? selectedLottery[2] : null;

  const setSelectedLottery = (id, folderVal, drawId = null) => {
    setSelectedLotteryRaw(createLotterySelection(id, folderVal, drawId));
  };

  const setSelectedDraw = (drawId) => {
    if (!selectedLottery || !Array.isArray(selectedLottery)) return;
    setSelectedLottery(selectedLottery[0], selectedLottery[1], drawId);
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
          const firstLotto = data[0];
          const firstDraw = firstLotto.draws && firstLotto.draws.length > 0 ? firstLotto.draws[0].id : null;
          setSelectedLottery(firstLotto.id, firstLotto.folder, firstDraw);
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
      const l0 = lotteries[0];
      const firstDraw = l0.draws && l0.draws.length > 0 ? l0.draws[0].id : null;
      setSelectedLottery(l0.id, l0.folder, firstDraw);
    }
  }, [lotteries]);

  // Cuando cambia selectedLottery o selectedDraw, cargar animales
  const fetchAnimals = async () => {
    if (
      !selectedLottery
      || !Array.isArray(selectedLottery)
      || !selectedLottery[0]
    ) return;

    setLoading(true);
    try {
      const params = { lotto_id: selectedLottery[0] };
      if (selectedDrawId) params.draw_id = selectedDrawId;

      const response = await axios.get('/manager-animals', { params });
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
        // --- ARREGLO CRUCIAL ---
        // El backend debe regresar la propiedad isBlocked como booleano, o al menos numerico consistente (1, 0).
        // Aquí normalizamos la propiedad isBlocked a boolean (true = bloqueado, false = activo).
        const normalizedAnimals = animalData.map(animal => {
          // Considerar isBlocked === true/1 (activo), isBlocked === false/0 (bloqueado)
          // Pero algunos backend regresan como number: 1 (activo), 0 (bloqueado) o como boolean
          // Armonizamos la propiedad: true = activo, false = bloqueado
          let isBlocked;
          if (typeof animal.isBlocked === 'boolean') {
            // Para mantener compatibilidad con la lógica previa (y la instrucción),
            // true significa ACTIVO, false BLOQUEADO
            // ¡PERO la mayoría de backend regresan 0 = bloqueado = NO activo!
            isBlocked = !animal.isBlocked; // true = activo
          } else {
            // Si viene numerico:
            // 1 = activo (mostrar como activo), 0 = bloqueado (mostrar como bloqueado)
            isBlocked = animal.isBlocked === 1; // true = activo, false = bloqueado
          }
          return { ...animal, isBlocked };
        });
        setAnimals(normalizedAnimals);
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
    if (
      selectedLottery
      && Array.isArray(selectedLottery)
      && selectedLottery[0] != null
    ) {
      fetchAnimals();
    }
    // eslint-disable-next-line
  }, [selectedLottery]);

  // Cambiar estado de bloqueado/activo de número
  const handleToggleBlock = async (animal) => {
    setActionLoadingId(animal.id);
    // isBlocked: true (activo), false (bloqueado)
    const currentActive = animal.isBlocked === true; // true: activo, false: bloqueado
    const newActive = !currentActive;
    const newIsBlockedValue = newActive ? 1 : 0; // si lo activo: 1, si lo bloqueo: 0

    try {
      if (!selectedLottery || !Array.isArray(selectedLottery) || !selectedLottery[0]) {
        setMessage({ type: 'error', text: "Invalid lottery for this operation" });
        return;
      }
      const putData = {
        lotto_id: selectedLottery[0],
        animal_id: animal.id,
        is_blocked: newIsBlockedValue ? true : false,
        element: 'number'
      };
      if (selectedDrawId) {
        putData.draw_id = selectedDrawId;
      }
      const response = await axios.put('/manager-animals/animal-toggle', putData);

      if (response.data && response.data.success) {
        setAnimals(prev =>
          Array.isArray(prev)
            ? prev.map(item =>
                item.id === animal.id
                  ? { ...item, isBlocked: newActive }
                  : item
              )
            : []
        );
        setMessage({
          type: 'success',
          text: `${t('Animal number')} ${animal.number} - ${animal.name} ${t('has been')} ${newActive ? t('enabled') : t('blocked')} ${t('successfully')}.`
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
      fetchAnimals();
      setActionLoadingId(null);
    }
  };

  // Activar/Desactivar una lotería
  const handleToggleLotteryActive = async (lottery) => {
    setLotteryToggleLoading(lottery.id);

    try {
      const result = await axios.put('/manager-animals/animal-toggle', {
        lotto_id: lottery.id,
        animal_id: null,
        is_blocked: !lottery.active,
        element: 'lottery',
        draw_id: null
      });


      if (result.data && result.data.success) {
        setLotteries(prev =>
          prev.map(l => l.id === lottery.id ? { ...l, active: !lottery.active } : l)
        );
        setMessage({
          type: 'success',
          text: `${t('Lottery')} "${lottery.name}" ${!lottery.active ? t('now enabled') : t('now disabled')}`
        });
        setTimeout(() => setMessage(null), 2500);
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: t('An error occurred while updating the lottery state.')
      });
    } finally {
      fetchLotteries();
      setLotteryToggleLoading(null);
    }
  };

  // Activar/Desactivar un sorteo
  const handleToggleDrawActive = async (draw) => {
    setDrawToggleLoading(draw.id);
    try {
      const result = await axios.put('/manager-animals/animal-toggle', {
        lotto_id: selectedLottery[0],
        animal_id: null,
        is_blocked: !draw.active,
        element: 'draw',
        draw_id: draw.id
      });
      if (result.data && result.data.success) {
        setLotteries(prev => prev.map(lottery => ({
          ...lottery,
          draws: Array.isArray(lottery.draws)
            ? lottery.draws.map(d => d.id === draw.id ? { ...d, active: !draw.active } : d)
            : []
        })));

        setMessage({
          type: 'success',
          text: `${t('Draw')} "${draw.description}" ${t(!draw.active ? 'now enabled' : 'now disabled')}`
        });
        setTimeout(() => setMessage(null), 2000);
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: t('An error occurred while updating the draw state.')
      });
    } finally {
      fetchLotteries();
      setDrawToggleLoading(null);
    }
  };

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
        </h2>
      }
      bgImage='banner_selva_right_animals'
    >
      <Head title={t("Manager Animals")} />
      <ModalCustom
        open={isModalOpen}
        closeable={true}
        showBtnClose={true}
        maxWidth="6xl"
        dialogClassName='px-0 pt-0'
        onClose={() => setIsModalOpen(false)}
      >
        <LotteriesManager />
      </ModalCustom>

      <div>
        <div className="p-6 !h-[100%] bg-gray-50 font-sans text-slate-800">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 pb-4 border-b border-gray-200 gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0f2447] flex items-center gap-2">
                <Layers className="w-5 h-5" /> {t('Admission Control Matrix')}
              </h2>
              <p className="text-xs text-gray-500">{t('Block or enable numbers in real time to prevent new bets')}.</p>
            </div>
            <div className="flex items-center justify-center gap-3 flex-wrap sm:flex-nowrap w-full sm:w-auto h-[120px]">
              <img src={getImage('logo_'+(selectedLottery && Array.isArray(selectedLottery) && selectedLottery[1] != null
                            ? selectedLottery[1]
                            : ''), (selectedLottery && Array.isArray(selectedLottery) && selectedLottery[1] != null
                            ? selectedLottery[1]
                            : ''))} className='w-[120px]' />
            </div>
            <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap w-full sm:w-auto">
              {/* Responsive wrapper for lottery select and button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <span className="text-xs font-bold text-gray-800 uppercase">{t('Lottery')}:</span>
                {loadingLotteries ? (
                  <span className="text-xs text-gray-400 flex items-center gap-1"><RefreshCw className="w-3 h-3 animate-spin" />{t('Loading')}...</span>
                ) : (
                  <>
                    <div className="w-full sm:w-auto">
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
                              const firstDraw = found.draws && found.draws.length > 0 ? found.draws[0].id : null;
                              setSelectedLottery(found.id, found.folder, firstDraw);
                            }
                          }
                        }
                        className="border border-gray-200 rounded-lg p-2 text-xs font-semibold bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0f2447] w-full sm:w-auto"
                        disabled={lotteries.length === 0}
                      >
                        <option value="" disabled>{t('Select a lottery')}</option>
                        {lotteries.map((lottery) => (
                          <option key={lottery.id} value={lottery.id}>
                            {lottery.name} {!lottery.active ? `(${t('Disabled')})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    {selectedLottoObj && (
                      <StatusButton
                        active={!!selectedLottoObj.active}
                        loading={lotteryToggleLoading === selectedLottoObj.id}
                        onClick={() => handleToggleLotteryActive(selectedLottoObj)}
                        label={selectedLottoObj.active ? t("Enabled") : t("Disabled")}
                      />
                    )}
                  </>
                )}
              </div>

              {/* Responsive wrapper for draw select and button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <span className="text-xs font-bold text-gray-800 uppercase">{t('Draw')}:</span>
                {draws.length > 0 ? (
                  <>
                    <div className="w-full sm:w-auto">
                      <div className="relative w-full sm:w-auto">
                        <select
                          value={selectedDrawId || ''}
                          onChange={(e) => setSelectedDraw(Number(e.target.value))}
                          className="peer border border-gray-300 rounded-lg p-2 text-xs font-semibold bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0f2447] w-full sm:w-auto appearance-none pr-7 transition-all"
                          style={{
                            backgroundPosition: 'right 0.75rem center',
                            backgroundRepeat: 'no-repeat',
                            backgroundSize: '1.25em',
                          }}
                        >
                          {draws.map(draw => (
                            <option key={draw.id} value={draw.id}>
                              {draw.description} {!draw.active ? `(${t('Disabled')})` : ""}
                            </option>
                          ))}
                        </select>
                        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-400">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </span>
                      </div>

                    </div>
                    {(() => {
                      const selDraw = draws.find(d => d.id === selectedDrawId) || draws[0];
                      if (!selDraw) return null;
                      return (
                        <StatusButton
                          active={!!selDraw.active}
                          loading={drawToggleLoading === selDraw.id}
                          onClick={() => handleToggleDrawActive(selDraw)}
                          label={selDraw.active ? t("Enabled") : t("Disabled")}
                        />
                      );
                    })()}
                  </>
                ) : (
                  <span className="text-xs text-gray-400">{t('No draws')}</span>
                )}
              </div>

              {/* Responsive wrapper for configuration lotteries select and button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <button className="w-full py-1 px-2 rounded-lg text-[10px] font-bold uppercase transition-all flex items-center justify-center gap-1.5 border select-none bg-white text-gray-600 border-blue-200 hover:bg-blue-50"
                  onClick={() => setIsModalOpen(true)}
                >
                  {t('Configure lotteries')}
                  <FontAwesomeIcon icon='cogs' className='text-gray-500' />
                </button>
              </div>

            </div>
          </div>
          <div className='h-[65dvh] overflow-auto'>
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
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 3xl:grid-cols-12 gap-4">

                  {animals.map((animal) => {
                    // isBlocked: true -> activo, false -> bloqueado
                    const isActive = animal.isBlocked === true;
                    const isProcessing = actionLoadingId === animal.id;

                    return (
                      <div
                        key={animal.id}
                        className={`relative bg-white rounded-xl border p-4 max-w-auto flex flex-col items-center justify-between transition-all shadow-sm ${
                          !isActive
                            ? 'border-red-200 bg-red-50/40 opacity-75 shadow-none'
                            : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                        }`}
                      >
                        <span className={`text-[11px] font-bold uppercase tracking-wide truncate w-full text-center mb-1 ${
                          !isActive ? 'text-red-700' : 'text-slate-700'
                        }`}>
                          {animal.name}
                        </span>
                        <div className="relative flex justify-center items-center my-2">
                          <AnimalImage
                            number={animal.number}
                            alt={animal.name}
                            className={!isActive ? "grayscale opacity-70" : ""}
                            folder={folder}
                          />
                          {!isActive && (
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
                              : isActive
                              ? 'bg-white text-red-600 border-red-200 hover:bg-red-50'
                              : 'bg-white text-emerald-600 border-emerald-200 hover:bg-emerald-50'
                          }`}
                        >
                          {isProcessing ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : isActive ? (
                            <>
                              <Lock className="w-3 h-3" /> {t('Block')}
                            </>
                          ) : (
                            <>
                              <Unlock className="w-3 h-3" /> {t('Enable')}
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
      </div>
    </AuthenticatedLayout>
  );
}
