import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '@/TranslationContext';
import ModalCustom from '@/Components/ModalCustom';
import html2canvas from 'html2canvas';
import { handlePrintDirectSimple } from '@/Utils/PrintTicket';
import { usePage } from '@inertiajs/react';

export default function ViewTicket({ ticket, typePlay = 'simple', saveBets }) {
  const user = usePage().props.auth.user;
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

  const { t, language } = useTranslation();

  const viewTicketPrinter = async (serial) => {
    if (serial === null) return;

    let apiUrl = '';
    if (typePlay === 'bets' || typePlay === 'betsCombination') {
      apiUrl = '/roullete/view-ticket-temp';
    } else {
      apiUrl = typePlay === 'triple' ? '/triple-lotteries/preview-ticket' : '/roullete/view-ticket';
    }

    try {
      const response = await axios.get(apiUrl, { params: { serial, typePlay } });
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

  useEffect(() => {
    viewTicketPrinter(ticket);
  }, [ticket]);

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

  const closeModalViewTicket = () => {
    setModalTicketData('');
    setTicketCurrent('');
    setIsModalTicketOpen(false);
  };

  return (
    <div>
      <ModalCustom
        open={isModalTicketOpen}
        titleModal={(typePlay === 'bets' || typePlay === 'betsCombination') ? t('Ticket preview') : t('Ticket')}
        iconTitle="ticket"
        onClose={() => closeModalViewTicket()}
        maxWidth="md"
        showBtnClose={true}
        dialogClassName="sm:!px-4 !px-0"
        titleClassName="!px-4"
        className="!p-2 !m-0"
      >

        {(typePlay === 'bets' || typePlay === 'betsCombination') ? (
          <button
            className={`right flex items-center justify-between bg-green-800  text-green-100 rounded-md px-2 py-0.5 w-[auto] hover:opacity-80`}
            accessKey='+'
            title={t('Press Alt and the plus (+) key to activate (Alt + +)')}
            onClick={() => {
              if (typeof saveBets === 'function') {
                saveBets();
                // handlePrintDirect(modalTicketData);
                closeModalViewTicket();
              }
            }}>
            <FontAwesomeIcon icon="plus-circle" className='me-2' />
            {t('Bet')}
          </button>
        ) : (
          <div>
            <button className='float-end w-auto h-[20px] text-blue-700 ms-4' onClick={() => {handlePrintDirectSimple(modalTicketData, ticketCurrent, user.id)}}>
              <FontAwesomeIcon icon="print" className='me-2' />
              {t('Print')}
            </button>
            <button className='float-end w-auto h-[20px] text-green-700' onClick={() => capture()}>
              <FontAwesomeIcon icon="download" className='me-2' />
              {t('Download')}
            </button>
          </div>
        )}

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
    </div>
  );
}

ViewTicket.propTypes = {
  type: PropTypes.string,
  ticket: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.number
  ]),
  saveBets: PropTypes.func,
};
