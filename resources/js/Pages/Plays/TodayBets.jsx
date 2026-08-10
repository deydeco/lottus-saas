import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Clock, CheckCircle2, XCircle, Search } from 'lucide-react';
import { useTranslation } from "@/TranslationContext";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { formatAmount, formatDate } from "@/Utils/Formats";
import { getImage } from '@/Utils/GetImages';
import Alert from "@/Components/Alert";
import NavLink from '@/Components/NavLink';
import ModalCustom from "@/Components/ModalCustom";
import html2canvas from 'html2canvas';

// Adaptado para mostrar jugadas del día utilizando una API
export default function TodayBets({ typePlay = "simple"}) {
  const { t, language } = useTranslation();
  const [bets, setBets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalTicketOpen, setIsModalTicketOpen] = useState(false);
  const [printSelected, setPrintSelected] = useState(null);
  const [notify, setNotify] = useState({});
  const [modalTicketData, setModalTicketData] = useState('');
  const [ticketCurrent, setTicketCurrent] = useState('');
  const [device, setDevice] = useState(null);

  let CLEARTIME;
  const messages = [
    "The printer is not connected. Please click on 'Connect Printer'",
    "The printer could not be connected",
    "Alert: The printer is out of paper",
    `${printSelected}`,
    "Printed ticket!"
  ];

  // Cargar jugadas del día desde API
  useEffect(() => {
    // Cambia '/api/today-bets' por la ruta que tú adaptes en tu backend
    const fetchBets = async () => {
      setLoading(true);
      try {
        const response = await axios.get('/today-bets');
        // Puedes ajustar la estructura según tu API
        setBets(response?.data?.data || []);
      } catch (error) {
        setNotify({
          status: true,
          type: 'error',
          title: t('Error'),
          message: error?.message || 'Error loading bets'
        });
        CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 5000);
      }
      setLoading(false);
    };

    fetchBets();
    // eslint-disable-next-line
  }, []);

  const captureRef = useRef(null);
  const capture = async () => {
    const element = captureRef.current;
    if (!element) return;
    const canvas = await html2canvas(element, {
      useCORS: true,
      allowTaint: true,
      backgroundColor: "#ffffff",
      scale: 2,
      onclone: (clonedDoc) => {
        const preElement = clonedDoc.querySelector('pre');
        if (preElement) {
          preElement.style.maxHeight = 'none';
          preElement.style.overflowY = 'visible';
          preElement.style.height = 'auto';
          preElement.style.display = 'block';
        }
      }
    });

    const image = canvas.toDataURL("image/png");
    const link = document.createElement('a');
    link.href = image;
    link.download = `${ticketCurrent}.png`;
    link.click();
  };


  // Calcular totales de apuesta y premios
  const totalAmount = bets.reduce((acc, bet) => acc + (Number(bet.amount) || 0), 0);
  const totalPrize = bets.reduce((acc, bet) => acc + (Number(bet.prize) || 0), 0);

  const viewTicket = async (serial) => {
    // Cambia ruta acorde a tu backend para ver el ticket
    const apiUrl = '/roullete/view-ticket';
    try {
      const response = await axios.get(apiUrl, { params: { serial } });
      const responseData = response?.data;
      if (responseData?.success === true) {
        setModalTicketData(responseData?.ticket);
        setTicketCurrent(serial);
        setIsModalTicketOpen(true);
      } else {
        setNotify({
          status: true,
          type: 'error',
          title: t('Error'),
          message: responseData?.message || ''
        });
        CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 4000);
      }
    } catch (error) {
      setNotify({
        status: true,
        type: 'error',
        title: t('Error'),
        message: error?.message || 'Error loading ticket'
      });
      CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 4000);
    }
  };

  const conectarImpresora = async () => {
    clearTimeout(CLEARTIME);
    try {
      const selectedPrint = await navigator.usb.requestDevice({ filters: [] });
      await selectedPrint.open();
      await selectedPrint.selectConfiguration(1);
      await selectedPrint.claimInterface(0);
      setDevice(selectedPrint);
      setPrintSelected(selectedPrint.productName);
      setNotify({
        status: true,
        type: 'success',
        title: t('Connected'),
        message: selectedPrint.productName,
      });
      CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 7000);
    } catch (error) {
      setNotify({
        status: true,
        type: 'error',
        title: t('Error'),
        message: messages[1],
      });
      CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 7000);
    }
  };

  const printTicket = async () => {
    const apiUrl = '/printer';
    if (!device) {
      setNotify({
        status: true,
        type: 'error',
        title: t('Error'),
        message: messages[0],
      });
      CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 8000);
      return;
    }
    try {
      const response = await axios.post(apiUrl);
      const responseData = response?.data;
      if (responseData?.status === 'success' || responseData?.success === true) {
        const comandoEstado = new Uint8Array([0x10, 0x04, 0x04]);
        await device.transferOut(1, comandoEstado);

        const resultDevice = await device.transferIn(2, 1);
        const byteStatus = resultDevice.data.getUint8(0);
        const outOfpaper = (byteStatus & 0x60) === 0x60;

        if (outOfpaper) {
          setNotify({
            status: true,
            type: 'error',
            title: t('Error'),
            message: messages[2],
          });
          CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 7000);
          return;
        }

        const binaryString = window.atob(responseData.ticket_base64);
        const bytesTicket = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytesTicket[i] = binaryString.charCodeAt(i);
        }
        await device.transferOut(1, bytesTicket);
        setNotify({
          status: true,
          type: 'success',
          title: t('Success'),
          message: messages[4],
        });
        CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 5000);
      } else {
        setNotify({
          status: true,
          type: 'error',
          title: t('Error'),
          message: responseData?.message || "Print fail"
        });
        CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 4000);
      }
    } catch (error) {
      setNotify({
        status: true,
        type: 'error',
        title: t('Error'),
        message: error?.message
      });
      CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 4000);
    }
  };

  // Para resaltar posiciones ganadoras en el ticket
  const selectWinner = (ticket) => {
    if (typeof ticket !== "string" || ticket == null) return null;
    const parts = [];
    let lastIndex = 0;
    const regex = /\[\*([^\]]+)\*\]/g;
    let match, idx = 0;
    while ((match = regex.exec(ticket)) !== null) {
      if (match.index > lastIndex) {
        parts.push(
          <span key={`text_${ticket}_${lastIndex}_${idx}`}>{ticket.slice(lastIndex, match.index)}</span>
        );
        idx++;
      }
      parts.push(
        <span key={`win_${ticket}_${match.index}_${idx}`} className="text-green-900 font-bold bg-green-200">
          {match[1]}&nbsp;&nbsp;&nbsp;&nbsp;
        </span>
      );
      idx++;
      lastIndex = regex.lastIndex;
    }
    if (typeof ticket === "string" && lastIndex < ticket.length) {
      parts.push(
        <span key={`text_${ticket}_${lastIndex}_${idx}`}>{ticket.slice(lastIndex)}</span>
      );
    }
    return parts;
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'won':
      case 1:
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
            <CheckCircle2 size={14} /> {t('Won')}
          </span>
        );
      case 'finalized':
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-red-100 text-red-300 border border-slate-200">
            <XCircle size={14} /> {t('Finalized')}
          </span>
        );
      case 'winner-pending':
      case 3:
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-green-600 text-white border border-slate-200">
            <CheckCircle2 size={14} /> {t('Winner / pending')}
          </span>
        );
      case 'pending':
      case 0:
      default:
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-600 border border-amber-200 animate-pulse">
            <Clock size={14} /> {t('Pending')}
          </span>
        );
    }
  };

  return (
    <div className="w-full bg-[#F9FAFB] p-2 flex flex-col max-h-[100dvh]">
      {notify.status && (
        <Alert
          className="mb-4 fixed !z-[1001] top-[2px] right-[8px] shadow-lg shadow-gray-400"
          typeTitle={notify.type}
          title={notify.title}
        >
          {notify.message}
        </Alert>
      )}
      <div>
        <div style={{ marginBottom: '20px', display: 'none' }}>
          {!device ? (
            <button onClick={conectarImpresora} className="text-orange-700mt-4 bg-amber-50/60 border border-amber-200 rounded-lg p-3 flex items-start gap-2.5 text-[12px] text-amber-800 leading-relaxed">
              🔌 {t('Connect Ticket Printer')} 🖨
            </button>
          ) : (
            <span style={{ color: 'green' }}>🟢 Conectado a: {device.productName}</span>
          )}
        </div>
      </div>
      <ModalCustom
        open={isModalTicketOpen}
        titleModal={t('Ticket')}
        iconTitle="ticket"
        onClose={() => setIsModalTicketOpen(false)}
        maxWidth="md"
        showBtnClose={true}
        dialogClassName="sm:!px-4 !px-0"
        titleClassName="!px-4"
        className="!p-2 !m-0"
      >
        <button className='float-end w-auto h-[20px] text-green-700' onClick={() => capture()}><FontAwesomeIcon icon="download" className='me-2' />{t('Download')}</button>
        <button className='float-end me-2 w-auto h-[20px] text-blue-700' onClick={() => printTicket()}><FontAwesomeIcon icon="print" className='me-2' />{t('Print')}</button>
        <br />
        <div className="modal-overlay">
          <div className="modal-content" style={{ overflowY: 'auto', maxHeight: '500px' }}>
            <div ref={captureRef} className="clase-de-tu-ticket" style={{ background: 'white' }}>
              <pre
                className="text-black whitespace-pre p-2"
                style={{
                  fontSize: '12px',
                  fontFamily: 'monospace',
                  tabSize: 4,
                  maxHeight: '500px',
                  overflowY: 'auto',
                  minWidth: '320px',
                  maxWidth: '400px',
                }}
              >
                {selectWinner(modalTicketData)}
              </pre>
            </div>
          </div>
        </div>
      </ModalCustom>

      {/* Contenedor con Scroll de las tarjetas de apuestas */}
      <div className="flex-1 overflow-y-auto px-2 space-y-3 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent max-w-full">
        {loading && (
          <div className="flex justify-center items-center w-full py-6">
            <span className="text-gray-400">{t('Loading')}...</span>
          </div>
        )}
        {!loading && bets
          .filter(bet => {
            // Verificar si existe bet.details[0] y comparar typePlay con su type
            if (bet.details && bet.details[0] && bet.details[0].type && typePlay) {
              return bet.details[0].type === typePlay;
            }
            return false;
          })
          .map((bet) => (
            <div
              key={String(bet.id) + '-' + String(bet.serial)}
              className="bg-white rounded-lg p-3.5 border border-gray-100 shadow-xs flex flex-1  sm:flex-wrap sm:justify-between items-start sm:items-center gap-4 transition-all duration-200 hover:border-blue-200 hover:shadow-sm w-full max-w-full overflow-x-auto"
            >
              {/* Detalle Izquierdo: Icono y Nombre del Animalito */}
              <div className="flex justify-between items-center gap-3.5 w-full min-w-0">
                <div className="min-w-0 justify-between flex flex-1 flex-col">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">

                    <div className="flex w-full items-center justify-between">
                      <div className="font-bold text-base text-[#0f172a] truncate">
                        #{bet.serial}
                      </div>
                      {/* Acciones y Estado Derecho */}
                      <div className="flex sm:flex-col items-end justify-between sm:justify-center w-full sm:w-auto gap-2 border-t sm:border-t-0 pt-2 sm:pt-0 border-gray-50 min-w-[96px] sm:min-w-0">
                        {getStatusBadge(
                          bet.status === 1
                            ? 'won'
                            : bet.status === 0
                            ? 'pending'
                            : bet.status === 3
                            ? 'winner-pending'
                            : 'finalized'
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] text-gray-400 font-medium px-1.5 py-0.5 bg-gray-50 rounded border border-gray-100 truncate">
                      {bet.lottery}
                    </span>

                    <span
                      key={`multi_play_${bet.id}_${bet.serial}`}
                      className='bg-blue-50 border-[1px] border-blue-100 px-1 rounded-lg text-blue-500 text-[10px] truncate'
                    >
                      {bet?.draws && bet.draws.length > 1 && (
                        <span>{ t('Multiple play') }</span>
                      )}
                    </span>

                  </div>

                  <div className="rounded-sm flex place-items-center justify-between text-2xl shadow-xs min-h-[3rem]">
                    <img
                      src={
                        bet.folder
                          ? getImage(`logo_${bet.folder}`, `${bet.folder}`)
                          : getImage('lottoactivo', 'lottoactivo')
                      }
                      className="w-12 h-12 object-contain rounded-full"
                      style={{ minWidth: '3rem', minHeight: '3rem', maxWidth: '36px', maxHeight: '36px' }}
                      alt={bet.lottery || 'lottoactivo'}
                    />
                    <div className='justify-end'>
                      <p className="text-xs text-gray-500 mt-0.5 truncate">
                        {t('Amount')}: <span className="font-semibold text-gray-700">{formatAmount(bet.amount, language)}</span>
                      </p>
                      <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                        {bet.prize > 0 && (
                          <>
                            {bet.status ? t('Prize') : t('Potential Prize')}: <span className={bet.status === 1 ? 'text-emerald-600 font-bold' : 'text-black font-bold'}>
                              {formatAmount(bet.prize, language)}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    className="flex w-fit border-[1px] border-white text-[11px] text-gray-400 hover:text-blue-400 px-1 rounded-lg mt-1"
                    onClick={() => viewTicket(bet.serial)}
                  >
                    <FontAwesomeIcon icon="list" className="me-2" />
                    <span>{t('View ticket')}</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        }

        {!loading && bets.length === 0 && (
          <div className='mt-8 grid place-items-center w-full'>
            <FontAwesomeIcon icon="warning" className='flex text-4xl text-yellow-400' />
            <span className="flex text-center text-gray-400 py-4">{t('No bets to show')}.</span>
            {/* <NavLink
              href={route('room')}
              active={route().current('room')}
            >
              <button className="mt-8 w-fit flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-white bg-blue-50 hover:bg-blue-600 border border-blue-100 hover:border-blue-600 px-3 py-1.5 rounded-md transition-all duration-200 shadow-2xs">
                {t('I want to place a bet')}
              </button>
            </NavLink> */}
          </div>
        )}
      </div>

      <div className="mt-4 pr-6 justify-between">
        {/* Solo mostrar resumen si hay apuestas filtradas */}
        {(() => {
          // Filtrar apuestas por typePlay
          const filteredBets = bets.filter(
            bet => Array.isArray(bet.details) && bet.details.some(detail => detail.type === typePlay)
          );


          if (filteredBets.length === 0) {
            // Si no hay apuestas filtradas, no mostrar los totales
            return null;
          }

          // Calcular totales filtrados
          const totalAmountFiltered = filteredBets.reduce((acc, bet) => acc + (parseFloat(bet.amount) || 0), 0);
          const totalPrizeFiltered = filteredBets.reduce((acc, bet) => acc + (bet.status === 1 ? (parseFloat(bet.prize) || 0) : 0), 0);

          return (
            <div className='text-xs text-end gap-2 items-center'>
              <div className='text-gray-600 font-bold'>
                {t('Total bet')}: <span className='text-blue-600'>{formatAmount(totalAmountFiltered, language)}</span>
              </div>
              <div className='text-gray-600 font-bold'>
                {t('Winning tickets')}: <span className='text-green-600'>{formatAmount(totalPrizeFiltered, language)}</span>
              </div>
              <div className='text-gray-600 font-bold'>
                {t('Balance')}: <span className={totalAmountFiltered - totalPrizeFiltered > 0 ? 'text-green-600' : 'text-red-600'}>
                  {formatAmount(totalAmountFiltered - totalPrizeFiltered, language)}
                </span>
              </div>
            </div>
          );
        })()}
        <NavLink
          href={route('plays')}
          active={route().current('plays')}
        >
          <button className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-white hover:bg-gray-50 border border-gray-100 px-3 py-1.5 rounded-lg shadow-3xs transition-all">
            <Search size={12} /> {t('View full history')}
          </button>
        </NavLink>
      </div>
    </div>
  );
}
