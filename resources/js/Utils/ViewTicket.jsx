import React, { useState, useRef } from "react";
import ModalCustom from '@/Components/ModalCustom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import PropTypes from 'prop-types';
import axios from "axios";

/**
 * ===================
 * Componente/modal genérico para visualizar valores de ticket u otros valores (ViewValueModal).
 * Puede recibir cualquier valor/string/objeto desde cualquier componente padre.
 *
 * USO BÁSICO:
 *   // En tu componente padre:
 *   const [modalOpen, setModalOpen] = useState(false);
 *   const [dataToShow, setDataToShow] = useState(""); // Puede ser string/objeto/lo que sea
 *
 *   // Para abrir:
 *   setDataToShow(cualquierValor);
 *   setModalOpen(true);
 *
 *   // En el JSX:
 *   <ViewValueModal
 *     open={modalOpen}
 *     onClose={() => setModalOpen(false)}
 *     value={dataToShow}
 *     title="Título Opcional"
 *     serial={valorSerialOpcional}
 *     highlightWinner={true} // si quieres usar selectWinner
 *   />
 * ===================
 */

/**
 * (OPCIONAL) Busca el ticket por serial y retorna los datos del ticket.
 * @param {string} serial - Serial del ticket a buscar.
 * @returns {Promise<object|null>} - Datos del ticket o null.
 */
export async function fetchTicketBySerial(serial) {
  try {
    const apiUrl = '/roullete/view-ticket';
    const response = await axios.get(apiUrl, { params: { serial } });
    const responseData = response?.data;
    if (responseData?.success === true) {
      return responseData.ticket;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Renderiza las partes ganadoras de una jugada marcadas con "[*...*]".
 * @param {string} valueRaw
 */
export function selectWinner(valueRaw) {
  if (typeof valueRaw !== "string" || valueRaw == null) {
    return valueRaw;
  }
  const parts = [];
  let lastIndex = 0;
  const regex = /\[\*([^\]]+)\*\]/g;
  let match;
  let key = 0;
  while ((match = regex.exec(valueRaw)) !== null) {
    if (match.index > lastIndex) {
      parts.push(valueRaw.slice(lastIndex, match.index));
    }
    parts.push(
      <span key={key++} className="text-green-900 font-bold bg-green-200">
        {match[1]}&nbsp;&nbsp;&nbsp;&nbsp;
      </span>
    );
    lastIndex = regex.lastIndex;
  }
  if (typeof valueRaw === "string" && lastIndex < valueRaw.length) {
    parts.push(valueRaw.slice(lastIndex));
  }
  return parts;
}

/**
 * Componente de modal genérico para visualizar un valor/campo (usado como modal de ticket pero genérico).
 * Recibe propiedades para personalizar contenido, título, string serial, y función opcional de "highlight".
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {function} props.onClose
 * @param {string|object} props.value - El contenido a mostrar.
 * @param {string} [props.title]
 * @param {string} [props.serial]
 * @param {function} [props.format] - Formateador del valor antes de mostrarlo.
 * @param {boolean} [props.highlightWinner] - Si true, usa selectWinner para resaltar jugadas premiadas.
 */
export function ViewValueModal({
  open,
  onClose,
  value,
  title = "Vista detallada",
  serial,
  format,
  highlightWinner = false
}) {
  const captureRef = useRef(null);

  const handleDownload = async () => {
    if (!window.html2canvas) return;
    const element = captureRef.current;
    if (!element) return;
    const canvas = await window.html2canvas(element, {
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
    link.download = `${serial || "detalle"}.png`;
    link.click();
  };

  let displayValue = value;

  // Si value es objeto con campos conocidos, intenta extraer jugada/jugadas/etc
  if (
    value &&
    typeof value === "object" &&
    (value.jugada || value.jugadas || value.ticket || value.detail)
  ) {
    displayValue =
      value.jugada ||
      value.jugadas ||
      value.ticket ||
      value.detail ||
      "";
  }

  // Permitir custom pre-formato
  if (typeof format === "function") {
    displayValue = format(displayValue);
  }

  // Permitir highlighting tipo ticket si el padre quiere
  let content = displayValue;
  if (highlightWinner) {
    content = selectWinner(displayValue);
  }

  // Si el valor es un objeto pero no es string ni null ni ya tratado con formato, lo serializa
  if (
    typeof content === "object" &&
    !React.isValidElement(content) &&
    content !== null
  ) {
    content = <pre className="text-black whitespace-pre p-2" style={{
      fontSize: "12px",
      fontFamily: "monospace",
      tabSize: 4,
      maxHeight: "500px",
      overflowY: "auto",
      minWidth: "320px",
      maxWidth: "400px",
    }}>{JSON.stringify(content, null, 2)}</pre>;
  }

  return (
    <ModalCustom
      open={open}
      titleModal={title}
      iconTitle="ticket"
      onClose={onClose}
      maxWidth="md"
      showBtnClose={true}
      dialogClassName="sm:!px-4 !px-0"
      titleClassName="!px-4"
      className="!p-2 !m-0"
    >
      <button
        className="float-end w-auto h-[20px] text-green-700"
        onClick={handleDownload}
        type="button"
      >
        <FontAwesomeIcon icon="download" className="me-2" />
        Descargar
      </button>
      <br />
      <div className="modal-overlay">
        <div className="modal-content" style={{ overflowY: "auto", maxHeight: "500px" }}>
          <div
            ref={captureRef}
            className="clase-de-tu-ticket"
            style={{ background: "white" }}
          >
            {
              typeof content === "string" || React.isValidElement(content)
                ? (
                  <pre
                    className="text-black whitespace-pre p-2"
                    style={{
                      fontSize: "12px",
                      fontFamily: "monospace",
                      tabSize: 4,
                      maxHeight: "500px",
                      overflowY: "auto",
                      minWidth: "320px",
                      maxWidth: "400px",
                    }}
                  >
                    {content}
                  </pre>
                )
                : content
            }
          </div>
        </div>
      </div>
    </ModalCustom>
  );
}

ViewValueModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  title: PropTypes.string,
  serial: PropTypes.string,
  format: PropTypes.func,
  highlightWinner: PropTypes.bool
};

// Alias: mantener compatibilidad con ViewTicketModal, pero recomendar usar ViewValueModal.
// ViewTicketModal: SOLO para jugadas de ticket (para legacy)
export const ViewTicketModal = (props) => (
  <ViewValueModal
    {...props}
    value={props.ticketData}
    serial={props.ticketSerial}
    title={props.title || "Ticket"}
    highlightWinner={true}
  />
);

ViewTicketModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticketData: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  title: PropTypes.string,
  ticketSerial: PropTypes.string,
};

// Hook genérico para manejar la lógica modal para cualquier valor (no solo ticket).
export function useValueModal() {
  const [modalOpen, setModalOpen] = useState(false);
  const [value, setValue] = useState(null);
  const [serial, setSerial] = useState(null);

  const showModal = (data, serialValue = null) => {
    setValue(data);
    setSerial(serialValue);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setValue(null);
    setSerial(null);
  };

  return {
    modalOpen,
    value,
    serial,
    showModal,
    closeModal
  };
}

// Para retrocompatibilidad con tickets (reemplazable como useValueModal):
export function ViewTicketModal() {
  const { modalOpen, value, serial, showModal, closeModal } = useValueModal();

  return {
    modalOpen,
    ticketData: value,
    ticketSerial: serial,
    showTicket: showModal,
    closeTicket: closeModal
  };
}
