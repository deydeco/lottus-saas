import React, { useEffect, useMemo, useState, useRef } from 'react';
import axios from 'axios';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../TranslationContext';
import DataTable from 'react-data-table-component';
import ViewTicket from "@/Utils/ViewTicket";
import { formatAmount } from "@/Utils/Formats";

export default function HistoryBets({ type = '', nreg = 7}) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [filterText, setFilterText] = useState('');
  const [modalTicketData, setModalTicketData] = useState(null);
  const [ticketCurrent, setTicketCurrent] = useState(null);
  const [isModalTicketOpen, setIsModalTicketOpen] = useState(false);

  const [myTicket, setMyTicket] = useState('');
  const [typeTicket, setTypeTicket] = useState('');

  const showTicket = (id) => {
    setMyTicket(null);
    setTypeTicket(null);
    setTimeout(() => {
      setMyTicket(id);
    }, 10); // Un pequeño delay para garantizar remount
  };

  const fetchMyBets = async () => {
    try {
      setLoading(true);
      const apiUrl = `/roullete/my-bets?type=${type}`;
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
        const hasMultiple = Array.isArray(row.lottery) && row.lottery.length > 1;
        const label = hasMultiple ? t(row.lottery_name) : t(Array.isArray(row.lottery) && row.lottery.length ? `${ row.lottery_name } | ${row.lottery[0] }` : row.lottery_name);
        return (
          <span
            style={{
              display: 'block',
              minWidth: 100,
              maxWidth: 160,
              whiteSpace: 'normal',
              overflow: 'auto'
            }}
            onClick={() => showTicket(row.serial)}
          >
            <span
              className="inline-block bg-green-50 text-green-800 rounded-lg text-[11px] font-semibold px-2 py-2 mr-1 mb-1"
            >
              {label}
            </span>
          </span>
        );
      },
      width: '200px',
    },
    ...(type != 'bc' ? [{
      name: t('Draw'),
      selector: row => row.draw,
      sortable: true,
      cell: row => (
        <span style={{ display: 'block', minWidth: 150, maxWidth: 220, whiteSpace: 'normal', overflow: 'auto' }}>
          {row.draw.map((draw, idx) => (
            <span
              key={draw + idx}
              className="inline-block bg-blue-100 text-blue-800 text-xs font-semibold rounded-full px-2 mr-1 mb-1 pointer"
              onClick={() => showTicket(row.serial)}
            >
              {draw}
            </span>
          ))}
          {row.draw.length === 0 ? '-' : ''}
        </span>
      ),
      width: '160px',
    }] : []),
    { name: t('Amount'), selector: row => formatAmount(row.amount, language), sortable: true,  width: '100px' },
    { name: t('Serial'), selector: row => row.serial, sortable: true,  width: '140px', cell: row => <span className="text-blue-700 font-semibold hover:underline cursor-pointer" onClick={() => showTicket(row.serial)}><FontAwesomeIcon icon="ticket" /> {row.serial}</span> },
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
    {
      name: t('Winning Ticket'),
      selector: row => row.prize,
      sortable: true,
      sortFunction: (a, b) => (b.prize - a.prize),
      cell: row => statusTicket(row.prize)
    },
    { name: t('Award'), selector: row => formatAmount(row.award, language), sortable: true },
    {
      name: t('Paid'),
      selector: row => row.paid,
      sortable: true,
      sortFunction: (a, b) => (b.paid - a.paid),
      cell: row => ticketPaid(row.paid)
    },
  ];
  const statusTicket = (prize) => {
    return (
      <span className={prize === 1 ? "text-green-700 font-semibold" : "text-red-600 font-semibold"}>
        {prize === 1 ? t('Winning Ticket') : t('Not a winner')}
      </span>
    );
  };
  const ticketPaid = (paid) => {
    return (
      <span className={paid === 1 ? "text-green-700 font-semibold" : "text-red-600 font-semibold"}>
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

  // Agrega el control de filas por página aquí
  const [rowsPerPage, setRowsPerPage] = useState(nreg);

  return (


    <div className="py-4 bg-white">
        <ViewTicket ticket={myTicket} typePlay={typeTicket} />
        <div className="mx-auto max-w-full sm:px-0 lg:px-0 ">
          <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
            <div className="p-0 text-gray-900">
              <DataTable
                columns={columns}
                data={filteredItems}
                pagination
                paginationPerPage={rowsPerPage}
                paginationRowsPerPageOptions={[nreg, 10, 20, 50, 100]}
                onChangeRowsPerPage={setRowsPerPage}
                highlightOnHover
                customStyles={{
                  rows: {
                    highlightOnHoverStyle: {
                      backgroundColor: '#fbfbfb',
                      cursor: 'pointer',
                      transition: 'background-color 0.15s',
                    },
                    style: {
                      fontSize: '11px',
                    }
                  },
                }}
                pointerOnHover
                subHeader
                subHeaderComponent={subHeaderComponentMemo}
                noDataComponent={
                  <div className="py-12 text-gray-500">{t(message || t('No records'))}</div>
                }
                paginationComponentOptions={{
                  rowsPerPageText: <span style={{ fontSize: '12px' }}>{t('Records')}</span>,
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
    </div>
  );
}

HistoryBets.propTypes = {
  type: PropTypes.string,
  nreg: PropTypes.number,
};
