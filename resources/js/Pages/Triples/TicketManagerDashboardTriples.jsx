import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { useTranslation } from "@/TranslationContext";
import { formatAmount, formatDateTime } from "@/Utils/Formats";
import ViewTicket from "@/Utils/ViewTicket";
import { BarChart3, Wallet, Award, Calendar, Layers, Search, FileText } from "lucide-react";
import DataTable from 'react-data-table-component';

/*
  --- Traducciones utilizadas ---
  "Ticket ID": "ID de Ticket",
  "View triple ticket": "Ver ticket triple",
  "Date": "Fecha",
  "Lottery": "Lotería",
  "Amount": "Monto",
  "Prize": "Premio",
  "Paid": "Pagado",
  "Status": "Estado",
  "Actions": "Acciones",
  "Pay triple": "Pagar triple",
  "Pay": "Pagar",
  "Cancel triple": "Cancelar triple",
  "Cancel": "Cancelar",
  "Cancel for inactive draw": "Cancelar por sorteo inactivo",
  "Cancelled": "Cancelado",
  "Accredited": "Acreditado",
  "Pending Payment": "Pendiente de pago",
  "Pending": "Pendiente",
  "Mark this ticket as winning and paid?": "¿Marcar este ticket como ganador y pagado?",
  "Error processing payment.": "Error procesando el pago.",
  "Are you sure you want to cancel this ticket?": "¿Estás seguro de cancelar este ticket?",
  "Error cancelling ticket.": "Error cancelando el ticket.",
  "Today": "Hoy",
  "This week": "Esta semana",
  "This month": "Este mes",
  "Custom": "Personalizado",
  "winners": "ganadores",
  "Management and triples report": "Gestión y reporte de triples",
  "Triples": "Triples",
  "From:": "Desde:",
  "To:": "Hasta:",
  "Amount generated": "Monto generado",
  "Prize amount": "Monto premio",
  "/ Paid": "/ Pagado",
  "Balance (profit)": "Balance (ganancia)",
  "Tickets issued": "Tickets emitidos",
  "Search by serial or triple...": "Buscar por serial o triple...",
  "Filter lottery:": "Filtrar lotería:",
  "All lotteries": "Todas las loterías",
  "No triples found with the selected filters.": "No se encontraron triples con los filtros seleccionados."
*/

