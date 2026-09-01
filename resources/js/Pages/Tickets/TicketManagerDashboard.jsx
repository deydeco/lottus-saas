import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { useTranslation } from "@/TranslationContext";
import { formatAmount, formatDateTime, parseJsonString } from "@/Utils/Formats";
import ViewTicket from "@/Utils/ViewTicket";
import { BarChart3, Wallet, Award, Calendar, Layers, Search, FileText } from "lucide-react";
import DataTable from 'react-data-table-component';

// Adapter to map the API ticket to our internal structure
function mapApiTicketToInternal(ticket) {
  let estado;
  if (ticket.prize === 2) {
    estado = 'Canceled';
  } else if (ticket.paid === 1) {
    estado = 'Accredited';
  } else if (ticket.prize === 1) {
    estado = 'Pending Payment';
  } else {
    estado = 'Pending';
  }

  const sorteoCerrado = (ticket.paid === 1);

  const montoPagado = typeof ticket.amount_paid === 'number'
    ? ticket.amount_paid
    : (
      ticket.paid === 1 && ticket.prize === 1 && typeof ticket.award === 'number'
        ? Number(ticket.award)
        : 0
    );

  return {
    id: ticket.serial,
    fecha: ticket.date_bet,
    fecha_creacion: ticket.created_at,
    loteria: ticket.lottery_name || (ticket.lottery && ticket.lottery[0]) || '',
    monto: Number(ticket.amount) || 0,
    premiado: ticket.prize === 1,
    montoPremio: Number(ticket.award) || 0,
    montoPagado,
    estado,
    sorteoCerrado,
    raw: ticket,
    prize: ticket.prize,
  };
}

