import React, { useState, useRef, useCallback } from 'react';
import { Clock, CheckCircle2, XCircle, Search, Ban } from 'lucide-react';
import { useTranslation } from "@/TranslationContext";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { formatAmount, formatDate } from "@/Utils/Formats";
import Alert from "@/Components/Alert";
import NavLink from '@/Components/NavLink';
import ModalCustom from "@/Components/ModalCustom";
import html2canvas from 'html2canvas';

export default function RecentBets({ dataBets, dataLottery }) {
  const { t, language } = useTranslation();
  const [isModalTicketOpen, setIsModalTicketOpen] = useState(false);
  const [printSelected, setPrintSelected] = useState(null);
  const [notify, setNotify] = useState({});
  const messages = [
    "The printer is not connected. Please click on 'Connect Printer'",
    "The printer could not be connected",
    "Alert: The printer is out of paper",
    `${printSelected}`,
    "Printed ticket!"
  ];
  // fix: use state for modalTicketData and ticketCurrent
  const [modalTicketData, setModalTicketData] = useState('');
  const [ticketCurrent, setTicketCurrent] = useState('');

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

  let baseUrl;
  try {
    baseUrl = new URL('../../../img/', import.meta.url).href;
  } catch {
    baseUrl = '/img/lottoactivo';
  }

  // Calcular el monto total de jugada y el monto total de ganancia
  const totalAmount = dataBets.reduce((acc, bet) => acc + (Number(bet.amount) || 0), 0);
  const totalPrize = dataBets.reduce((acc, bet) => acc + (Number(bet.prize) || 0), 0);

  const viewTicket = async (serial) => {
    const apiUrl = '/roullete/view-ticket';
    try {
      const response = await axios.get(apiUrl, { params: { serial } });
      const responseData = response?.data;
      if (responseData?.success === true) {
        setModalTicketData(responseData?.ticket);
        setTicketCurrent(serial);
        setIsModalTicketOpen(true);
      } else {
        console.log(responseData?.message);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const [device, setDevice] = useState(null);
  let CLEARTIME;
  // 2. Función para conectar la impresora (Se ejecuta al pulsar un botón de "Conectar")
  const conectarImpresora = async () => {
    clearTimeout(CLEARTIME);
    try {
      // Abre el selector nativo del navegador para elegir el dispositivo USB
      const selectedPrint = await navigator.usb.requestDevice({ filters: [] });
      await selectedPrint.open();
      await selectedPrint.selectConfiguration(1);
      await selectedPrint.claimInterface(0);

      // Guardamos el objeto en el estado de React
      setDevice(selectedPrint);
      setPrintSelected(selectedPrint.productName);
      setNotify({
        status: true,
        type: 'error',
        title: t('Error'),
        message: messages[3],
      });
      CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 8000);
    } catch (error) {
      console.error("Error al emparejar el dispositivo USB:", error);
      setNotify({
        status: true,
        type: 'error',
        title: t('Error'),
        message: messages[1],
      });
      CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 8000);
    }
  };

  // 3. Tu función modificada (Ahora ya reconoce a 'device' desde el estado)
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

        // Verificar papel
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
          CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 8000);
          return;
        }

        // Imprimir ticket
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
        CLEARTIME = setTimeout(() => { setNotify({ status: false }); }, 8000);
      } else {
        console.log(responseData?.message);
      }
    } catch (error) {
      console.log(error);
    }
  };

  // 'selectWinner' - fixes for unique key in a flat way based on ticket + part index
  const selectWinner = (ticket) => {
    if (typeof ticket !== "string" || ticket == null) {
      return null;
    }
    const parts = [];
    let lastIndex = 0;
    const regex = /\[\*([^\]]+)\*\]/g;
    let match;
    let idx = 0;
    while ((match = regex.exec(ticket)) !== null) {
      if (match.index > lastIndex) {
        parts.push(
          // Key includes the main ticket string, a separator, and the part index for stable unique keys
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

  const selectLottery = useCallback((id) => {
    if (!Array.isArray(dataLottery)) return null;
    return dataLottery.find((l) => l.id === id) || null;
  }, [dataLottery]);

  const getStatusBadge = (status) => {

    switch (status) {
      case 'won':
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
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-green-600 text-white border border-slate-200">
            <CheckCircle2 size={14} /> {t('Winner / pending')}
          </span>
        );
      case 'canceled':
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-600 text-white border border-slate-200">
            <Ban size={14} /> {t('Canceled')}
          </span>
        );
      case 'pending':
      default:
        return (
          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-600 border border-amber-200 animate-pulse">
            <Clock size={14} /> {t('Pending')}
          </span>
        );
    }
  };

  return (
    <div className="w-full bg-[#f4f6fa] rounded-xl p-5 border border-gray-200 shadow-sm flex flex-col !h-[80dvh]">
      {notify.status && (
        <Alert
          className="mb-4 fixed !z-[1001] top-[2px] right-[8px] shadow-lg shadow-gray-400"
          typeTitle={notify.type}
          title={t(notify.title)}
        >
          {t(notify.message)}
        </Alert>
      )}
      <div>
        {/* 4. Interfaz de usuario obligatoria para WebUSB */}
        <div style={{ marginBottom: '20px' }}>
          {!device ? (
            <button onClick={conectarImpresora} className="text-orange-700mt-4 bg-amber-50/60 border border-amber-200 rounded-lg p-3 flex items-start gap-2.5 text-[12px] text-amber-800 leading-relaxed">
              🔌 {t('Connect Ticket Printer')} 🖨
            </button>
          ) : (
            <span style={{ color: 'green' }}>🟢 Conectado a: {device.productName}</span>
          )}
        </div>
      </div>
      {/* Modal de ticket */}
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

      {/* Encabezado */}
      <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-[#1e293b]">
          {t('My latest bets')} <span className='text-blue-600 font-bold'>({t('Little animals')})</span>
        </h2>
        <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded-md border border-gray-100 font-medium">
          {t('Today')}: {formatDate(new Date(), language)}
        </span>
      </div>

      {/* Contenedor con Scroll de las tarjetas de apuestas */}
      <div className="flex-1 overflow-y-auto pr-2 space-y-3 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent max-w-full">
        {dataBets.map((bet) => (
          <div
            key={String(bet.id) + '-' + String(bet.serial)}
            className="bg-white rounded-lg p-3.5 border border-gray-100 shadow-xs flex flex-row items-center gap-4 transition-all duration-200 hover:border-blue-200 hover:shadow-sm overflow-x-auto"
          >
            {/* Imagen a la izquierda, detalles en todo el ancho disponible a la derecha */}
            <div className="flex-shrink-0 rounded-full bg-slate-50 border border-gray-100 flex items-center justify-center text-2xl shadow-xs w-12 h-12 min-w-[3rem] min-h-[3rem] max-w-[36px] max-h-[36px]">
              <img
                src={
                  bet.details && bet.details[0]?.lottery_id && selectLottery(bet.details[0].lottery_id)
                    ? `${baseUrl}/${selectLottery(bet.details[0].lottery_id).folder}/logo_${selectLottery(bet.details[0].lottery_id).folder}.png`
                    : '/img/lottoactivo/lottoactivo.png'
                }
                className="w-12 h-12 object-contain rounded-full"
                style={{ minWidth: '3rem', minHeight: '3rem', maxWidth: '36px', maxHeight: '36px' }}
                alt="lottery-logo"
              />
            </div>
            <div className="flex flex-col flex-1  min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-base text-[#0f172a] truncate">
                  #{bet.serial}
                </h3>
                <span className="text-[10px] text-gray-400 font-medium px-1.5 py-0.5 bg-gray-50 rounded border border-gray-100 truncate">
                  {bet.lottery}
                </span>
                {bet?.draws && bet.draws.length > 1 && (
                  <span
                    key={`multi_play_${bet.id}_${bet.serial}`}
                    className='bg-blue-50 border-[1px] border-blue-100 px-1 rounded-lg text-blue-500 text-[10px] truncate'
                  >
                    {t('Multiple play')}
                  </span>
                )}
              </div>
              <div className="text-xs text-gray-500 mt-0.5 truncate">
                {t('Amount')}: <span className="font-semibold text-gray-700">{formatAmount(bet.amount, language)}</span>
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5 truncate">
                {bet.prize > 0 && (
                  <>
                    {bet.status ? t('Prize') : t('Potential Prize')}: <span className={bet.status === 1 ? 'text-emerald-600 font-bold' : 'font-medium'}>
                      {formatAmount(bet.prize, language)}
                    </span>
                  </>
                )}
              </div>
              <div className='flex flex-wrap w-full justify-between mt-2'>
                <button
                  className="text-[11px] text-gray-600 hover:text-blue-400 hover:border-blue-200 rounded-lg"
                  onClick={() => viewTicket(bet.serial)}
                >
                  <FontAwesomeIcon icon="list" className="me-2" />
                  <span>{t('View ticket')}</span>
                </button>
                <div className="flex sm:flex-col items-end justify-between sm:justify-center w-full sm:w-auto gap-2 border-t sm:border-t-0 pt-2 sm:pt-0 border-gray-50 min-w-[96px] sm:min-w-0">
                  { bet.canceled  ? getStatusBadge('canceled'): getStatusBadge(bet.status === 1 ? 'won' : (bet.status === 0) ? 'pending' : (bet.status === 3) ? 'winner-pending' : 'finalized')}
                </div>
              </div>
            </div>
          </div>
        ))}

        {
          dataBets.length === 0 && (
            <div className='mt-8 grid place-items-center w-full'>
              <FontAwesomeIcon icon="warning" className='flex text-4xl text-yellow-400' />
              <span className="flex text-center text-gray-400 py-4">{t('No bets to show')}.</span>
              <NavLink
                href={route('room')}
                active={route().current('room')}
              >
                <button className="mt-8 w-fit flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-white bg-blue-50 hover:bg-blue-600 border border-blue-100 hover:border-blue-600 px-3 py-1.5 rounded-md transition-all duration-200 shadow-2xs">
                  {t('I want to place a bet')}
                </button>
              </NavLink>
            </div>
          )
        }
      </div>


      {/* Pie del Módulo */}
      <div className="mt-4 flex flex-wrap justify-between">
        <div className='flex text-xs justify-between gap-20 items-center'>
          <span className='text-gray-600 font-bold'>{t('Total bet')}: <span className='text-blue-600'>{ formatAmount(totalAmount)}</span></span>
          <span className='text-gray-600 font-bold'>{t('Winning tickets')}: <span className='text-green-600'>{ formatAmount(totalPrize)}</span></span>
          <span className='text-gray-600 font-bold'>{t('Balance')}: <span className={totalAmount - totalPrize > 0 ? 'text-green-600' : 'text-red-600'}>{ formatAmount(totalAmount - totalPrize)}</span></span>
        </div>
        <NavLink
          href={route('plays')}
          active={route().current('plays')}
        >
          <button className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-white hover:bg-gray-50 border border-gray-100 px-3 py-1.5 rounded-lg shadow-3xs transition-all">
            <Search size={12} /> { t('View full history')}
          </button>
        </NavLink>
      </div>
    </div>
  );
}
