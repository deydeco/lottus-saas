import React, { useEffect, useMemo, useState, useRef } from 'react';
import axios from 'axios';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../TranslationContext';
import DataTable from 'react-data-table-component';
import ModalCustom from '@/Components/ModalCustom';
import html2canvas from 'html2canvas';
import { formatAmount } from "@/Utils/Formats";

export default function HistoryBets({ type = '', nreg = 7}) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [filterText, setFilterText] = useState('');
  const [modalTicketData, setModalTicketData] = useState(null);
  const [ticketCurrent, setTicketCurrent] = useState(null);
  const [isModalTicketOpen, setIsModalTicketOpen] = useState(false);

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
            onClick={() => viewTicket(row.serial)}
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
              onClick={() => viewTicket(row.serial)}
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
    { name: t('Serial'), selector: row => row.serial, sortable: true,  width: '140px', cell: row => <span className="text-blue-700 font-semibold hover:underline cursor-pointer" onClick={() => viewTicket(row.serial)}><FontAwesomeIcon icon="ticket" /> {row.serial}</span> },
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
    <div>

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

      <div className="py-4 bg-white">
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