function mapApiTriplesTicketToInternal(ticket) {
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
    triple: ticket.triple || (ticket.plays ? ticket.plays.map(p => p.number).join(', ') : ''),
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

export default function TicketManagerDashboardTriples({ tickets: initialTickets = [], defaultFecha }) {
  const { t, language } = useTranslation();

  // Filtros de UI
  const [filterPeriodo, setFilterPeriodo] = useState('dia');
  const [filterLoteria, setFilterLoteria] = useState('todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [myTicket, setMyTicket] = useState('');
  const [typeTicket, setTypeTicket] = useState('');

  // State para los tickets (jugadas triples)
  const [tickets, setTickets] = useState(
    Array.isArray(initialTickets)
      ? initialTickets.map(mapApiTriplesTicketToInternal)
      : []
  );

  // Loader
  const [loading, setLoading] = useState(false);

  // Paginación
  const pageSizeOptions = [10, 25, 50, 100];
  const [pageSize, setPageSize] = useState(10);
  const [tablePage, setTablePage] = useState(0);

  // API: Consultar jugadas de triples
  const fetchTickets = async () => {
    setLoading(true);
    try {
      const apiUrl = '/triple-lotteries/my-bets?type=all';
      const response = await axios.get(apiUrl);
      const responseData = response?.data;

      if (responseData?.success === false) {
        setTickets([]);
      } else {
        const dataArr = Array.isArray(responseData?.data) ? responseData.data : [];
        setTickets(dataArr.map(mapApiTriplesTicketToInternal));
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
    setMyTicket(id);
    setTypeTicket('triple');
  };

  const loteriasDisponibles = useMemo(() => {
    const setLoteria = new Set();
    tickets.forEach(t => {
      if (t.loteria) setLoteria.add(t.loteria);
    });
    return Array.from(setLoteria);
  }, [tickets]);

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
      const cumpleBusqueda = idString.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (ticket.triple && ticket.triple.includes(searchTerm));

      return cumplePeriodo && cumpleLoteria && cumpleBusqueda;
    });
  }, [tickets, filterPeriodo, filterLoteria, searchTerm, dateFrom, dateTo, hoy, hoyString]);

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

  const formatCurrency = (value) => {
    return formatAmount(value, language);
  };

  const handlePagarTicket = async (ticket) => {
    if (!confirm(t('Mark this ticket as winning and paid?'))) return;
    try {
      const response = await axios.patch(`/triple-lotteries/tickets/${ticket?.raw?.ticket_id}/pay`);
      alert(response.data.message);
      await fetchTickets();
    } catch (error) {
      alert(error.response?.data?.message || t('Error processing payment.'));
    }
  };

  const handleCancelarTicket = async (ticket) => {
    if (!confirm(t('Are you sure you want to cancel this ticket?'))) return;

    try {
      const response = await axios.patch(`/triple-lotteries/tickets/${ticket?.raw?.ticket_id}/cancel`);
      alert(response.data.message);
      await fetchTickets();
    } catch (error) {
      alert(error.response?.data?.message || t('Error cancelling ticket.'));
    }
  };


  const puedeMostrarPagar = (ticket) =>
    ticket.premiado === true && ticket.estado !== 'Accredited';

  function getDrawWithEarliestHour(draws) {
    if (!Array.isArray(draws) || draws.length === 0) return null;
    return draws.reduce((minDraw, current) => {
      if (!minDraw) return current;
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

  const yaPasoFechaDelTicket = (ticket) => {
    let hourString = '';
    if (ticket.raw?.draw && Array.isArray(ticket.raw.draw) && ticket.raw?.draw.length > 0) {
      hourString = ticket.raw.draw[0];
    }
    const dateString = ticket.fecha;

    hourString = hourString
      ? hourString.replace(/(\d+)\s*([AaPp][Mm])/, (_, hr, ampm) => `${hr}:00 ${ampm.toUpperCase()}`)
      : '00:00';
    if (!/AM|PM/i.test(hourString) && !/:/.test(hourString)) {
      hourString = hourString + ':00';
    }
    const targetDateTimeString = `${dateString} ${hourString}`;
    const targetDate = new Date(targetDateTimeString);
    try {
      if (targetDate && !isNaN(targetDate.getTime())) {
        return new Date() > targetDate;
      }
    } catch (e) {
      return false;
    }
    const now = new Date();
    return now > targetDate;
  };

  const puedeMostrarCancelar = (ticket) => {
    if (ticket?.raw?.active === 0) {
      return true;
    }
    return (
      ticket.premiado === false &&
      ticket.sorteoCerrado === false &&
      ticket.estado !== 'Canceled' &&
      !yaPasoFechaDelTicket(ticket)
    );
  };

  // COLUMNAS con textos en inglés y t()
  const columns = [
    {
      name: t('Ticket ID'),
      selector: row => row.id,
      sortable: true,
      cell: row => (
        <span
          className="font-medium text-blue-600 cursor-pointer hover:underline"
          onClick={() => showTicket(row.id)}
          title={t("View triple ticket")}
        >
          {row.id}
        </span>
      ),
    },
    {
      name: t('Date'),
      selector: row => row.fecha,
      sortable: true,
      cell: row => <span className="text-gray-500">{formatDateTime(row.fecha_creacion, language)}</span>,
    },
    {
      name: t('Lottery'),
      selector: row => row.loteria,
      sortable: true,
      cell: row => <span className="font-medium">{row.loteria}</span>,
    },
    // {
    //   name: t('Triple(s)'),
    //   selector: row => row.triple,
    //   sortable: false,
    //   cell: row => <span className="font-mono text-blue-800">{row.triple || '-'}</span>,
    // },
    {
      name: t('Amount'),
      selector: row => row.monto,
      sortable: true,
      cell: row => <span className="font-semibold">{formatCurrency(row.monto)}</span>,
    },
    {
      name: t('Prize'),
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
      selector: row => row.montoPagado,
      sortable: true,
      cell: row =>
        row.montoPagado && row.montoPagado > 0
          ? <span className="text-blue-700 font-semibold">{formatCurrency(row.montoPagado)}</span>
          : <span className="text-gray-400">-</span>,
    },
    {
      name: t('Status'),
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
          {row.prize === 2 ? t('Cancelled')
            : row.estado === 'Accredited' ? t('Accredited')
            : row.estado === 'Pending Payment' ? t('Pending Payment')
            : row.estado === 'Pending' ? t('Pending')
            : t(row.estado)}
        </span>
      ),
    },
    {
      name: t('Actions'),
      ignoreRowClick: true,
      cell: row => (
        <div className="flex gap-2">
          {puedeMostrarPagar(row) && (
            <button
              className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-white text-xs font-semibold shadow transition"
              onClick={() => handlePagarTicket(row)}
              title={t("Pay triple")}
            >
              {t("Pay")}
            </button>
          )}
          {puedeMostrarCancelar(row) && row.raw.prize === 0 && (
            <button
              className="px-3 py-1 bg-red-500 hover:bg-red-700 rounded text-white text-xs font-semibold shadow transition"
              onClick={() => handleCancelarTicket(row)}
              title={t("Cancel triple")}
            >
              {row.raw.active === 1 ? t("Cancel") : t("Cancel for inactive draw")}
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

  // Period translations in English
  const periodTranslations = {
    dia: t("Today"),
    semana: t("This week"),
    mes: t("This month"),
    personalizado: t("Custom"),
  };

  const labelGanadores = t("winners");
  return (
    <AuthenticatedLayout
      className='!bg-white'
      header={
        <h2 className="text-xl font-semibold flex">
          <BarChart3 className="w-6 h-6 text-[#0f2447] me-2" /> <span className="text-xl font-semibold flex text-white sm:text-gray-800" style={{textShadow: '-1px -1px 2px #aaa'}}>{t("Management and triples report")}</span>
        </h2>
      }
      bgImage='banner_right_triple'
      sizeBgImage='auto 220px'
    >
      <Head title={t("Triples")} />

      <ViewTicket ticket={myTicket} typePlay={typeTicket} />

      <div className="p-6 bg-gray-50 h-[100%] text-slate-800">
        {/* Cabecera módulo */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 pb-4 border-b border-gray-200">
          {/* Filtros de tiempo */}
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

        {/* Filtro personalizado */}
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

        {/* KPIs triples */}
        <div className="grid grid-cols-1 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-2 3xl:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t("Amount generated")}</p>
              <h3 className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(metrics.totalMonto)}</h3>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><Wallet className="w-6 h-6" /></div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                {t("Prize amount")} <span className="text-xs font-semibold text-slate-400">/ {t('Paid')}</span>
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
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t("Balance (profit)")}</p>
              <h3 className={`text-xl font-bold mt-1 ${metrics.totalMonto - metrics.totalPremios >= 0 ? 'text-blue-900' : 'text-red-600'}`}>
                {formatCurrency(metrics.totalMonto - metrics.totalPremios)}
              </h3>
            </div>
            <div className="p-3 bg-slate-50 text-slate-600 rounded-lg"><Calendar className="w-6 h-6" /></div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t("Tickets issued")}</p>
              <h3 className="text-xl font-bold text-slate-900 mt-1">{metrics.cantidadTickets} <span className="text-xs font-normal text-gray-400">({metrics.ticketsGanadores} {labelGanadores})</span></h3>
            </div>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-lg"><FileText className="w-6 h-6" /></div>
          </div>
        </div>

        {/* Barra secundaria de filtros */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 justify-between items-center mb-6">
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder={t("Search by serial or triple...")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            <Layers className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-600">{t("Filter lottery:")}</span>
            <select
              value={filterLoteria}
              onChange={(e) => setFilterLoteria(e.target.value)}
              className="border border-gray-200 rounded-lg p-2 text-sm focus:outline-none bg-white font-medium"
            >
              <option value="todas">{t("All lotteries")}</option>
              {loteriasDisponibles.map((loteria) => (
                <option key={loteria} value={loteria}>{loteria}</option>
              ))}
            </select>
          </div>
        </div>

        {/* DataTable para triples */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <DataTable
            columns={columns}
            data={displayedTickets}
            pagination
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
            paginationServer
            paginationTotalRows={totalRows}
            paginationPerPage={pageSize}
            paginationDefaultPage={tablePage + 1}
            onChangePage={handlePageChange}
            onChangeRowsPerPage={handlePerRowsChange}
            noDataComponent={
              <div className="p-8 text-center text-gray-400 text-sm">
                {t("No triples found with the selected filters.")}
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
