import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { useTranslation } from "@/TranslationContext";
import { formatAmount, formatDateTime } from "@/Utils/Formats";
import ViewTicket from "@/Utils/ViewTicket";
import { BarChart3, Wallet, Award, Calendar, Layers, Search, FileText } from "lucide-react";
import DataTable from 'react-data-table-component';

// Helper function: parse date and time from a YYYY-MM-DD, HH:mm:ss to Date object
function parseDateTime(date, time) {
  if (!date) return null;
  let dtString = date;
  if (time) dtString += 'T' + time;
  // Add seconds if missing
  if (dtString.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)) dtString += ':00';
  // Parse as UTC for stability, but this may require timezone info from BE for exact match
  let d = new Date(dtString);
  // Defensive fallback
  if (isNaN(d.getTime())) {
    try {
      d = new Date(date + (time ? ' ' + time : ''));
    } catch {
      return null;
    }
  }
  return d;
}

// Helper for sorteo logic
function getFirstDrawDateObj(rawTicket) {
  // Si es tipo combinada, buscar el primer sorteo
  if (rawTicket?.bet_details && Array.isArray(rawTicket.bet_details) && rawTicket.bet_details.length > 0) {
    let minDateTime = null;
    rawTicket.bet_details.forEach(bd => {
      let betDate = bd.draw_date || bd.date || rawTicket.date_bet;
      let betTime = bd.hour || bd.time || bd.draw_hour || null;
      if (bd.draw_at) {
        const d = new Date(bd.draw_at);
        if (!isNaN(d.getTime())) {
          if (!minDateTime || d < minDateTime) minDateTime = d;
          return;
        }
      }
      if (betDate && betTime) {
        const d = parseDateTime(betDate, betTime);
        if (d && (!minDateTime || d < minDateTime)) minDateTime = d;
      } else if (betDate) {
        const d = new Date(betDate);
        if (d && (!minDateTime || d < minDateTime)) minDateTime = d;
      }
    });
    return minDateTime;
  } else {
    if (rawTicket.draw_at) {
      let d = new Date(rawTicket.draw_at);
      if (!isNaN(d.getTime())) return d;
    }
    const date = rawTicket.date_bet || rawTicket.draw_date || rawTicket.date;
    const time = rawTicket.hour || rawTicket.time;
    if (date && time) {
      return parseDateTime(date, time);
    } else if (date) {
      return new Date(date);
    }
    return null;
  }
}

// New helper to get the last draw date of a ticket
function getLastDrawDateObj(rawTicket) {
  // Combinadas: usar la máxima fecha/hora de los detalles
  if (rawTicket?.bet_details && Array.isArray(rawTicket.bet_details) && rawTicket.bet_details.length > 0) {
    let maxDateTime = null;
    rawTicket.bet_details.forEach(bd => {
      let betDate = bd.draw_date || bd.date || rawTicket.date_bet;
      let betTime = bd.hour || bd.time || bd.draw_hour || null;
      if (bd.draw_at) {
        const d = new Date(bd.draw_at);
        if (!isNaN(d.getTime())) {
          if (!maxDateTime || d > maxDateTime) maxDateTime = d;
          return;
        }
      }
      if (betDate && betTime) {
        const d = parseDateTime(betDate, betTime);
        if (d && (!maxDateTime || d > maxDateTime)) maxDateTime = d;
      } else if (betDate) {
        const d = new Date(betDate);
        if (d && (!maxDateTime || d > maxDateTime)) maxDateTime = d;
      }
    });
    return maxDateTime;
  } else {
    // No combinadas: igual que el sorteo principal
    if (rawTicket.draw_at) {
      let d = new Date(rawTicket.draw_at);
      if (!isNaN(d.getTime())) return d;
    }
    const date = rawTicket.date_bet || rawTicket.draw_date || rawTicket.date;
    const time = rawTicket.hour || rawTicket.time;
    if (date && time) {
      return parseDateTime(date, time);
    } else if (date) {
      return new Date(date);
    }
    return null;
  }
}

