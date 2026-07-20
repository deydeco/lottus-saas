import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { useTranslation } from "../../TranslationContext";
import { BarChart3, Wallet, Award, Calendar, Layers, Search, FileText } from "lucide-react";
// ATENCIÓN: ¡Estamos usando 'react-data-table-component' pero la definición previa de columns NO es compatible!
// DataTable espera 'columns' como un arreglo de objetos con las claves 'name', 'selector', 'cell', etc.
// Por eso los datos no se muestran. Corregimos eso aquí:
import DataTable from 'react-data-table-component';

function mapApiTicketToInternal(ticket) {
  const estado =
    ticket.paid === 1
      ? 'Acreditado'
      : ticket.prize === 1
      ? 'Pendiente de Pago'
      : 'Pendiente';

  const sorteoCerrado = (ticket.paid === 1);

  return {
    id: ticket.serial,
    fecha: ticket.date_bet,
    loteria: ticket.lottery_name || (ticket.lottery && ticket.lottery[0]) || '',
    monto: Number(ticket.amount) || 0,
    premiado: ticket.prize === 1,
    montoPremio: Number(ticket.award) || 0,
    estado,
    sorteoCerrado,
    raw: ticket,
  };
}

export default function TicketManagerDashboard({ tickets: initialTickets = [], defaultFecha }) {
  const { t, language } = useTranslation();

  // Filtros UI
  const [filterPeriodo, setFilterPeriodo] = useState('dia');
  const [filterLoteria, setFilterLoteria] = useState('todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Estado de tickets
  const [tickets, setTickets] = useState(
    Array.isArray(initialTickets)
      ? initialTickets.map(mapApiTicketToInternal)
      : []
  );

  const fetchTickets = async () => {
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
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const loteriasDisponibles = useMemo(() => {
    const setLoteria = new Set();
    tickets.forEach(t => {
      if (t.loteria) setLoteria.add(t.loteria);
    });
    return Array.from(setLoteria);
  }, [tickets]);

  const hoyString = defaultFecha || (new Date().toISOString().slice(0, 10));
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

  const metrics = useMemo(() => {
    return filteredTickets.reduce((acc, tkt) => {
      acc.totalMonto += tkt.monto;
      acc.totalPremios += tkt.montoPremio;
      acc.cantidadTickets += 1;
      if (tkt.premiado) acc.ticketsGanadores += 1;
      return acc;
    }, { totalMonto: 0, totalPremios: 0, cantidadTickets: 0, ticketsGanadores: 0 });
  }, [filteredTickets]);

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('es-VE', { style: 'currency', currency: 'VES' })
      .format(value)
      .replace('VES', 'Bs.');
  };

  const handlePagarTicket = (ticket) => {
    alert(`Ticket ${ticket.id} pagado!`);
  };

  const handleCancelarTicket = (ticket) => {
    alert(`Ticket ${ticket.id} cancelado!`);
  };

  const puedeMostrarPagar = (ticket) =>
    ticket.premiado === true && ticket.estado !== 'Acreditado';

  const puedeMostrarCancelar = (ticket) =>
    ticket.premiado === false && ticket.sorteoCerrado === false && ticket.estado !== 'Cancelado';

  // ------------ CORRECCIÓN EN LAS COLUMNS PARA 'react-data-table-component' --------------
  //
  //   El componente requiere:
  //   - name: Título columna
  //   - selector: Propiedad de fila
  //   - cell?: función (row) => ReactNode
  //
  //   Y NO USA accessor/Header/Cell/row/original/etc del anterior.
  // ---------------------------------------------------------------------------------------
  const columns = [
    {
      name: 'ID Ticket',
      selector: row => row.id,
      sortable: true,
      cell: row => <span className="font-medium text-blue-600 cursor-pointer hover:underline">{row.id}</span>,
    },
    {
      name: 'Fecha',
      selector: row => row.fecha,
      sortable: true,
      cell: row => <span className="text-gray-500">{row.fecha}</span>,
    },
    {
      name: 'Lotería',
      selector: row => row.loteria,
      sortable: true,
      cell: row => <span className="font-medium">{row.loteria}</span>,
    },
    {
      name: 'Monto Jugado',
      selector: row => row.monto,
      sortable: true,
      cell: row => <span className="font-semibold">{formatCurrency(row.monto)}</span>,
    },
    {
      name: 'Premio',
      selector: row => row.montoPremio,
      sortable: true,
      cell: row => (row.premiado
        ? <span className="text-emerald-600 font-bold">{formatCurrency(row.montoPremio)}</span>
        : <span className="text-gray-400">-</span>
      ),
    },
    {
      name: 'Estado',
      selector: row => row.estado,
      sortable: true,
      cell: row => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          row.estado === 'Acreditado'
            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
            : row.estado === 'Cancelado'
              ? 'bg-red-100 text-red-700 ring-1 ring-red-600/20'
              : row.estado === 'Pendiente de Pago'
                ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-600/20'
                : 'bg-gray-100 text-gray-700'
        }`}>
          {row.estado}
        </span>
      ),
    },
    {
      name: 'Acciones',
      ignoreRowClick: true,
      allowOverflow: true,
      button: true,
      cell: row => (
        <div className="flex gap-2">
          {puedeMostrarPagar(row) && (
            <button
              className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-white text-xs font-semibold shadow transition"
              onClick={() => handlePagarTicket(row)}
              title="Pagar Ticket"
            >
              Pagar
            </button>
          )}
          {puedeMostrarCancelar(row) && (
            <button
              className="px-3 py-1 bg-red-500 hover:bg-red-700 rounded text-white text-xs font-semibold shadow transition"
              onClick={() => handleCancelarTicket(row)}
              title="Cancelar Ticket"
            >
              Cancelar
            </button>
          )}
        </div>
      ),
    }
  ];

  const [tablePage, setTablePage] = useState(0);
  const pageSize = 10;

  useEffect(() => {
    setTablePage(0);
  }, [filteredTickets]);

  // react-data-table-component la paginación se hace a través de 'pagination', 'paginationServer', 'onChangePage', etc.
  // El prop 'page' y 'rowCount' que usabas no existen ahí, ni 'manualPagination'.
  // Ver: https://www.npmjs.com/package/react-data-table-component
  // Implementemos paginación frontend simple:
  const totalRows = filteredTickets.length;
  const displayedTickets = useMemo(() => {
    const start = tablePage * pageSize;
    const end = start + pageSize;
    return filteredTickets.slice(start, end);
  }, [filteredTickets, tablePage, pageSize]);

  const handlePageChange = (page) => {
    setTablePage(page - 1); // DataTable component is 1-based for pages
  };

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800"></h2>
      }
    >
      <Head title={t("Tickets")} />
      <div className="p-6 bg-gray-50 min-h-screen text-slate-800">
        {/* Encabezado del Módulo */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 pb-4 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-[#0f2447] flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-[#0f2447]" /> Gestión y Reporte de Tickets
            </h2>
            <p className="text-sm text-gray-500">
              Monitoreo de ingresos, premios distribuidos y rendimiento por lotería.
            </p>
          </div>
          {/* Filtros de Tiempo */}
          <div className="flex bg-white p-1 rounded-lg shadow-sm border border-gray-200 mt-4 md:mt-0">
            {['dia', 'semana', 'mes', 'personalizado'].map((periodo) => (
              <button
                key={periodo}
                onClick={() => setFilterPeriodo(periodo)}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all capitalize ${
                  filterPeriodo === periodo
                    ? 'bg-[#0f2447] text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {periodo === 'dia'
                  ? 'Hoy'
                  : periodo === 'semana'
                  ? 'Esta Semana'
                  : periodo === 'mes'
                  ? 'Este Mes'
                  : 'Personalizado'}
              </button>
            ))}
          </div>
        </div>

        {/* Filtro por rango personalizado */}
        {filterPeriodo === 'personalizado' && (
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <div>
              <label className="block text-xs text-gray-500">Desde:</label>
              <input
                type="date"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                className="border border-gray-300 px-2 py-1 rounded-md text-sm"
                max={dateTo || undefined}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500">Hasta:</label>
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

        {/* Tarjetas de Métricas (KPIs) */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Monto Generado</p>
              <h3 className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(metrics.totalMonto)}</h3>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><Wallet className="w-6 h-6" /></div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Monto Premiado</p>
              <h3 className="text-xl font-bold text-emerald-600 mt-1">{formatCurrency(metrics.totalPremios)}</h3>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><Award className="w-6 h-6" /></div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Balance (Utilidad)</p>
              <h3 className={`text-xl font-bold mt-1 ${metrics.totalMonto - metrics.totalPremios >= 0 ? 'text-blue-900' : 'text-red-600'}`}>
                {formatCurrency(metrics.totalMonto - metrics.totalPremios)}
              </h3>
            </div>
            <div className="p-3 bg-slate-50 text-slate-600 rounded-lg"><Calendar className="w-6 h-6" /></div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Tickets Emitidos</p>
              <h3 className="text-xl font-bold text-slate-900 mt-1">{metrics.cantidadTickets} <span className="text-xs font-normal text-gray-400">({metrics.ticketsGanadores} ganadores)</span></h3>
            </div>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-lg"><FileText className="w-6 h-6" /></div>
          </div>
        </div>

        {/* Barra de Filtros Secundarios */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 justify-between items-center mb-6">
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Buscar por ID de Ticket..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            <Layers className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-600">Filtrar Lotería:</span>
            <select
              value={filterLoteria}
              onChange={(e) => setFilterLoteria(e.target.value)}
              className="border border-gray-200 rounded-lg p-2 text-sm focus:outline-none bg-white font-medium"
            >
              <option value="todas">Todas las Loterías</option>
              {loteriasDisponibles.map((loteria) => (
                <option key={loteria} value={loteria}>{loteria}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Tabla DataTable estilo Plays */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <DataTable
            columns={columns}
            data={displayedTickets}
            pagination
            paginationServer
            paginationTotalRows={totalRows}
            paginationPerPage={pageSize}
            paginationDefaultPage={tablePage + 1}
            onChangePage={handlePageChange}
            noDataComponent={
              <div className="p-8 text-center text-gray-400 text-sm">
                No se encontraron tickets con los filtros seleccionados.
              </div>
            }
            className="divide-y divide-gray-100 text-sm"
            highlightOnHover
            pointerOnHover
            responsive
          />
        </div>
      </div>
    </AuthenticatedLayout>
  );
}