export default function TicketManagerDashboard({ tickets: initialTickets = [], defaultFecha }) {
  const { t, language } = useTranslation();

  // UI Filters
  const [filterPeriodo, setFilterPeriodo] = useState('dia');
  const [filterLoteria, setFilterLoteria] = useState('todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [myTicket, setMyTicket] = useState('');
  const [typeTicket, setTypeTicket] = useState('');

  // Ticket state
  const [tickets, setTickets] = useState(
    Array.isArray(initialTickets)
      ? initialTickets.map(mapApiTicketToInternal)
      : []
  );

  // Feedback/loading indicator
  const [loading, setLoading] = useState(false);

  // --- Add pageSize control for more records ---
  const pageSizeOptions = [10, 25, 50, 100];
  const [pageSize, setPageSize] = useState(10);
  const [tablePage, setTablePage] = useState(0);

  // API to refresh ticket info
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
        setTickets(dataArr.map(mapApiTicketToInternal));
      }
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const showTicket = (id) => {
    const type = id && id.includes('CB-');
    setMyTicket(id);
    setTypeTicket(type);
  };

  const loteriasDisponibles = useMemo(() => {
    const setLoteria = new Set();
    tickets.forEach(t => {
      if (t.loteria) setLoteria.add(t.loteria);
    });
    return Array.from(setLoteria);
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
  const hoyString = defaultFecha || getCaracasDateString();
  const hoy = useMemo(() => new Date(hoyString), [hoyString]);

  const filteredTickets = useMemo(() => {
    return tickets.filter(ticket => {
      const fechaTicket = new Date(ticket.fecha);
      let cumplePeriodo = true;
      const diffTiempo = Math.abs(hoy - fechaTicket);
      const diffDias = Math.ceil(diffTiempo / (1000 * 60 * 60 * 24));

      if (filterPeriodo === 'dia') {
        cumplePeriodo = ticket.fecha === hoyString;
      } else if (filterPeriodo === 'semana') {
        cumplePeriodo = diffDias <= 7 && hoy >= fechaTicket;
      } else if (filterPeriodo === 'mes') {
        cumplePeriodo = fechaTicket.getMonth() === hoy.getMonth() && fechaTicket.getFullYear() === hoy.getFullYear();
      } else if (filterPeriodo === 'personalizado' && dateFrom && dateTo) {
        const desde = new Date(dateFrom);
        const hasta = new Date(dateTo);
        cumplePeriodo = fechaTicket >= desde && fechaTicket <= hasta;
      }

      const cumpleLoteria = filterLoteria === 'todas' || ticket.loteria === filterLoteria;

      const idString = (ticket && typeof ticket.id === 'string')
        ? ticket.id
        : (ticket && typeof ticket.id === 'number'
            ? ticket.id.toString()
            : ''
          );
      const cumpleBusqueda = idString.toLowerCase().includes(searchTerm.toLowerCase());

      return cumplePeriodo && cumpleLoteria && cumpleBusqueda;
    });
  }, [tickets, filterPeriodo, filterLoteria, searchTerm, dateFrom, dateTo, hoy, hoyString]);

  // --- RULE: Do not count amounts if ticket is canceled (prize === 2 or estado === 'Canceled') ---
  const metrics = useMemo(() => {
    return filteredTickets.reduce((acc, tkt) => {
      const isCancelado = tkt.prize === 2 || tkt.estado === 'Canceled';
      if (!isCancelado) {
        acc.totalMonto += tkt.monto;
        acc.totalPremios += tkt.montoPremio;
        acc.totalPagado += tkt.montoPagado || 0;
      }
      acc.cantidadTickets += 1;
      if (!isCancelado && tkt.premiado) acc.ticketsGanadores += 1;
      return acc;
    }, { totalMonto: 0, totalPremios: 0, totalPagado: 0, cantidadTickets: 0, ticketsGanadores: 0 });
  }, [filteredTickets]);
  // --------------------------------------------------------------------------

  const formatCurrency = (value) => {
    return formatAmount(value, language);
  };

  // -- API to pay ticket --
  const handlePagarTicket = async (ticket) => {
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

  // -- API to cancel ticket --
  const handleCancelarTicket = async (ticket) => {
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

  // Logic for action buttons
  const puedeMostrarPagar = (ticket) =>
    ticket.premiado === true && ticket.estado !== 'Accredited';

  /**
   * Devuelve el registro con la hora menor, usando la propiedad 'hour_draw' del objeto.
   * @param {Array<Object>} draws - Array de objetos con la propiedad hour_draw, formato 'HH:MM:SS'
   * @returns {Object|null} El objeto con la hora mínima, o null si vacío
   */
  function getDrawWithEarliestHour(draws) {
    if (!Array.isArray(draws) || draws.length === 0) return null;
    // Compara usando hour_draw asumiendo que siempre es tipo "HH:MM:SS"
    return draws.reduce((minDraw, current) => {
      if (!minDraw) return current;
      // Compara lexicográficamente "HH:MM:SS"
      if (
        typeof current.hour_draw === "string" &&
        typeof minDraw.hour_draw === "string" &&
        current.hour_draw < minDraw.hour_draw
      ) {
        return current;
      }
      return minDraw;
    }, null);
  }

  // Devuelve true si la fecha/hora del sistema ha pasado la fecha/hora del ticket (ej. 2026-08-22 2 Pm)
  const yaPasoFechaDelTicket = (ticket) => {
    // console.log(ticket);
    let hourString = '';
    if (ticket.raw?.draw.length > 0 && ticket.raw?.combination === null) {
      if (!ticket.fecha || !ticket.raw?.draw?.[0]) return false;
      // dateString: '2026-08-22', hourString: ej. '2 Pm' (puede variar)
      hourString = ticket.raw.draw[0];
    } else if (ticket.raw?.draw.length === 0 && ticket.raw?.combination !== null) {
      const playsString = getDrawWithEarliestHour(parseJsonString(ticket.raw.combination));
      hourString = playsString.draw;
    }
   const dateString = ticket.fecha;


    // Normaliza hourString: reemplazar 'Pm'/'pm'/'AM'/'am' -> 'PM'/'AM' para Date.parse
    hourString = hourString
      .replace(/(\d+)\s*([AaPp][Mm])/, (_, hr, ampm) => `${hr}:00 ${ampm.toUpperCase()}`);

    // Si tiene por ejemplo formato '14:00', lo forzamos a '14:00' (24h) para Date
    if (!/AM|PM/i.test(hourString) && !/:/.test(hourString)) {
      hourString = hourString + ':00';
    }

    // Unir en un string de fecha y hora completa local
    const targetDateTimeString = `${dateString} ${hourString}`;
    const targetDate = new Date(targetDateTimeString);
    // Intenta parsear tipo '2026-08-22 2 PM'
    const altString = `${dateString} ${hourString}`;
    try {
      if (targetDate && !isNaN(targetDate.getTime())) {
        return new Date() > targetDate;
      }
    } catch (e) {
      return false;
    }
    // Nueva fecha/hora del sistema
    const now = new Date();
    // Retorna true si ya pasó la fecha/hora límite
    return now > targetDate;
  };

  // Ahora puedeMostrarCancelar considera si ya pasó la hora o no.
  const puedeMostrarCancelar = (ticket) => {
    if (ticket?.raw?.active === 0) {
      return true;
    }
    // Solo cancelar si es NO premiado, sorteo no cerrado, no cancelado, y aún NO ha pasado la fecha/hora de sorteo
    return (
      ticket.premiado === false &&
      ticket.sorteoCerrado === false &&
      ticket.estado !== 'Canceled' &&
      !yaPasoFechaDelTicket(ticket)
    );
  };

  // Columns: "Paid" column next to Prize
  // -- Changes: remove width props to avoid DOM warning --
  const columns = [
    {
      name: t('Ticket ID'),
      // width: "132px", // Removed
      selector: row => row.id,
      sortable: true,
      cell: row => (
        <span
          className="font-medium text-blue-600 cursor-pointer hover:underline"
          onClick={() => showTicket(row.id)}
          title="Ver ticket"
        >
          {row.id}
        </span>
      ),
    },
    {
      name: t('Date'),
      // width: "132px", // Removed
      selector: row => row.fecha,
      sortable: true,
      cell: row => <span className="text-gray-500">{formatDateTime(row.fecha_creacion, language)}</span>,
    },
    {
      name: t('Lottery'),
      // width: "160px", // Removed
      selector: row => row.loteria,
      sortable: true,
      cell: row => <span className="font-medium">{row.loteria}</span>,
    },
    {
      name: t('Bet Amount'),
      // width: "132px", // Removed
      selector: row => row.monto,
      sortable: true,
      cell: row => <span className="font-semibold">{formatCurrency(row.monto)}</span>,
    },
    {
      name: t('Prize'),
      // width: "132px", // Removed
      selector: row => row.montoPremio,
      sortable: true,
      cell: row => (
        <span>
          {
            row.premiado
              ? <span className="text-emerald-600 font-bold">{formatCurrency(row.montoPremio)}</span>
              : <span className="text-gray-400">-</span>
          }
        </span>
      ),
    },
    {
      name: t('Paid'),
      // width: "132px", // Removed
      selector: row => row.montoPagado,
      sortable: true,
      cell: row =>
        row.montoPagado && row.montoPagado > 0
          ? <span className="text-blue-700 font-semibold">{formatCurrency(row.montoPagado)}</span>
          : <span className="text-gray-400">-</span>,
    },
    {
      name: t('Status'),
      // width: "132px", // Removed
      selector: row => row.estado,
      sortable: true,
      cell: row => (
        <span className={`inline-flex min-w-max items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          (row.prize === 2 || row.estado === 'Canceled')
            ? 'bg-red-100 text-red-700 ring-1 ring-red-600/20'
            : row.estado === 'Accredited'
              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
              : row.estado === 'Pending Payment'
                ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-600/20'
                : 'bg-gray-100 text-gray-700'
        }`}>
          {row.prize === 2 ? t('Canceled')
            : row.estado === 'Accredited' ? t('Accredited')
            : row.estado === 'Pending Payment' ? t('Pending Payment')
            : row.estado === 'Pending' ? t('Pendings')
            : t(row.estado)}
        </span>
      ),
    },
    {
      name: t('Actions'),
      ignoreRowClick: true,
      // allowOverflow: true,  // <-- REMOVE this line to prevent the warning
      // Fix: remove 'button' prop from DataTable columns definition; this is not a valid DOM attribute and causes React warning
      cell: row => (
        <div className="flex gap-2">
          {puedeMostrarPagar(row) && (
            <button
              className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-white text-xs font-semibold shadow transition"
              onClick={() => handlePagarTicket(row)}
              title={t("Pay Ticket")}
            >
              {t("Pay")}
            </button>
          )}
          {puedeMostrarCancelar(row) && row.raw.prize === 0 && (
            <button
              className="px-3 py-1 bg-red-500 hover:bg-red-700 rounded text-white text-xs font-semibold shadow transition"
              onClick={() => handleCancelarTicket(row)}
              title={t("Cancel Ticket")}
            >
              {row.raw.active === 1 ? t("Cancel") : t("Cancel due to inactive draw")}
            </button>
          )}
        </div>
      ),
    }
  ];

  // Reset page when filters change
  useEffect(() => {
    setTablePage(0);
  }, [filteredTickets, pageSize]);

  // Frontend pagination with dynamic pageSize:
  const totalRows = filteredTickets.length;
  const displayedTickets = useMemo(() => {
    const start = tablePage * pageSize;
    const end = start + pageSize;
    return filteredTickets.slice(start, end);
  }, [filteredTickets, tablePage, pageSize]);

  const handlePageChange = (page) => {
    setTablePage(page - 1);
  };

  // Change page size (rows per page)
  const handlePerRowsChange = (newPageSize, page) => {
    setPageSize(newPageSize);
    setTablePage(page - 1); // DataTable is 1-based
  };

  // Period/filter translation
  const periodTranslations = {
    dia: t("Today"),
    semana: t("This Week"),
    mes: t("This Month"),
    personalizado: t("Custom"),
  };

  const labelGanadores = t("winners");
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

      <ViewTicket ticket={myTicket} typePlay={typeTicket} />

      <div className="p-6 bg-gray-50 h-[100%] text-slate-800">
        {/* Module Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 pb-4 border-b border-gray-200">
          {/* Time Filters */}
          <div className="flex bg-white p-1 rounded-lg shadow-sm border border-gray-200 mt-4 md:mt-0 max-w-full">
            {['dia', 'semana', 'mes', 'personalizado'].map((periodo) => (
              <button
                key={periodo}
                onClick={() => setFilterPeriodo(periodo)}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all capitalize truncate ${filterPeriodo === periodo
                    ? 'bg-[#0f2447] text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                title={periodTranslations[periodo]}
              >
                {periodTranslations[periodo]}
              </button>
            ))}
          </div>
        </div>

        {/* Custom range filter */}
        {filterPeriodo === 'personalizado' && (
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
              <h3 className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(metrics.totalMonto)}</h3>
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
                  {formatCurrency(metrics.totalPremios)}
                </span>
                <span className="ml-2 text-blue-800 text-lg">
                  / {formatCurrency(metrics.totalPagado)}
                </span>
              </h3>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><Award className="w-6 h-6" /></div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t("Balance (Profit)")}</p>
              <h3 className={`text-xl font-bold mt-1 ${metrics.totalMonto - metrics.totalPremios >= 0 ? 'text-blue-900' : 'text-red-600'}`}>
                {formatCurrency(metrics.totalMonto - metrics.totalPremios)}
              </h3>
            </div>
            <div className="p-3 bg-slate-50 text-slate-600 rounded-lg"><Calendar className="w-6 h-6" /></div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t("Tickets Issued")}</p>
              <h3 className="text-xl font-bold text-slate-900 mt-1">{metrics.cantidadTickets} <span className="text-xs font-normal text-gray-400">({metrics.ticketsGanadores} {labelGanadores})</span></h3>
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
              value={filterLoteria}
              onChange={(e) => setFilterLoteria(e.target.value)}
              className="border border-gray-200 rounded-lg p-2 text-sm focus:outline-none bg-white font-medium"
            >
              <option value="todas">{t("All Lotteries")}</option>
              {loteriasDisponibles.map((loteria) => (
                <option key={loteria} value={loteria}>{loteria}</option>
              ))}
            </select>
          </div>
        </div>

        {/* DataTable like Plays */}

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
