import React, { useState, useEffect, useRef } from 'react';
import {
  Trash2, Ticket as TicketIcon, Plus, CheckSquare, Square, Loader2,
  X, FileText, BarChart3, RefreshCw, ChevronDown, ChevronUp, Hash,
  Search, CheckCircle2, Ban, DollarSign, AlertCircle,
  TimerOff
} from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { useTranslation } from '@/TranslationContext';
import { getImage } from "@/Utils/GetImages";
import { formatAmount } from "@/Utils/Formats";
import axios from 'axios';
import TripleResults from './TripleResults';
import ModalCustom from "@/Components/ModalCustom";
import html2canvas from 'html2canvas';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

// Utility: getDrawDisplayTime
function getDrawDisplayTime(obj) {
  if (!obj) return '';
  if (obj.draw) return obj.draw;
  if (obj.draw_time) {
    const dtStr = obj.draw_time;
    if (/^\d{2}:\d{2}(:\d{2})?$/.test(dtStr)) {
      const [h, m] = dtStr.split(':');
      const d = new Date();
      d.setHours(Number(h), Number(m), 0);
      return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
    }
    return obj.draw_time;
  }
  return '';
}

// Group bets by draw and number
function groupBetsByDrawAndNumber(bets) {
  if (!Array.isArray(bets)) return [];
  let grouping = {};
  bets.forEach(b => {
    const drawTime = b.raffle && b.raffle.draw_time
      ? b.raffle.draw_time
      : b.draw_time
        ? b.draw_time
        : null;
    const draw = b.raffle && b.raffle.draw ? b.raffle.draw : b.draw || null;
    const drawKey = draw || drawTime || '-';

    if (!grouping[drawKey]) grouping[drawKey] = {
      draw, drawTime,
      numbers: {}
    };
    if (!grouping[drawKey].numbers[b.number]) grouping[drawKey].numbers[b.number] = [];
    grouping[drawKey].numbers[b.number].push(b);
  });
  return Object.entries(grouping).map(([drawKey, {draw, drawTime, numbers}]) => ({
    drawKey,
    draw,
    drawTime,
    numbers: Object.entries(numbers).map(([num, bets]) => ({ number: num, bets }))
  }));
}

// Modal for Today's Registered Tickets (listado tickets de hoy)
function TicketsTodayModalContent({
  dailyData,
  lotteryKeys,
  selectedLotteryFilter,
  setSelectedLotteryFilter,
  expandedTicketId,
  toggleTicketDetails,
  renderStatusBadge,
  onClose,
}) {
  const { t, language } = useTranslation();

  // BEGIN CHANGES: add state for sub-modal ticket preview (ticket PDF/html preview)
  const [isModalTicketOpen, setIsModalTicketOpen] = useState(false);
  const [modalTicketData, setModalTicketData] = useState(null);
  const [ticketCurrent, setTicketCurrent] = useState(null);
  // For optional capture/download features

  const captureRef = useRef(null);

  const capture = async () => {
    const element = captureRef.current;
    if (!element) return;

    try {
      const canvas = await html2canvas(element, {
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        scale: 1,
        windowHeight: element.scrollHeight, // 👈 2) Fuerza el alto real
        height: element.scrollHeight,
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
    } catch (error) {
      console.error("Error al generar la imagen:", error);
    }
  };

  const selectWinner = (ticket) => {

    if (typeof ticket !== "string" || ticket == null) {
      return null;
    }
    const parts = [];
    let lastIndex = 0;
    const regex = /\[\*([^\]]+)\*\]/g;
    let match;
    let key = 0;
    while ((match = regex.exec(ticket)) !== null) {
      if (match.index > lastIndex) {
        parts.push(ticket.slice(lastIndex, match.index));
      }
      parts.push(
        <span key={key++} className="text-green-900 font-bold bg-green-200">
          {match[1]}&nbsp;&nbsp;&nbsp;&nbsp;
        </span>
      );
      lastIndex = regex.lastIndex;
    }
    if (typeof ticket === "string" && lastIndex < ticket.length) {
      parts.push(ticket.slice(lastIndex));
    }
    return parts;
  };

  // Function to open the modal and load ticket preview
  // (kept local for this modal only)
  const viewTicketLocal = async (ticket_code = null) => {
    if (!ticket_code) return;
    let url = '/triple-lotteries/preview-ticket';
    if (ticket_code) {
      url += `?ticket=${ticket_code}`;
    }
    try {
      const response = await axios.get(url);
      setModalTicketData(response?.data?.ticket);
      setTicketCurrent(ticket_code);
      setIsModalTicketOpen(true);
    } catch (error) {
      if (error.response && error.response.status === 404) {
        alert('Ticket no encontrado o no pertenece al usuario autentificado.');
      } else {
        alert('Ocurrió un error al obtener el ticket.');
      }
    }
  };

  return (
    <div className="p-0 flex flex-col h-[85dvh] overflow-auto">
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
        <button className='float-end w-auto h-[20px] text-green-700' onClick={capture}>
          <FontAwesomeIcon icon="download" className='me-2' />{t('Download')}
        </button>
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
                { selectWinner(modalTicketData) }
              </pre>
            </div>
          </div>
        </div>
      </ModalCustom>
      <div className="p-4 text-gray-900 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold text-sm uppercase tracking-wider">{t("Today's Registered Tickets")}</h3>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-white p-1 rounded transition-all"
        >
          <X className="w-5 h-5" />
        </button>
      </div>


      {/* Modal Tabs Bar */}
<div className="bg-slate-100 border-b border-slate-200 px-4 pt-3 flex flex-wrap gap-2 shrink-0">
  <button
    type="button"
    onClick={() => setSelectedLotteryFilter('ALL')}
    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
      selectedLotteryFilter === 'ALL'
        ? 'bg-white border-blue-600 text-blue-600 shadow-sm'
        : 'bg-[#fff] border-gray-200 text-slate-500 hover:text-slate-800 hover:bg-slate-200/60'
    }`}
  >
    {t("All Lotteries")}
  </button>
  {lotteryKeys.map((key) => {
    const count = dailyData.tickets_by_lottery[key]?.length || 0;
    const isSelected = String(selectedLotteryFilter) === String(key);

    return (
      <button
        key={key}
        type="button"
        onClick={() => setSelectedLotteryFilter(key)}
        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
          isSelected
            ? 'bg-white border-blue-600 text-blue-600 shadow-sm'
            : 'bg-[#fff] border-gray-200 text-slate-500 hover:text-slate-800 hover:bg-slate-200/60'
        }`}
      >
        <span>{key}</span>
        <span
          className={`px-1.5 py-0.5 text-[10px] rounded-full ${
            isSelected ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-600'
          }`}
        >
          {count}
        </span>
      </button>
    );
  })}
