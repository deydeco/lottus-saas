import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../TranslationContext';
import DataTable from 'react-data-table-component';
import { formatAmount } from "@/Utils/Formats";
import ViewTicket from "@/Utils/ViewTicket";

export default function Plays() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [filterText, setFilterText] = useState('');
  const [myTicket, setMyTicket] = useState('');
  const [typeTicket, setTypeTicket] = useState('');

  const showTicket = (id) => {
    setMyTicket(null);
    setTypeTicket(null);
    setTimeout(() => {
      setMyTicket(id);
    }, 10);
  };

  const fetchMyBets = async () => {
    try {
      setLoading(true);
      const apiUrl = '/roullete/my-bets?type=all';
      const response = await axios.get(apiUrl);
      const responseData = response?.data;

      if (responseData?.success === false) {
        setData([]);
        setMessage(responseData?.message || 'No records');
      } else {
        const list = Array.isArray(responseData?.data) ? responseData.data : [];
        setData(list);
        setMessage('');
      }
    } catch {
      setData([]);
      setMessage('No records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyBets();
  }, []);

  const { t, language } = useTranslation();

  const columns = [
    {
      name: t('Lottery'),
      selector: row => row.lottery,
      sortable: true,
      cell: row => {
        // Si hay mas de una loteria asociada mostrar "Multiples jugadas", sino mostrar la loteria real
        const hasMultiple = Array.isArray(row.lottery) && row.lottery.length > 1;
        const label = hasMultiple ? t(row.lottery_name) : t(Array.isArray(row.lottery) && row.lottery.length ? `${ row.lottery_name }` : row.lottery_name);
        return (
          <span
            style={{
              display: 'block',
              minWidth: 120,
              maxWidth: 180,
              whiteSpace: 'normal',
              overflow: 'auto'
            }}
          >
            <span
              className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded-md text-xs font-semibold px-2.5 py-1 mr-1 mb-1 shadow-sm hover:bg-emerald-100/70 transition-all cursor-pointer"
              onClick={() => showTicket(row.serial)}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              {label}
            </span>
          </span>
        );
      },
      width: '220px',
    },
    {
      name: t('Draw'),
      selector: row => row.draw,
      sortable: true,
      cell: row => (
        <span style={{ display: 'block', minWidth: 150 /* ajusta el valor segun tu necesidad */, maxWidth: 220, whiteSpace: 'normal', overflow: 'auto' }} onClick={() => showTicket(row.serial)}>
          {row.draw.map((draw, idx) => (
            <span
              key={draw + idx}
              className="inline-flex items-center bg-sky-50 text-sky-700 border border-sky-200/80 text-xs font-semibold rounded-full px-2.5 py-0.5 mr-1 mb-1 shadow-sm"
            >
              {draw}
            </span>
          ))}
          {row.draw.length === 0 ? '-' : ''}
        </span>
      ),
      width: '280px',
    },
    { name: t('Amount'), selector: row => formatAmount(row.amount, language), sortable: true },
    {
      name: t('Date Bet'),
      selector: row => row.date_bet,
      sortable: true,
      cell: row => {
        let d;
        if (typeof row.date_bet === "string" && /^\d{4}-\d{2}-\d{2}/.test(row.date_bet)) {
          const [year, month, day] = row.date_bet.split('-').map(Number);
          d = new Date(year, month - 1, day);
        } else {
          d = new Date(row.date_bet);
        }
        const pad = n => n.toString().padStart(2, '0');
        let formatted;
        if (language === "es") {
          formatted = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
        } else {
          formatted = `${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${d.getFullYear()}`;
        }
        return formatted;
      }
    },
    { name: t('Hour Bet'), selector: row => row.hour_bet, sortable: true },
    { name: t('Serial'), selector: row => row.serial, sortable: true, cell: row => <span className="text-blue-700 font-semibold hover:underline cursor-pointer" onClick={() => showTicket(row.serial)}><FontAwesomeIcon icon="ticket" /> {row.serial}</span> },
    {
      name: t('Winning Ticket'),
      selector: row => row.prize,
      sortable: true,
      sortFunction: (a, b) => (b.prize - a.prize), // ordena primero los ganadores (1), despues los perdedores (0)
      cell: row => statusTicket(row.prize)
    },
    { name: t('Award'), selector: row => formatAmount(row.award, language), sortable: true },
    {
      name: t('Paid'),
      selector: row => row.paid, // Usar "paid" como base de ordenamiento verdadero
      sortable: true,
      sortFunction: (a, b) => (b.paid - a.paid), // Ordena los pagados (1) primero
      cell: row => ticketPaid(row.paid)
    },
  ];
  const statusTicket = (prize) => {
    return (
      <span className={prize === 1
        ? "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-sm"
        : "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 shadow-sm"}>
        <span className={`w-1.5 h-1.5 rounded-full ${prize === 1 ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
        {prize === 1 ? t('Winning Ticket') : t('Not a winner')}
      </span>
    );
  };
  const ticketPaid = (paid) => {
    return (
      <span className={paid === 1
        ? "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200/80 shadow-sm"
        : "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/80 shadow-sm"}>
        <span className={`w-1.5 h-1.5 rounded-full ${paid === 1 ? 'bg-cyan-500' : 'bg-amber-500'}`}></span>
        {paid === 1 ? t('Paid') : t('Unpaid')}
      </span>
    );
  };

  const filteredItems = data.filter(item =>
    (item.lottery && String(item.lottery).toLowerCase().includes(filterText.toLowerCase())) ||
    (item.draw && String(item.draw).toLowerCase().includes(filterText.toLowerCase())) ||
    (item.amount && String(item.amount).toLowerCase().includes(filterText.toLowerCase())) ||
    (item.serial && String(item.serial).toLowerCase().includes(filterText.toLowerCase())) ||
    (item.award && String(item.award).toLowerCase().includes(filterText.toLowerCase()))
  );

  const subHeaderComponentMemo = useMemo(() => {
    return (
      <div className="flex flex-col md:flex-row items-center justify-end w-full gap-4">
        <div className="flex items-center gap-2">
          <span className="text-gray-600">{t('Search')}:</span>
          <input
            type="text"
            className="border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
            value={filterText}
            onChange={e => setFilterText(e.target.value)}
          />
        </div>
      </div>
    );
  }, [filterText, t]);

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          <FontAwesomeIcon icon="clock-rotate-left" /> {t("Plays")}
        </h2>
      }
      bgImage='banner_selva_right_animals'
    >
      <Head title={t("My plays")} />

      <ViewTicket ticket={myTicket} typePlay={typeTicket} />

      <div className="py-6">
        <div className="mx-auto max-w-full sm:px-6 lg:px-8">
          <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
            <div className="p-6 text-gray-900">
              <DataTable
                columns={columns}
                data={filteredItems}
                pagination
                highlightOnHover
                customStyles={{
                  rows: {
                    highlightOnHoverStyle: {
                      backgroundColor: '#fbfbfb', // color de hover personalizado
                      cursor: 'pointer',
                      transition: 'background-color 0.15s',
                    },
                  },
                }}
                pointerOnHover
                subHeader
                subHeaderComponent={subHeaderComponentMemo}
                noDataComponent={
                  <div className="py-12 text-gray-500">{t(message || t('No records'))}</div>
                }
                paginationComponentOptions={{
                  rowsPerPageText: t('Rows per page'),
                  rangeSeparatorText: t('of'),
                  selectAllRowsItem: true,
                  selectAllRowsItemText: t('All'),
                }}
                progressPending={loading}
                progressComponent={
                  <div style={{ width: '-webkit-fill-available' }} className="bg-blue-50 min-h-[20vh] opacity-50 flex items-center justify-center w-full">
                    {t('Loading data')}...
                  </div>
                }
              />
            </div>
          </div>
        </div>
      </div>
    </AuthenticatedLayout>
  );
}