// Adapter to map the API ticket to our internal structure (type-agnostic, just surface basic values)
// Now, this function will receive an optional "now" param for deterministic testing
function mapApiTicketToInternal(ticket, globalNow) {
  let status;
  if (ticket.prize === 3) {
    status = 'Not a winner';
  } else if (ticket.prize === 2) {
    status = 'Canceled';
  } else if (ticket.paid === 1) {
    status = 'Accredited';
  } else if (ticket.prize === 1) {
    status = 'Pending Payment';
  } else {
    status = 'Pending';
  }

  const drawClosed = ticket.paid === 1;
  let amount = Number(ticket.amount) || 0;

  let paidAmount = typeof ticket.amount_paid === 'number'
    ? ticket.amount_paid
    : (
        ticket.paid === 1 && ticket.prize === 1 && Number(ticket.award) > 0
        ? Number(ticket.award)
        : 0
      );
  let prizeAmount = Number(ticket.award) || 0;
  let lottery = ticket.lottery_name || (Array.isArray(ticket.lottery) ? ticket.lottery[0] : '');

  // NUEVO: si ya pasó la hora del último sorteo y el ticket no fue ganador ni cancelado ni pagado, poner status "Not a winner"
  let now = globalNow || new Date();
  if ((status === 'Pending' || status === 'Pending Payment') && ticket.prize !== 1 && ticket.prize !== 2 && ticket.paid !== 1) {
    const lastDraw = getLastDrawDateObj(ticket);
    if (lastDraw && now > lastDraw) {
      status = 'Not a winner';
    }
  }

  return {
    id: ticket.serial,
    date: ticket.date_bet,
    creationDate: ticket.created_at,
    lottery: lottery,
    amount: amount,
    isWinner: ticket.prize === 1,
    prizeAmount: prizeAmount,
    paidAmount,
    status,
    drawClosed,
    raw: ticket,
    prize: ticket.prize,
    type_bet: ticket.type_bet,
  };
}