</div>

<div className="p-4 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">
  {lotteryKeys.length === 0 ? (
    <div className="text-center py-12 text-slate-400 text-xs">
      {t("No tickets generated today.")}
    </div>
  ) : (
    lotteryKeys
      .filter((key) => selectedLotteryFilter === 'ALL' || String(selectedLotteryFilter) === String(key))
      .map((lotteryName) => {
        const ticketsList = dailyData.tickets_by_lottery[lotteryName] || [];
        if (ticketsList.length === 0) return null;

        return (
          <div key={lotteryName} className="space-y-2">
            <div className="flex justify-between items-center px-1">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500">{lotteryName}</h4>
              <span className="text-[11px] text-slate-400 font-semibold">{ticketsList.length} {t("ticket(s)")}</span>
            </div>
            <div className="bg-white rounded-lg border border-slate-200 divide-y divide-slate-100 shadow-sm">
              {ticketsList.map((tck) => {
                const isExpanded = expandedTicketId === tck.id;

                // 1. CONDICIÓN 1: Filtrar jugadas pertenecientes estrictamente a esta Lotería
                const filteredBetsByLottery = (tck.bets || []).filter((bet) => {
                  const betLottery =
                    bet.raffle?.lottery?.name ||
                    bet.lottery_name ||
                    bet.lottery?.name;

                  return !betLottery || String(betLottery).toUpperCase() === String(lotteryName).toUpperCase();
                });

                // Suma total por lotería (usando IDs únicos para evitar multiplicaciones)
                const totalLotteryAmount = (() => {
                  const seenBetIds = new Set();
                  return filteredBetsByLottery.reduce((sum, bet) => {
                    const betId = bet.id || JSON.stringify(bet);
                    if (!seenBetIds.has(betId)) {
                      seenBetIds.add(betId);
                      return sum + (parseFloat(bet.amount) || 0);
                    }
                    return sum;
                  }, 0);
                })();

                return (
                  <div key={tck.id} className="transition-all">
                    <button
                      type="button"
                      onClick={() => toggleTicketDetails(tck.id)}
                      className={`w-full p-3 flex items-center justify-between text-left hover:bg-blue-50/50 transition-colors ${
                        isExpanded ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-slate-100 text-slate-600 font-mono text-xs font-bold flex items-center gap-1 border border-slate-200">
                          <Hash className="w-3.5 h-3.5 text-blue-600" />
                          <span
                            className="cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              viewTicketLocal(tck.ticket_code);
                            }}
                          >
                            {tck.ticket_code}
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-800">
                              {t("Ticket")} #{tck.ticket_code}
                            </span>
                            {renderStatusBadge(tck.status, tck.paid_at)}
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {t("Time")}: {new Date(tck.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {
                              new Set(filteredBetsByLottery.map((bet) => bet.number)).size
                            }{' '}
                            {new Set(filteredBetsByLottery.map((bet) => bet.number)).size === 1
                              ? t('bet')
                              : t('bets')}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="text-xs font-bold text-emerald-700 block">
                            {formatAmount(totalLotteryAmount, language)}
                          </span>
                          <span className="text-[10px] text-blue-600 font-semibold hover:underline">
                            {isExpanded ? t('Hide numbers') : t('Show numbers')}
                          </span>
                        </div>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="p-3 bg-slate-50 border-t border-slate-100 space-y-2 text-xs">
                        <div className="text-[11px] font-bold text-slate-500 tracking-wider justify-between flex">
                          <span className="uppercase">{t('Played Numbers Detail:')}</span>
                          <span
                            className="text-blue-600 hover:text-blue-400 cursor-pointer"
                            onClick={() => viewTicketLocal(tck.ticket_code)}
                          >
                            <FontAwesomeIcon icon="ticket" /> {t('View ticket')}
                          </span>
                        </div>
                        <div className="space-y-4">
                          {(() => {
                            // 2. CONDICIÓN 2: Agrupar por SORTEO basándonos SOLO en las apuestas de esta lotería
                            const grouped = groupBetsByDrawAndNumber(filteredBetsByLottery);

                            const sortDraw = (arr) => {
                              const parseTime = (str) => {
                                if (!str) return 0;
                                const parts = str.split(':').map(Number);
                                if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
                                if (parts.length === 2) return parts[0] * 3600 + parts[1] * 60;
                                return 0;
                              };
                              return arr.sort((a, b) => parseTime(a.drawTime || a.drawKey) - parseTime(b.drawTime || b.drawKey));
                            };

                            return sortDraw(grouped).map(({ drawKey, draw, drawTime, numbers }) => {
                              let displayDraw = '';
                              if (draw || drawTime) {
                                displayDraw = getDrawDisplayTime({ draw, draw_time: drawTime });
                              } else {
                                displayDraw = drawKey;
                              }

                              return (
                                <div
                                  key={drawKey}
                                  className="rounded border border-slate-200 bg-white px-3 pb-2 pt-2 shadow-2xs"
                                >
                                  {/* Encabezado del SORTEO */}
                                  <div className="font-bold text-slate-700 text-[11px] uppercase tracking-wider mb-2 flex items-center gap-2">
                                    <span className="text-blue-700">
                                      {t('Draw')}: {displayDraw}
                                    </span>
                                    <span className="text-slate-400 font-medium ml-2">
                                      {numbers.length} {numbers.length === 1 ? t('bet') : t('bets')}
                                    </span>
                                  </div>

                                  {/* Grid de NÚMEROS */}
                                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-1.5">
                                    {numbers.map(({ number, bets }) => {
                                      // 3. CONDICIÓN 3: Sumar las apuestas que vienen en el array `bets`
                                      // evitando contar el mismo ID de apuesta más de una vez.
                                      const seenBetIds = new Set();
                                      const totalAmount = (bets || []).reduce((acc, b) => {
                                        const betId = b.id || JSON.stringify(b);
                                        if (!seenBetIds.has(betId)) {
                                          seenBetIds.add(betId);
                                          return acc + (parseFloat(b.amount) || 0);
                                        }
                                        return acc;
                                      }, 0);

                                      const amount = totalAmount.toFixed(2);

                                      if (parseFloat(amount) <= 0) return null;

                                      return (
                                        <div
                                          key={`${lotteryName}-${drawKey}-${number}`}
                                          className="flex flex-row border border-slate-100 rounded p-1 items-center bg-slate-50 justify-center"
                                        >
                                          <span className="font-mono font-bold text-blue-700 text-base block mr-4">
                                            {number}
                                          </span>
                                          x
                                          <span className="font-semibold text-slate-700 text-sm block ml-4">
                                            {formatAmount(amount, language)}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            });
                          })()}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })
  )}
</div>



      <div className="p-3 bg-white border-t border-slate-200 text-right shrink-0">
        <button
          onClick={onClose}
          className="px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-all"
        >
          {t('Close')}
        </button>
      </div>
    </div>
  );
}

// Modal for Search & Manage Ticket updated to define viewTicket inline & locally here
function SearchManageTicketModalContent({
  searching,
  searchCode,
  setSearchCode,
  handleSearchTicket,
  searchedTicket,
  renderStatusBadge,
  handleCancelTicket,
  handlePayTicket,
  actionLoading,
  setIsSearchModalOpen,
  setSearchedTicket,
}) {
  const { t, language } = useTranslation();

  // Define state for ticket preview
  const [isModalTicketOpen, setIsModalTicketOpen] = useState(false);
  const [modalTicketData, setModalTicketData] = useState(null);
  const [ticketCurrent, setTicketCurrent] = useState(null);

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

  const selectWinner = (ticket) => {
    if (typeof ticket !== "string" || ticket == null) {
      return null;
    }
    const parts = [];
    let lastIndex = 0;
    const regex = /\[\*([^\]]+)\*\]/g;
    let match;
    let key = 0;
    while ((match = regex.exec(ticket)) !== null) {
      if (match.index > lastIndex) {
        parts.push(ticket.slice(lastIndex, match.index));
      }
      parts.push(
        <span key={key++} className="text-green-900 font-bold bg-green-200">
          {match[1]}&nbsp;&nbsp;&nbsp;&nbsp;
        </span>
      );
      lastIndex = regex.lastIndex;
    }
    if (typeof ticket === "string" && lastIndex < ticket.length) {
      parts.push(ticket.slice(lastIndex));
    }
    return parts;
  };

  const viewTicket = async (ticket_code = null) => {
    if (!ticket_code) return;
    let url = '/triple-lotteries/preview-ticket';
    if (ticket_code) {
      url += `?ticket=${ticket_code}`;
    }
    try {
      const response = await axios.get(url);
      setModalTicketData(response?.data?.ticket);
      setTicketCurrent(ticket_code);
      setIsModalTicketOpen(true);
    } catch (error) {
      if (error.response && error.response.status === 404) {
        alert('Ticket no encontrado o no pertenece al usuario autentificado.');
      } else {
        alert('Ocurrió un error al obtener el ticket.');
      }
    }
  };

  const drawActiveDate = (dateDraw) => {
    if (Array.isArray(dateDraw.bets) && dateDraw.bets.length > 0) {
        // Get all valid draw times (with a valid raffle and draw_time)
        const drawTimes = dateDraw.bets
            .map(bet => {
                if (bet.raffle && bet.raffle.draw_time) {
                    // Parse draw_time "HH:mm:ss"
                    const [h, m, s] = bet.raffle.draw_time.split(":").map(Number);
                    // Set date to today for comparison
                    const now = new Date();
                    const drawDate = new Date(
                        now.getFullYear(),
                        now.getMonth(),
                        now.getDate(),
                        h,
                        m,
                        s || 0,
                        0
                    );
                    return {
                        bet,
                        drawDate,
                        drawTimeStr: bet.raffle.draw_time,
                        display: bet.raffle.draw, // e.g. "10:10 PM"
                        lotteryName: bet.raffle.lottery?.name
                    };
                }
                return null;
            })
            .filter(Boolean);

        if (drawTimes.length > 0) {
            drawTimes.sort((a, b) => a.drawDate - b.drawDate);
            // Get the first
            const first = drawTimes[0];
            const now = new Date();
            const isUpcoming = first.drawDate.getTime() >= now.getTime();
            return  isUpcoming;
        }
    }
  };

  return (
    <div className="p-0 flex flex-col h-[85dvh] overflow-auto">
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
        <button className='float-end w-auto h-[20px] text-green-700' onClick={capture}>
          <FontAwesomeIcon icon="download" className='me-2' />{t('Download')}
        </button>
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
                { selectWinner(modalTicketData) }
              </pre>
            </div>
          </div>
        </div>
      </ModalCustom>
      {/* Header */}
      <div className="p-4 text-black flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Search className="w-5 h-5 text-blue-400" />
          <h3 className="font-bold text-sm uppercase tracking-wider">{t('Search & Manage Ticket')}</h3>
        </div>
        <button
          onClick={() => {
            setIsSearchModalOpen(false);
            setSearchedTicket(null);
            setSearchCode('');
          }}
          className="text-slate-400 hover:text-white p-1 rounded transition-all"
        >
          <X className="w-5 h-5" />
        </button>
      </div>


      {/* Search Input Bar */}
      <div className="p-4 bg-slate-50 border-b border-slate-200">
        <form onSubmit={handleSearchTicket} className="flex gap-2">
          <input
            type="text"
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder={t("Enter Ticket Code (Ex: 1002)...")}
            className="flex-1 font-mono font-bold text-sm px-3 py-2 border rounded-lg border-slate-300 focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={searching || !searchCode.trim()}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white px-5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 shadow transition-all"
          >
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {t("Search")}
          </button>
        </form>
      </div>

      {/* Result Body */}
      <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto flex-1">
        {!searchedTicket ? (
          <div className="text-center py-10 text-slate-400 text-xs">
            {t("Enter a ticket code to manage status or declare prize.")}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Ticket Details similar to TicketsTodayModalContent */}
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex flex-col space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-base text-slate-700">#{searchedTicket.ticket_code}</span>
                  {renderStatusBadge(searchedTicket.status, searchedTicket.paid_at)}
                </div>
                <span className="text-xs text-slate-400">{t("Date")}: {new Date(searchedTicket.created_at).toLocaleString()}</span>
                <span className="text-[11px] text-slate-400">{t("Seller")}: {searchedTicket.user?.name || '-'}</span>
                {searchedTicket.cancel_reason && (
                  <span className="text-xs text-rose-800 font-semibold">{t("Cancelled")}: {searchedTicket.cancel_reason}</span>
                )}
              </div>
              <div className="text-right">
                <span className="text-[11px] text-slate-400 uppercase block">{t("Total Ticket")}</span>
                <span className="text-2xl font-bold text-emerald-700">
                  {formatAmount(searchedTicket.total_amount, language)}
                </span>
              </div>
            </div>
            {/* Ticket Actions */}
            <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-lg flex flex-wrap gap-2 justify-between items-center">
              <span className="text-xs font-bold text-amber-900">{t("Available Actions:")}</span>
              <div className="flex gap-2">

                  <button
                    type="button"
                    onClick={() => viewTicket(searchedTicket.ticket_code)}
                    disabled={actionLoading}
                    className="px-3 py-1.5 bg-slate-600 hover:bg-slate-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-md flex items-center gap-1.5 shadow-xs transition-all"
                  >
                    <FontAwesomeIcon icon="ticket" className="w-3.5 h-3.5" />
                    {t("View Ticket")}
                  </button>

                {searchedTicket.status === 'active' && drawActiveDate(searchedTicket) && (
                  <button
                    type="button"
                    onClick={() => handleCancelTicket(searchedTicket.id)}
                    disabled={actionLoading}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-md flex items-center gap-1.5 shadow-xs transition-all"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    {t("Cancel Ticket")}
                  </button>
                )}
                {searchedTicket.status === 'won' && searchedTicket.paid_at === null && (
                  <button
                    type="button"
                    onClick={() => handlePayTicket(searchedTicket.id)}
                    disabled={actionLoading}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-md flex items-center gap-1.5 shadow-xs transition-all"
                  >
                    <DollarSign className="w-3.5 h-3.5" />
                    {t("Pay Winner")}
                  </button>
                )}
              </div>
            </div>
            {/* Bets by Draw - corregido para mostrar todas las apuestas */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {t("Played Bets")} ({searchedTicket.bets ? searchedTicket.bets.length : 0})
              </h4>
              <div className="border border-slate-200 rounded-lg overflow-hidden p-2">
                <div className="space-y-4">
                  {(() => {
                    // Agrupa las apuestas por Lotería + Sorteo + Hora, para asegurar que cada combinación sea único grupo
                    const bets = searchedTicket.bets || [];
                    // Creamos una estructura de { [lotteryId_drawTime]: [bets] }
                    const groupBy = {};
                    bets.forEach(bet => {
                      // Usar: LoteríaId + SorteoId + Hora
                      const lotteryId = bet.raffle?.lottery?.id || bet.raffle?.lottery_id || bet.lottery?.id || bet.lottery_id;
                      const raffleId = bet.raffle?.id || bet.raffle_id;
                      const drawTime = bet.raffle?.draw_time || (bet.raffle && bet.raffle.draw) || '';
                      const key = [lotteryId, raffleId, drawTime].join('_');
                      if (!groupBy[key]) {
                        groupBy[key] = {
                          lottery: bet.raffle?.lottery || bet.lottery,
                          raffle: bet.raffle,
                          draw: bet.raffle?.draw || bet.raffle?.draw_time || '',
                          drawTime: bet.raffle?.draw_time || '',
                          raffleId: raffleId,
                          bets: []
                        };
                      }
                      groupBy[key].bets.push(bet);
                    });
                    // Convertimos en array
                    const groupedArray = Object.values(groupBy);

                    // Ordenamos por drawTime (hora) si existe
                    const parseTime = (str) => {
                      if (!str) return 0;
                      const parts = str.split(':').map(Number);
                      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
                      else if (parts.length === 2) return parts[0] * 3600 + parts[1] * 60;
                      else return 0;
                    };
                    groupedArray.sort((a, b) => parseTime(a.drawTime || a.draw) - parseTime(b.drawTime || b.draw));

                    return groupedArray.map((group, idx) => {
                      // Agrupamos apuestas por número (en la misma lotería y sorteo)
                      const betsByNumber = {};
                      group.bets.forEach(bet => {
                        if (!betsByNumber[bet.number]) {
                          betsByNumber[bet.number] = 0;
                        }
                        betsByNumber[bet.number] += parseFloat(bet.amount) || 0;
                      });

                      // Nombre lotería/sorteo
                      const lotteryName = group.lottery?.name || t('Lottery');
                      const drawLabel = group.raffle?.draw || group.draw || group.drawTime;
                      const displayDraw = drawLabel;

                      return (
                        <div key={idx} className="mb-2">
                          <div className='flex justify-between'>
                            <div className="text-xs text-slate-400 mb-1">
                              {lotteryName}
                            </div>
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-xs font-bold text-blue-700 uppercase">
                                {t('Draw')}: {displayDraw}
                              </span>
                              <span className="text-xs text-slate-400 font-medium">
                                {Object.keys(betsByNumber).length} {Object.keys(betsByNumber).length === 1 ? t('bet') : t('bets')}
                              </span>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-1.5">
                            {Object.entries(betsByNumber).map(([number, totalAmount]) => (
                              <div key={number} className="flex flex-row border border-slate-100 rounded p-1 items-center bg-slate-50 justify-center">
                                <span className="font-mono font-bold text-blue-700 text-base block mr-4">
                                  {number}
                                </span>
                                x
                                <span className="font-semibold text-slate-700 text-sm block ml-4">
                                  {formatAmount(totalAmount, language)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="p-3 bg-white border-t border-slate-200 text-right">
        <button
          onClick={() => {
            setIsSearchModalOpen(false);
            setSearchedTicket(null);
            setSearchCode('');
          }}
          className="px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-all"
        >
          {t('Close')}
        </button>
      </div>
    </div>
  );
}

export default function TripleLotteriesApp() {
  const { t, language } = useTranslation();

  // Dynamic States from Server
  const [tripleLotteries, setTripleLotteries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSales, setShowSales] = useState(false);

  // Daily Summary & Tickets Modal States
  const [dailyData, setDailyData] = useState({ daily_summary: [], tickets_by_lottery: {}, grand_total: 0 });
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLotteryFilter, setSelectedLotteryFilter] = useState('ALL');
  const [expandedTicketId, setExpandedTicketId] = useState(null);

  // SEARCH & MANAGEMENT MODAL STATES
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isResultsModalOpen, setIsResultsModalOpen] = useState(false);
  const [searchCode, setSearchCode] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchedTicket, setSearchedTicket] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Form States
  const [number, setNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [betType, setBetType] = useState('triple');
  const [combinationMode, setCombinationMode] = useState('direct');
  const [runQuantity, setRunQuantity] = useState(5);

  const [selectedRaffles, setSelectedRaffles] = useState([]);
  const [ticket, setTicket] = useState([]);

  useEffect(() => {
    fetchTripleLotteries();
    fetchDailySummary();
  }, []);

  const showSalesSummary = () => {
    setShowSales(!showSales);
  };

  const fetchTripleLotteries = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/triple-lotteries');
      setTripleLotteries(response.data);
    } catch (error) {
      console.error('Error fetching triple lotteries:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDailySummary = async () => {
    try {
      setShowSales(true);
      setLoadingSummary(true);
      const response = await axios.get('/triple-lotteries/daily-summary');
      setDailyData(response.data);
    } catch (error) {
      console.error('Error fetching daily summary:', error);
    } finally {
      setLoadingSummary(false);
    }
  };

  // SEARCH TICKET HANDLER
  const handleSearchTicket = async (e) => {
    e?.preventDefault();
    if (!searchCode.trim()) return;
    try {
      setSearching(true);
      setSearchedTicket(null);
      const response = await axios.post('/triple-lotteries/tickets/search', {
        code: searchCode.trim(),
      });
      setSearchedTicket(response.data);
    } catch (error) {
      alert(error.response?.data?.message || t('Ticket not found.'));
    } finally {
      setSearching(false);
    }
  };

  // CANCEL TICKET HANDLER
  const handleCancelTicket = async (ticketId) => {
    if (!confirm(t('Are you sure you want to cancel this ticket?'))) return;

    try {
      setActionLoading(true);
      const response = await axios.patch(`/triple-lotteries/tickets/${ticketId}/cancel`);
      alert(response.data.message);
      setSearchedTicket(response.data.ticket);
      fetchDailySummary();
    } catch (error) {
      alert(error.response?.data?.message || t('Error cancelling ticket.'));
    } finally {
      setActionLoading(false);
    }
  };

  // MARK TICKET AS PAID HANDLER
  const handlePayTicket = async (ticketId) => {
    if (!confirm(t('Mark this ticket as winning and paid?'))) return;

    try {
      setActionLoading(true);
      const response = await axios.patch(`/triple-lotteries/tickets/${ticketId}/pay`);
      alert(response.data.message);
      setSearchedTicket(response.data.ticket);
      fetchDailySummary();
    } catch (error) {
      alert(error.response?.data?.message || t('Error processing payment.'));
    } finally {
      setActionLoading(false);
    }
  };

  const toggleRaffle = (tripleRaffleId, lotteryName, lotteryId, drawTime, draw = null) => {

    const exists = selectedRaffles.some((r) => r.triple_raffle_id === tripleRaffleId);
    if (exists) {
      setSelectedRaffles(selectedRaffles.filter((r) => r.triple_raffle_id !== tripleRaffleId));
    } else {
      setSelectedRaffles([
        ...selectedRaffles,
        {
          triple_raffle_id: tripleRaffleId,
          lotteryName,
          drawTime: drawTime,
          draw: draw,
          lotteryId
        },
      ]);
    }
  };

  const isRaffleSelected = (tripleRaffleId) => {
    return selectedRaffles.some((r) => r.triple_raffle_id === tripleRaffleId);
  };

  const calculatePermutations = (str) => {
    if (str.length <= 1) return [str];
    let permutations = new Set();
    for (let i = 0; i < str.length; i++) {
      const char = str[i];
      const rest = str.slice(0, i) + str.slice(i + 1);
      for (let p of calculatePermutations(rest)) {
        permutations.add(char + p);
      }
    }
    return Array.from(permutations);
  };

  const generateNumbers = () => {
    const cleanNum = number.trim();
    if (!cleanNum) return [];

    let results = [];
    if (combinationMode === 'permute') {
      results = calculatePermutations(cleanNum);
    } else if (combinationMode === 'series') {
      if (betType === 'triple') {
        const lastTwo = cleanNum.slice(-2).padStart(2, '0');
        for (let i = 0; i <= 9; i++) results.push(`${i}${lastTwo}`);
      } else {
        const lastOne = cleanNum.slice(-1);
        for (let i = 0; i <= 9; i++) results.push(`${i}${lastOne}`);
      }
    } else if (combinationMode === 'run') {
      const start = parseInt(cleanNum, 10);
      const padLen = betType === 'triple' ? 3 : 2;
      for (let i = 0; i < runQuantity; i++) {
        const val = (start + i) % (betType === 'triple' ? 1000 : 100);
        results.push(val.toString().padStart(padLen, '0'));
      }
    } else {
      results = [cleanNum];
    }
    return results;
  };

  const handleAddBet = (e) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);

    if (!number || isNaN(parsedAmount) || parsedAmount <= 0) {
      alert(t('Please enter a valid number and amount.'));
      return;
    }

    if (selectedRaffles.length === 0) {
      alert(t('Please select at least one raffle.'));
      return;
    }

    const generatedNumbers = generateNumbers();
    const newBets = [];

    selectedRaffles.forEach((raffle) => {
      generatedNumbers.forEach((num) => {
        newBets.push({
          id: Math.random().toString(36).substring(2, 9),
          triple_raffle_id: raffle.triple_raffle_id,
          lotteryName: raffle.lotteryName,
          lotteryId: raffle.lotteryId,
          drawTime: raffle.drawTime,
          draw: raffle.draw,
          betType: betType,
          number: num,
          amount: parsedAmount,
        });
      });
    });

    setTicket([...ticket, ...newBets]);
    setNumber('');
  };

  const handleRemoveBet = (id) => {
    setTicket(ticket.filter((item) => item.id !== id));
  };

  const handleClearTicket = () => setTicket([]);

  const totalTicketAmount = ticket.reduce((acc, curr) => acc + curr.amount, 0);

  const handleProcessTicket = async () => {
    if (ticket.length === 0) return;

    try {
      setSaving(true);
      const payload = {
        bets: ticket.map((item) => ({
          triple_raffle_id: item.triple_raffle_id,
          triple_lottery_id: item.lotteryId,
          bet_type: item.betType,
          number: item.number,
          amount: item.amount,
        })),
      };

      const response = await axios.post('/triple-lotteries/tickets', payload);

      alert(t('Ticket #{0} created successfully! Total: {1}', [response.data.ticket_code, formatAmount(response.data.total_amount, language)]));
      setTicket([]);
      fetchDailySummary();
    } catch (error) {
      console.error(error);
      alert(t('An error occurred while processing the ticket.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleTicketDetails = (ticketId) => {
    setExpandedTicketId(expandedTicketId === ticketId ? null : ticketId);
  };

  const lotteryKeys = Object.keys(dailyData.tickets_by_lottery || {});

  // Helper badge renderer for status
  const renderStatusBadge = (status, paidAt) => {
    if (status === 'cancelled') {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1 w-fit">
          <Ban className="w-3.5 h-3.5" /> {t("Cancelled")}
        </span>
      );
    }
    if (status === 'lost') {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-100 text-orange-700 border border-orange-200 flex items-center gap-1 w-fit">
          <FontAwesomeIcon icon="times-circle" className="w-3.5 h-3.5" />
          <span className="h-3.5">{t("Not a winner")}</span>
        </span>
      );
    }
    if (status === 'won' && !paidAt) {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 w-fit">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span className="h-3.5">{t("Winner")}</span>
        </span>

      );
    } else if (status === 'won' && paidAt) {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 w-fit">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span className="h-3.5">{t("Paid / Winner")}</span>
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700 border border-blue-200 flex items-center gap-1 w-fit">
        <AlertCircle className="w-3.5 h-3.5" />
        <span className="h-3.5">{t("Active")}</span>
      </span>
    );
  };

  return (
    <AuthenticatedLayout header={
      <h2 className="text-xl font-semibold text-gray-800 leading-tight">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t("Sales Terminal - Triple Lotteries")}</h1>
        </div>

        <div className="flex items-center gap-2 float-end -mt-4">
          <button
            onClick={() => setIsResultsModalOpen(true)}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 shadow transition-all"
          >
            <BarChart3 className="w-4 h-4" />
            <span className='hidden xl:flex'>{t('View results')}</span>

          </button>

          <button
            onClick={() => setIsSearchModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 shadow transition-all"
          >
            <Search className="w-4 h-4" />
            <span className='hidden xl:flex'>{t('Search & Manage Ticket')}</span>
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 shadow transition-all"
          >
            <FileText className="w-4 h-4 text-amber-400" />
            <span className='hidden xl:flex'>{t("Today's Tickets")}</span>
          </button>
        </div>
    </h2>} bgImage='banner_right_triple'>
      <Head title={t('Triples')} />
      <div className="h-[100%] bg-slate-100 p-4 md:p-6 font-sans text-slate-800">
        <div className="max-w-7xl mx-auto space-y-2">


          {/* SECTION: DAILY SALES SUMMARY PER LOTTERY & RAFFLE */}
          <section className="bg-white rounded-xl shadow-sm p-4 border border-slate-200">
            <div className='flex'>
              <div className="flex justify-between items-center cursor-pointer w-full" onClick={() => showSalesSummary()}>
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-600" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {t("Today's Sales Summary")}
                  </h2>
                </div>
                <div className='flex items-center gap-3'>
                  <span className="text-xs font-semibold text-slate-500">
                    {t("Total Today")}: <strong className="text-emerald-600 text-sm">{formatAmount(dailyData.grand_total || '0.00', language)}</strong>
                  </span>
                  <span>
                    {
                      showSales ? (
                        <ChevronUp />
                      ): (
                        <ChevronDown />
                      )
                    }
                  </span>
                </div>
              </div>

              <div className='ms-4'>
              <button
                onClick={fetchDailySummary}
                disabled={loadingSummary}
                className="p-1 hover:bg-slate-100 rounded text-slate-500 transition-all"
                title={t("Refresh Summary")}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingSummary ? 'animate-spin' : ''}`} />
                </button>
                </div>
            </div>

            {loadingSummary ? (
              <div className="py-4 text-center text-xs text-slate-400 flex justify-center items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> {t("Updating summary...")}
              </div>
            ) : dailyData.daily_summary.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">{t("No sales registered today yet.")}</p>
            ) : (
              showSales && (
                <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {dailyData.daily_summary.map((item, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                      <div className="flex justify-between items-center border-b border-slate-200 pb-1">
                        <span className="font-bold text-xs text-slate-800 truncate">{item.lottery_name}</span>
                        <span className="font-bold text-xs text-emerald-700">
                          {formatAmount(item.total_amount, language)}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {item.raffles.map((raf, rIdx) => (
                          <div key={rIdx} className="flex justify-between items-center text-[11px] text-slate-500">
                            <span>{getDrawDisplayTime(raf)}</span>
                            <span className="font-semibold text-slate-700">
                              {formatAmount(raf.total_amount, language)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

          </section>

          {/* MAIN FORM GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

            {/* COLUMN 1: TRIPLE LOTTERIES */}
            <div className="lg:col-span-4 bg-white rounded-xl shadow-sm p-4 border border-slate-200 space-y-4">
              <div className="flex justify-between items-center border-b pb-2">
                <h2 className="text-sm font-bold uppercase tracking-wider text-blue-900">
                  {t("1. Select Raffles")}
                </h2>
                <span className="text-xs font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                  {selectedRaffles.length} {t('Active')}
                </span>
              </div>

              {/* Checkbox para seleccionar todos los sorteos */}
              {!loading && tripleLotteries.length > 0 && (
                <div className="flex items-center mb-2">
                  <input
                    id="select-all-raffles"
                    type="checkbox"
                    className="mr-2"
                    checked={
                      (() => {
                        const allRaffleIds = tripleLotteries.flatMap(lot => lot.raffles.map(r => r.id));
                        return allRaffleIds.length > 0 && allRaffleIds.every(id =>
                          selectedRaffles.some(sel => sel.triple_raffle_id === id)
                        );
                      })()
                    }
                    indeterminate={
                      (() => {
                        const allRaffleIds = tripleLotteries.flatMap(lot => lot.raffles.map(r => r.id));
                        const selectedIds = selectedRaffles.map(sel => sel.triple_raffle_id);
                        return (
                          selectedIds.length > 0 &&
                          selectedIds.length < allRaffleIds.length
                        );
                      })()
                        ? "true"
                        : undefined
                    }
                    onChange={e => {
                      const allRaffles = tripleLotteries.flatMap(lottery =>
                        lottery.raffles.map(raffle => ({
                          triple_raffle_id: raffle.id,
                          lotteryName: lottery.name,
                          lotteryId: lottery.triple_lottery_id, //DR
                          drawTime: raffle.draw_time,
                          draw: raffle.draw,
                        }))
                      );
                      const allRaffleIds = allRaffles.map(r => r.triple_raffle_id);
                      if (e.target.checked) {
                        setSelectedRaffles(allRaffles);
                      } else {
                        setSelectedRaffles([]);
                      }
                    }}
                  />
                  <label htmlFor="select-all-raffles" className="text-xs font-bold text-slate-700 cursor-pointer">
                    {t("Select/Deselect All")}
                  </label>
                </div>
              )}

              {loading ? (
                <div className="flex justify-center items-center py-12 text-slate-400 gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" /> {t("Loading lotteries...")}
                </div>
              ) : (
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                  {tripleLotteries
                    .filter(lottery => Array.isArray(lottery.raffles) && lottery.raffles.length > 0)
                    .map((lottery) => (
                      <div key={lottery.id} className="border border-slate-200 rounded-lg p-3 bg-slate-50/50 space-y-2">
                        <span className="text-md font-bold text-gray-600 flex border-b border-slate-200 pb-1 justify-between items-center">
                          <span>{lottery.name}</span>
                          <span><img src={getImage(`${lottery.logo}`, 'logo_triples')} className='w-[64px] h-auto' /></span>
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          {lottery.raffles.map((raffle) => {
                            const selected = isRaffleSelected(raffle.id);
                            return (
                              <button
                                key={raffle.id}
                                type="button"
                                onClick={() => toggleRaffle(
                                  raffle.id,
                                  lottery.name,
                                  lottery.triple_lottery_id,
                                  raffle.draw_time,
                                  raffle.draw
                                )}
                                className={`flex items-center gap-2 p-2 rounded-md text-xs font-semibold border transition-all text-left ${
                                  selected
                                    ? 'bg-amber-500 border-amber-500 text-white shadow-sm'
                                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                                }`}
                              >
                                {selected ? (
                                  <CheckSquare className="w-4 h-4 shrink-0 text-white" />
                                ) : (
                                  <Square className="w-4 h-4 shrink-0 text-slate-400" />
                                )}
                                <span className="truncate">
                                  {raffle.draw
                                    ? `${raffle.draw}`
                                    : raffle.draw_time}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                </div>
              )}

            </div>


            {/* COLUMN 2: BET CONFIGURATION */}
            <div className="lg:col-span-4 bg-white rounded-xl shadow-sm p-4 border border-slate-200 space-y-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-blue-900 border-b pb-2">
                {t("2. Configure Bet")}
              </h2>

              <form onSubmit={handleAddBet} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('BASE NUMBER')}</label>
                    <input
                      type="text"
                      value={number}
                      onChange={(e) => {
                        const { value } = e.target;
                        const maxLength = betType === 'triple' ? 3 : 2;
                        if (value.length <= maxLength && /^[0-9]*$/.test(value)) {
                          setNumber(value);
                        }
                      }}
                      placeholder={betType === 'triple' ? t('Ex: 123') : t('Ex: 12')}
                      className="w-full text-base font-mono font-bold tracking-widest px-3 py-2 border rounded-lg border-slate-300 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      inputMode="numeric"
                      pattern={betType === 'triple' ? "\\d{3}" : "\\d{2}"}
                      required
                      minLength={betType === 'triple' ? 3 : 2}
                      maxLength={betType === 'triple' ? 3 : 2}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{t('AMOUNT')}</label>
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder={t("Ex: 30")}
                      className="w-full text-base font-mono font-bold px-3 py-2 border rounded-lg border-slate-300 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('BET TYPE')}</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => { setBetType('triple'); setNumber(''); }}
                      className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                        betType === 'triple'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {t('TRIPLE (3 Digits)')}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setBetType('terminal'); setNumber(''); }}
                      className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                        betType === 'terminal'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {t('TERMINAL (2 Digits)')}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">{t('COMBINATION MODE')}</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {[
                      { key: 'direct', label: t('Direct') },
                      { key: 'series', label: t('Series (10)') },
                      { key: 'run', label: t('Run') },
                      { key: 'permute', label: t('Permute') },
                    ].map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setCombinationMode(m.key)}
                        className={`py-2 px-1 text-[11px] font-bold rounded-lg border transition-all ${
                          combinationMode === m.key
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {combinationMode === 'run' && (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-800">{t("Run Quantity:")}</span>
                    <input
                      type="number"
                      min="2"
                      max="20"
                      value={runQuantity}
                      onChange={(e) => setRunQuantity(parseInt(e.target.value) || 2)}
                      className="w-16 px-2 py-1 font-bold text-center border border-amber-300 rounded focus:outline-none text-xs"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-blue-700 hover:bg-blue-800 text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2 shadow transition-all text-sm"
                >
                  <Plus className="w-4 h-4" /> {t('Add Bet')}
                </button>
              </form>
            </div>

            {/* COLUMN 3: TICKET SUMMARY */}
            <div className="lg:col-span-4 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col justify-between h-full">
              <div>
                <div className="p-3.5 bg-slate-800 text-white flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <TicketIcon className="w-4 h-4 text-amber-400" />
                    <h3 className="font-bold text-xs uppercase tracking-wider">{t('Ticket')} ({ticket.length} {t("Bets")})</h3>
                  </div>
                  {ticket.length > 0 && (
                    <button
                      onClick={handleClearTicket}
                      className="text-xs text-rose-300 hover:text-rose-100 font-semibold flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> {t('Clear')}
                    </button>
                  )}
                </div>

                <div className="p-3">
                  {ticket.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-xs">
                      {t('No bets added yet.')}
                    </div>
                  ) : (
                    <div className="max-h-[400px] overflow-y-auto space-y-2 pr-1">
                      <table className="w-full text-left text-xs text-slate-600">
                        <thead className="bg-slate-100 text-slate-700 uppercase font-semibold sticky top-0">
                          <tr>
                            <th className="p-2">{t('Raffle')}</th>
                            <th className="p-2">{t('Num.')}</th>
                            <th className="p-2 text-right">{t('Amount')}</th>
                            <th className="p-2 text-center"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {ticket.map((item) => (
                            <tr key={item.id} className="hover:bg-slate-50">
                              <td className="p-2">
                                <div className="font-bold text-slate-800 truncate max-w-[120px]">{item.lotteryName}</div>
                                <div className="text-[10px] text-slate-400">
                                  {item.draw
                                    ? `${item.draw}`
                                    : item.drawTime
                                  } | <span className="capitalize">{t(item.betType)}</span>
                                </div>
                              </td>
                              <td className="p-2 font-mono font-bold text-blue-600 text-sm">{item.number}</td>
                              <td className="p-2 text-right font-bold text-slate-700">{formatAmount(item.amount, language)}</td>
                              <td className="p-2 text-center">
                                <button
                                  onClick={() => handleRemoveBet(item.id)}
                                  className="text-slate-400 hover:text-rose-600 p-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-600 font-semibold">{t('Total Amount:')}</span>
                  <span className="text-xl font-bold text-slate-900">{formatAmount(totalTicketAmount, language)}</span>
                </div>
                <button
                  onClick={(e) => {
                    handleProcessTicket();
                  }}
                  accessKey='+'
                  tabIndex={0}
                  disabled={ticket.length === 0 || saving}
                  className={`w-full py-3 rounded-lg font-bold text-white shadow transition-all text-sm flex items-center justify-center gap-2 ${
                    ticket.length > 0 && !saving
                      ? 'bg-emerald-600 hover:bg-emerald-700 cursor-pointer'
                      : 'bg-slate-300 cursor-not-allowed'
                  }`}
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <div className="flex flex-col items-center w-full">
                      <span>{t('CREATE TICKET')}</span>
                      <span className='text-[10px] block bg-gray-200 px-2 text-gray-700 rounded-lg'>
                        {t('Press')} (<span className='text-xs text-blue-600'>Alt</span> + <span className='text-[16px] text-blue-600'>+</span>)
                      </span>
                    </div>
                  )}


                </button>

              </div>
            </div>

          </div>

        </div>
      </div>

      {/* MODAL 1: TODAY'S TICKETS */}
      <ModalCustom
        open={isModalOpen}
        closeable={true}
        showBtnClose={false}
        maxWidth="6xl"
        dialogClassName='px-0 pt-0'
        onClose={() => setIsModalOpen(false)}
      >
        <TicketsTodayModalContent
          dailyData={dailyData}
          lotteryKeys={lotteryKeys}
          selectedLotteryFilter={selectedLotteryFilter}
          setSelectedLotteryFilter={setSelectedLotteryFilter}
          expandedTicketId={expandedTicketId}
          toggleTicketDetails={toggleTicketDetails}
          renderStatusBadge={renderStatusBadge}
          onClose={() => setIsModalOpen(false)}
        />
      </ModalCustom>

      {/* MODAL 2: SEARCH & MANAGE TICKET */}
      <ModalCustom
        open={isSearchModalOpen}
        closeable={true}
        showBtnClose={false}
        maxWidth="6xl"
        dialogClassName='px-0 pt-0'
        onClose={() => {
          setIsSearchModalOpen(false);
          setSearchedTicket(null);
          setSearchCode('');
        }}
      >
        <SearchManageTicketModalContent
          searching={searching}
          searchCode={searchCode}
          setSearchCode={setSearchCode}
          handleSearchTicket={handleSearchTicket}
          searchedTicket={searchedTicket}
          renderStatusBadge={renderStatusBadge}
          handleCancelTicket={handleCancelTicket}
          handlePayTicket={handlePayTicket}
          actionLoading={actionLoading}
          setIsSearchModalOpen={setIsSearchModalOpen}
          setSearchedTicket={setSearchedTicket}
        />
      </ModalCustom>

      {/* MODAL 3: VIEW RESULTS*/}
      <ModalCustom
        open={isResultsModalOpen}
        closeable={true}
        showBtnClose={true}
        onClose={() => setIsResultsModalOpen(false)}
        maxWidth="6xl"
        dialogClassName='px-0 pt-0'
      >
        <TripleResults />
      </ModalCustom>
    </AuthenticatedLayout>
  );
}
