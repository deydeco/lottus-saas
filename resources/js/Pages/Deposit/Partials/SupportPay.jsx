import React from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from '../../../TranslationContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

const SupportPay = ({
  data,
  defColorStatus,
}) => {
  const { t, language } = useTranslation();

  let logo;
  try {
    logo = new URL('../../../../img/account/', import.meta.url).href;
  } catch (e) {
    logo = '/img/account/';
    console.error(e);
  }

  // Helper to determine full image path
  const getImagePath = (img) => {
    if (!img) {
      try {
        return `${logo}/default.webp`;
      } catch {
        return '/img/account/default.webp';
      }
    }
    return img.startsWith('img/paymentSupport/')
      ? ''
      : '/img/paymentSupport/' + img;
  };

  //separate note
  let note = [];
  if (data.note && typeof data.note === 'string') {
    note = data.note.split(':');
  } else {
    note = ['', ''];
  }

  // Date formatting
  let formattedDate = '';
  if (data.date_deposit) {
    const d = new Date(data.date_deposit);
    const pad = n => n.toString().padStart(2, '0');
    const formattedEN = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const formattedES = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    formattedDate = language === "es" ? formattedES : formattedEN;
  }

  // Ensure data.status is always a string before passing to defColorStatus
  const normalizedStatus = data.status != null ? String(data.status) : '';

  return (
    <div className="justify-center bg-white text-sm">
      <div className="grid grid-cols-2 sm:grid-cols-4 mb-6 rounded-lg border-[1px] border-gray-200">
        <div className="font-semibold ps-2 bg-gray-100 rounded-tl-lg">{t("Send")} </div>
        <div className="col-span-2 sm:col-span-1 border-[0.5px] ps-2 italic border-gray-100  rounded-tr-lg">
          {t(data.entity_sender)}
        </div>
        <div className="font-semibold ps-2 bg-gray-100">{t("Receive")} </div>
        <div className="col-span-2 sm:col-span-1 border-[0.5px] ps-2 italic border-gray-100">
          {data.entity_receiver}
        </div>
        <div className="font-semibold ps-2 bg-gray-100">{t("Amount")} </div>
        <div className="col-span-2 sm:col-span-1 border-[0.5px] ps-2 italic border-gray-100">
          {data.amount}
        </div>
        <div className="font-semibold ps-2 bg-gray-100">{t("Coin")} </div>
        <div className="col-span-2 sm:col-span-1 border-[0.5px] ps-2 italic border-gray-100">
          {data.coin}
        </div>
        <div className="font-semibold ps-2 bg-gray-100">{t("Note")} </div>
        <div className="col-span-2 sm:col-span-3 border-[0.5px] ps-2 italic border-gray-100 text-blue-800">
          {t(note[0]) || ''} { note[1] || ''}
        </div>
        <div className="font-semibold ps-2 bg-gray-100">{t("Reference")} </div>
        <div className="col-span-2 sm:col-span-1 border-[0.5px] ps-2 italic border-gray-100">
          {t(data.reference)}
        </div>
        <div className="font-semibold ps-2 bg-gray-100">{t("Date of deposit")} </div>
        <div className="col-span-2 sm:col-span-1 border-[0.5px] ps-2 italic border-gray-100">
          {formattedDate}
        </div>
        <div className="font-semibold ps-2 bg-gray-100">{t("Description")} </div>
        <div className="col-span-3 border-[0.5px] ps-2 italic border-gray-100">
          <span dangerouslySetInnerHTML={{ __html: t(data.description) || '' }} />
        </div>
        <div className="font-semibold ps-2 bg-gray-100 rounded-bl-lg">{t("Type")} </div>
        <div className="col-span-2 sm:col-span-3 border-[0.5px] ps-2 italic border-gray-100 rounded-br-lg">
          {t(data.type_operation)}
        </div>
        <div className="font-semibold ps-2 bg-gray-100 rounded-bl-lg">{t("Status")} </div>
        <div className="col-span-2 sm:col-span-3 border-[0.5px] ps-2 italic border-gray-100 rounded-br-lg">
          {defColorStatus(normalizedStatus)}
        </div>
      </div>
      <div className="w-full py-8 bg-gray-100 rounded-lg border-gray-100">
        <a
          href={getImagePath(data.image)}
          className="relative"
          target="_blank"
          rel="noreferrer"
        >
          <FontAwesomeIcon icon="eye" className="float-end -mt-6 me-2 text-[22px] hover:opacity-65" />
        </a>
        <img
          src={getImagePath(data.image)}
          alt={data.reference || 'Soporte de pago'}
          className="mx-auto max-h-[400px] object-contain"
        />
      </div>
    </div>
  );
};

SupportPay.propTypes = {
  data: PropTypes.shape({
    entity_sender: PropTypes.string,
    entity_receiver: PropTypes.string,
    amount: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    coin: PropTypes.string,
    reference: PropTypes.string,
    date_deposit: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    description: PropTypes.string,
    status: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    image: PropTypes.string,
    note: PropTypes.string,
    type_operation: PropTypes.string,
  }).isRequired,
  defColorStatus: PropTypes.func.isRequired,
};

export default SupportPay;