export default function TicketManagerDashboard({ tickets: initialTickets = [], defaultFecha }) {
  const { t, language } = useTranslation();

  const [filterPeriod, setFilterPeriod] = useState('day');
  const [filterLottery, setFilterLottery] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [myTicket, setMyTicket] = useState('');
  const [isCombinationView, setIsCombinationView] = useState('');

  // Usar un "now" global para consistencia en todos los tickets y render stable
  const [now, setNow] = useState(() => new Date());

  // Update "now" every 2 minutes to catch tickets that just expired
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000 * 60 * 2);
    return () => clearInterval(interval);
  }, []);

  const [tickets, setTickets] = useState(
    Array.isArray(initialTickets)
      ? initialTickets.map(t => mapApiTicketToInternal(t, now))
      : []
  );

  const [loading, setLoading] = useState(false);

  const pageSizeOptions = [10, 25, 50, 100];
  const [pageSize, setPageSize] = useState(10);
  const [tablePage, setTablePage] = useState(0);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const apiUrl = '/roullete/my-bets?type=all';
      const response = await axios.get(apiUrl);
      const responseData = response?.data;
      if (responseData?.success === false) {
        setTickets([]);
      } else {
        const dataArr = Array.isArray(responseData?.data) ? responseData.data : [];
        setTickets(dataArr.map(t => mapApiTicketToInternal(t, now)));
      }
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When "now" changes, update statuses of all tickets
  useEffect(() => {
    setTickets(prev =>
      Array.isArray(prev)
        ? prev.map(tkt =>
            // If already Not a winner, leave as is; otherwise, recompute status if expired
            tkt.status === 'Not a winner'
              ? tkt
              : mapApiTicketToInternal(tkt.raw, now)
          )
        : []
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);

  const showTicket = (id) => {
    setIsCombinationView(false);
    setMyTicket(id);
  };

  const availableLotteries = useMemo(() => {
    const setLottery = new Set();
    tickets.forEach(t => {
      if (t.lottery) setLottery.add(t.lottery);
    });
    return Array.from(setLottery);
  }, [tickets]);

  // Get Caracas date string (America/Caracas)
  const getCaracasDateString = () => {
    try {
      const now = new Date();
      const caracasNow = new Date(
        now.toLocaleString('en-US', { timeZone: 'America/Caracas' })
      );
      const year = caracasNow.getFullYear();
      const month = String(caracasNow.getMonth() + 1).padStart(2, '0');
      const day = String(caracasNow.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
  };
  const todayString = defaultFecha || getCaracasDateString();
  const today = useMemo(() => new Date(todayString), [todayString]);

  const filteredTickets = useMemo(() => {
    return tickets.filter(ticket => {
      const ticketDate = new Date(ticket.date);
      let matchesPeriod = true;
      const diffTime = Math.abs(today - ticketDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (filterPeriod === 'day') {
        matchesPeriod = ticket.date === todayString;
      } else if (filterPeriod === 'week') {
        matchesPeriod = diffDays <= 7 && today >= ticketDate;
      } else if (filterPeriod === 'month') {
        matchesPeriod = ticketDate.getMonth() === today.getMonth() && ticketDate.getFullYear() === today.getFullYear();
      } else if (filterPeriod === 'custom' && dateFrom && dateTo) {
        const from = new Date(dateFrom);
        const to = new Date(dateTo);
        matchesPeriod = ticketDate >= from && ticketDate <= to;
      }

      const matchesLottery = filterLottery === 'all' || ticket.lottery === filterLottery;
      const idString = (ticket && typeof ticket.id === 'string')
        ? ticket.id
        : (ticket && typeof ticket.id === 'number'
            ? ticket.id.toString()
            : ''
          );
      const matchesSearch = idString.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesPeriod && matchesLottery && matchesSearch;
    });
  }, [tickets, filterPeriod, filterLottery, searchTerm, dateFrom, dateTo, today, todayString]);

  // -------- MODIFICACIÓN para incluir combinadas en el Paid Accumulated --------
  const metrics = useMemo(() => {
    let totalAmount = 0;
    let totalPrizes = 0;
    let totalPaid = 0;
    let totalTickets = 0;
    let totalWinningTickets = 0;

    let totalPrizesAccredited = 0; // SÓLO premiados acreditados (Prize Amount card)
    let totalPaidAccredited = 0;   // SOLO pagados/acreditados (Paid card)
    // console.log(filteredTickets);

    for (const tkt of filteredTickets) {
      const isCanceled = tkt.prize === 2 || tkt.status === 'Canceled';
      if (!isCanceled) {
        totalAmount += tkt.amount;

        let currentPrizeAmount = 0;
        let currentPaidAmount = 0;

        let combinationPrizeAccredited = 0;
        let combinationPaidAccredited = 0;
        let combinationPrizeWinner = 0;

        if (
          tkt.type_bet === 'Combination' &&
          Array.isArray(tkt.raw?.bet_details)
        ) {
          tkt.raw.bet_details.forEach(det => {
            const award = Number(det.award || 0);
            const paid = Number(det.amount_paid || 0);

            if (award > 0 && det.status !== 'Canceled') {
              totalWinningTickets += 1;
            }
            currentPrizeAmount += award;
            currentPaidAmount += paid;

            if (award > 0 && det.status !== 'Canceled') {
              combinationPrizeWinner += award;
            }
            if (paid > 0 /*&& award > 0 && det.status !== 'Canceled'*/) {
              combinationPaidAccredited += paid;
            }
          });
        } else {
          currentPrizeAmount = Number(tkt.prizeAmount || 0);
          currentPaidAmount = Number(tkt.paidAmount || 0);

          if (tkt.isWinner) totalWinningTickets += 1;

          if (tkt.isWinner) {
            combinationPrizeWinner += Number(tkt.prizeAmount || 0);
          }
          if (tkt.isWinner && tkt.status === 'Accredited') {
            combinationPaidAccredited += Number(tkt.paidAmount || 0);
          }
        }

        totalPrizes += currentPrizeAmount;
        totalPaid += currentPaidAmount;

        totalPrizesAccredited += combinationPrizeWinner;
        totalPaidAccredited += combinationPaidAccredited;
      }
      totalTickets += 1;
    }

    return {
      totalAmount,
      totalPrizes,
      totalPaid,
      totalTickets,
      totalWinningTickets,
      totalPrizesAccredited,
      totalPaidAccredited
    };
  }, [filteredTickets]);

  const formatCurrency = (value) => {
    return formatAmount(value, language);
  };

  // API to pay ticket
  const handlePayTicket = async (ticket) => {
    if (!window.confirm(t(`Are you sure you want to pay ticket ${ticket.id}?`, {id: ticket.id}))) return;
    try {
      const resp = await axios.post('/roullete/pay-ticket', { serial: ticket.id });
      if (resp.data && resp.data.success) {
        alert(`${t(resp.data.message)} ${resp.data.amount}`);
        await fetchTickets();
      } else {
        alert(resp.data?.message ? t(resp.data.message) : t("Failed to pay the ticket."));
      }
    } catch (err) {
      alert(t("Error paying the ticket."));
    }
  };

  // API to cancel ticket
  const handleCancelTicket = async (ticket) => {
    if (!window.confirm(t(`Are you sure you want to cancel ticket ${ticket.id}?`, {id: ticket.id}))) return;
    try {
      const resp = await axios.post('/roullete/cancel-bet', { serial: ticket.id });
      if (resp.data && resp.data.success) {
        alert(t(`Ticket ${ticket.id} cancelled successfully.`, {id: ticket.id}));
        await fetchTickets();
      } else {
        alert(resp.data?.message ? t(resp.data.message) : t("Failed to cancel the ticket."));
      }
    } catch (err) {
      alert(t("Error cancelling the ticket."));
    }
  };

  // CanShowPay y CanShowCancel quedan igual
  const canShowPay = (ticket) =>
    ticket.isWinner === true && ticket.status !== 'Accredited';

  /**
   * Devuelve true si el botón Cancelar debe mostrarse para el ticket.
   * El botón solo debe mostrarse si el ticket NO está cancelado,
   * NO es ganador, la jugada sigue activa, NO fue pagado,
   * y NO ha pasado el horario de sorteo más próximo.
   */
  const canShowCancel = (ticket) => {
    if (!ticket || !ticket.raw) return false;

    // Si el ticket es inactivo, siempre permitir cancelar
    if (ticket?.raw?.active === 0) {
      return true;
    }

    if (ticket.status === 'Canceled' || ticket.prize === 2 || ticket.status === 'Accredited' || ticket.isWinner) {
      return false;
    }

    const nowTime = now;
    const drawDateObj = getFirstDrawDateObj(ticket.raw);

    if (drawDateObj && nowTime >= drawDateObj) {
      return false;
    }

    return true;
  };

  // DataTable columns (type-agnostic, just surface as is)
  const columns = [
    {
      name: t('Ticket ID'),
      selector: row => row.id,
      sortable: true,
      cell: row => (
        <span
          className="font-medium text-blue-600 cursor-pointer hover:underline"
          onClick={() => showTicket(row.id)}
          title="View ticket"
        >
          {row.id}
        </span>
      ),
    },
    {
      name: t('Date'),
      selector: row => row.date,
      sortable: true,
      cell: row => <span className="text-gray-500">{formatDateTime(row.creationDate, language)}</span>,
    },
    {
      name: t('Lottery'),
      selector: row => row.lottery,
      sortable: true,
      cell: row => <span className="font-medium">{row.lottery}</span>,
    },
    {
      name: t('Bet Amount'),
      selector: row => row.amount,
      sortable: true,
      cell: row => (
        <span className="font-semibold">
          {formatCurrency(row.amount)}
        </span>
      ),
    },
    {
      name: t('Prize'),
      selector: row => row.prize,
      sortable: true,
      cell: row => (
        <span>
          {
            row.isWinner
              ? <span className="text-emerald-600 font-bold">{formatCurrency(row.prizeAmount)}</span>
              : <span className="text-gray-400">-</span>
          }
        </span>
      ),
    },
    {
      name: t('Paid'),
      selector: row => row.paidAmount,
      sortable: true,
      cell: row =>
        row.paidAmount && row.paidAmount > 0
            ? <span className="text-blue-700 font-semibold">{formatCurrency(row.paidAmount)}</span>
            : <span className="text-gray-400">-</span>
    },
    {
      name: t('Status'),
      selector: row => row.status,
      sortable: true,
      cell: row => (
        <span className={`inline-flex min-w-max items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          row.status === 'Not a winner'
            ? 'bg-red-300 text-white ring-1 ring-red-900/20'
            : (row.prize === 3
                ? 'bg-red-300 text-white ring-1 ring-red-900/20'
                : (row.prize === 2 || row.status === 'Canceled')
                  ? 'bg-red-100 text-red-700 ring-1 ring-red-600/20'
                  : row.status === 'Accredited'
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                    : row.status === 'Pending Payment'
                      ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-600/20'
                      : 'bg-gray-100 text-gray-700'
              )
        }`}>
          {row.status === 'Not a winner'
            ? t('Not a winner')
            : row.prize === 2 ? t('Canceled')
            : row.status === 'Accredited' ? t('Accredited')
            : row.status === 'Pending Payment' ? t('Pending Payment')
            : row.status === 'Pending' ? t('Pendings')
            : t(row.status)}
        </span>
      ),
    },
    {
      name: t('Actions'),
      ignoreRowClick: true,
      cell: row => (
        <div className="flex gap-2">
          {canShowPay(row) && (
            <button
              className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-white text-xs font-semibold shadow transition"
              onClick={() => handlePayTicket(row)}
              title={t("Pay Ticket")}
            >
              {t("Pay")}
            </button>
          )}
          {canShowCancel(row) && row.raw.prize === 0 && (
            <button
              className="px-3 py-1 bg-red-500 hover:bg-red-700 rounded text-white text-xs font-semibold shadow transition"
              onClick={() => handleCancelTicket(row)}
              title={t("Cancel Ticket")}
            >
              {row.raw.active === 1 ? t("Cancel") : t("Cancel due to inactive draw")}
            </button>
          )}
        </div>
      ),
    }
  ];

  useEffect(() => {
    setTablePage(0);
  }, [filteredTickets, pageSize]);

  const totalRows = filteredTickets.length;
  const displayedTickets = useMemo(() => {
    const start = tablePage * pageSize;
    const end = start + pageSize;
    return filteredTickets.slice(start, end);
  }, [filteredTickets, tablePage, pageSize]);

  const handlePageChange = (page) => {
    setTablePage(page - 1);
  };

  const handlePerRowsChange = (newPageSize, page) => {
    setPageSize(newPageSize);
    setTablePage(page - 1);
  };

  const periodTranslations = {
    day: t("Today"),
    week: t("This Week"),
    month: t("This Month"),
    custom: t("Custom"),
  };

  const winningLabel = t("winners");

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold flex">
          <BarChart3 className="w-6 h-6 text-[#0f2447] me-2" /> <span className="text-xl font-semibold flex text-white sm:text-gray-800" style={{textShadow: '-1px -1px 2px #aaa'}}>{t("Ticket management and animal reporting")}</span>
        </h2>
      }
      bgImage='banner_selva_right_animals'
    >
      <Head title={t("Tickets")} />

      <ViewTicket ticket={myTicket} typePlay={isCombinationView} />

      <div className="p-6 bg-gray-50 h-[100%] text-slate-800">
        {/* Module Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 pb-4 border-b border-gray-200">
          {/* Time Filters */}
          <div className="flex bg-white p-1 rounded-lg shadow-sm border border-gray-200 mt-4 md:mt-0 max-w-full">
            {['day', 'week', 'month', 'custom'].map((period) => (
              <button
                key={period}
                onClick={() => setFilterPeriod(period)}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all capitalize truncate ${filterPeriod === period
                    ? 'bg-[#0f2447] text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                title={periodTranslations[period]}
              >
                {periodTranslations[period]}
              </button>
            ))}
          </div>
        </div>

        {/* Custom range filter */}
        {filterPeriod === 'custom' && (
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <div>
              <label className="block text-xs text-gray-500">{t("From:")}</label>
              <input
                type="date"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                className="border border-gray-300 px-2 py-1 rounded-md text-sm"
                max={dateTo || undefined}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500">{t("To:")}</label>
              <input
                type="date"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
                className="border border-gray-300 px-2 py-1 rounded-md text-sm"
                min={dateFrom || undefined}
              />
            </div>
          </div>
        )}

        {/* Metric Cards (KPIs) */}
        <div className="grid grid-cols-1 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-2 3xl:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t("Generated Amount")}</p>
              <h3 className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(metrics.totalAmount)}</h3>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><Wallet className="w-6 h-6" /></div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                {t("Prize Amount")} <span className="text-xs font-semibold text-slate-400">/ {t('Paid')}</span>
              </p>
              <h3 className="text-xl font-bold mt-1 2xl:flex-wrap">
                <span className="2xl:ml-2 text-emerald-600 text-lg">
                  {/* Se muestran totales solo de premios ganadores; pagos mostrados solo si fueron acreditados */}
                  {formatCurrency(metrics.totalPrizesAccredited)}
                </span>
                <span className="ml-2 text-blue-800 text-lg">
                  / {formatCurrency(metrics.totalPaidAccredited)}
                </span>
              </h3>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><Award className="w-6 h-6" /></div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t("Balance (Profit)")}</p>
              <h3 className={`text-xl font-bold mt-1 ${metrics.totalAmount - metrics.totalPrizes >= 0 ? 'text-blue-900' : 'text-red-600'}`}>
                {formatCurrency(metrics.totalAmount - metrics.totalPrizes)}
              </h3>
            </div>
            <div className="p-3 bg-slate-50 text-slate-600 rounded-lg"><Calendar className="w-6 h-6" /></div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t("Tickets Issued")}</p>
              <h3 className="text-xl font-bold text-slate-900 mt-1">{metrics.totalTickets} <span className="text-xs font-normal text-gray-400">({metrics.totalWinningTickets} {winningLabel})</span></h3>
            </div>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-lg"><FileText className="w-6 h-6" /></div>
          </div>
        </div>

        {/* Secondary filter bar */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 justify-between items-center mb-6">
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder={t("Search by Ticket ID...")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            <Layers className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-600">{t("Filter Lottery:")}</span>
            <select
              value={filterLottery}
              onChange={(e) => setFilterLottery(e.target.value)}
              className="border border-gray-200 rounded-lg p-2 text-sm focus:outline-none bg-white font-medium"
            >
              <option value="all">{t("All Lotteries")}</option>
              {availableLotteries.map((lottery) => (
                <option key={lottery} value={lottery}>{lottery}</option>
              ))}
            </select>
          </div>
        </div>

        {/* DataTable */}

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <DataTable
            columns={columns}
            data={displayedTickets}
            progressComponent={
              <div className="p-8 text-center text-gray-500 text-2xl font-semibold">
                {t("Loading")}...
              </div>
            }
            paginationRowsPerPageOptions={pageSizeOptions}
            paginationComponentOptions={{
              rowsPerPageText: t("Rows per page") || "Rows per page",
              rangeSeparatorText: 'de',
              selectAllRowsItem: false,
            }}
            pagination
            paginationServer
            paginationTotalRows={totalRows}
            paginationPerPage={pageSize}
            paginationDefaultPage={tablePage + 1}
            onChangePage={handlePageChange}
            onChangeRowsPerPage={handlePerRowsChange}
            noDataComponent={
              <div className="p-8 text-center text-gray-400 text-sm">
                {t("No tickets found with the selected filters.")}
              </div>
            }
            className="divide-y divide-gray-100 text-sm"
            highlightOnHover
            pointerOnHover
            responsive
            progressPending={loading}
          />
        </div>
      </div>
    </AuthenticatedLayout>
  );
}
