import React, { useState, useRef, useEffect } from 'react';
import PropTypes from 'prop-types';
import Alert from '@/Components/Alert';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Tooltip from '@/Components/Tooltip/Tooltip';
import { useTranslation } from '../../../TranslationContext';
import BankSelect  from "@/Utils/BankSelect";
import axios from 'axios';
import { formatAmount } from "@/Utils/Formats";

// Accepts: boolean or array (rate), fixes PropTypes warning
const AddPay = ({ onClose, refreshDeposit, rate = [] }) => {
  // Defensive: Accepts array or single object (legacy: object or bool), but expects array
  let rateUSD, rateEUR;
  if (Array.isArray(rate) && rate.length > 0) {
    rateUSD = rate[0]?.tableChange?.bcv?.usd;
    rateEUR = rate[0]?.tableChange?.bcv?.eur;
  } else if (typeof rate === 'object' && rate !== null && 'tableChange' in rate) {
    rateUSD = rate?.tableChange?.bcv?.usd;
    rateEUR = rate?.tableChange?.bcv?.eur;
  } else {
    rateUSD = undefined;
    rateEUR = undefined;
  }

  const { t, language } = useTranslation();
  const [notify, setNotify] = useState({});
  const [accounts, setAccounts] = useState([]);
  const [formData, setFormData] = useState({
    section: 'Deposit',
    concept: 'Deposit',
    note: 'Deposit',
    module: 'Deposit',
    send: '',
    receive: '',
    reference: '',
    operation: '',
    dateDeposit: '',
    amount: '',
    coin: '',
    description: '',
  });

  // Refs for focusing fields
  const fieldRefs = {
    send: useRef(),
    receive: useRef(),
    reference: useRef(),
    operation: useRef(),
    dateDeposit: useRef(),
    amount: useRef(),
    coin: useRef(),
    supportImage: useRef(),
  };

  const handleChange = (e) => {
    const { name, value, files, reset } = e.target;
    if (name === 'supportImage') {
      if (reset) {
        setFormData((prev) => ({
          ...prev,
          supportImage: undefined,
          supportImagePreview: undefined,
          supportImageFileName: '',
        }));
      } else if (files && files[0]) {
        const file = files[0];
        const reader = new FileReader();
        reader.onloadend = () => {
          setFormData((prev) => ({
            ...prev,
            supportImage: files,
            supportImagePreview: reader.result,
            supportImageFileName: file.name,
          }));
        };
        reader.readAsDataURL(file);
      }
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  // Edited: returns the missing field key, label and ref instead of just message
  const validateFields = () => {
    // campos requeridos: send, receive, reference, operation, dateDeposit, amount, coin, supportImage
    const requiredFields = [
      { key: 'send', label: t('Sending Entity'), ref: fieldRefs.send },
      { key: 'receive', label: t('Receiving Entity'), ref: fieldRefs.receive },
      { key: 'reference', label: t('Reference'), ref: fieldRefs.reference },
      { key: 'operation', label: t('Operation'), ref: fieldRefs.operation },
      { key: 'amount', label: t('Amount'), ref: fieldRefs.amount },
      { key: 'coin', label: t('Coin'), ref: fieldRefs.coin },
      { key: 'dateDeposit', label: t('Date of deposit'), ref: fieldRefs.dateDeposit },
    ];
    for (let field of requiredFields) {
      if (!formData[field.key] || formData[field.key].toString().trim() === '') {
        return {
          key: field.key,
          label: field.label,
          ref: field.ref,
          message: `${t('The field')} ${field.label} ${t('is required.')}`,
        };
      }
    }
    // validación imagen soporte
    if (
      !formData.supportImage ||
      !(formData.supportImage instanceof FileList ? formData.supportImage.length > 0 : true)
    ) {
      let fieldSupport = t('Payment support image');
      return {
        key: 'supportImage',
        label: t('Payment support image'),
        ref: fieldRefs.supportImage,
        message: `${t('The field')} ${fieldSupport} ${t('is required.')}`,
      };
    }
    return null;
  };

  let ClearNotify;
  const handleSubmit = async (e) => {
    e.preventDefault();
    const apiUrl = `/deposit/add`;
    clearTimeout(ClearNotify);
    // Validation before sending
    const validation = validateFields();
    if (validation) {
      setNotify({
        status: true,
        type: 'error',
        title: t('Validation error'),
        message: validation.message,
      });
      // Focus the missing field
      setTimeout(() => {
        if (validation.ref && validation.ref.current) {
          // For the input/select/textarea
          validation.ref.current.focus();
        } else if (validation.key === 'supportImage') {
          // For the file input, trigger click for accessibility
          if (fieldRefs.supportImage.current) {
            fieldRefs.supportImage.current.focus();
            fieldRefs.supportImage.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      }, 300);
      ClearNotify = setTimeout(() => setNotify({ status: false }), 8000);
      return false;
    }

    const form = e.target;
    const data = new FormData(form);

    // Clear all keys from original form data (remove browser-injected fields)
    for (let key of Array.from(data.keys())) {
      data.delete(key);
    }
    // Add only primitive fields from formData (skip supportImage, supportImagePreview, supportImageFileName)
    for (const [key, value] of Object.entries(formData)) {
      if (
        key !== 'supportImage' &&
        key !== 'supportImagePreview' &&
        key !== 'supportImageFileName'
      ) {
        data.append(key, value == null ? '' : value);
      }
    }
    // (This is the block requested to REWRITE by the instruction)
    // Add file input field if it isn't already (special handling for File/FileList)
    if (formData.supportImage && !data.has('supportImage')) {
      let file = null;
      if (formData.supportImage instanceof FileList && formData.supportImage.length > 0) {
        file = formData.supportImage[0];
      } else if (formData.supportImage instanceof File) {
        file = formData.supportImage;
      }
      if (file) {
        data.append('supportImage', file, file.name);
      }
    }
    // ---- END REWRITE ----

    setNotify({
      status: true,
      type: 'info',
      title: t('Uploading'),
      message: t('Uploading file, please wait...'),
    });

    try {
      const response = await axios.post(apiUrl, data);
      const resData = response.data || response;

      if (resData.success) {
        setNotify({
          status: true,
          type: 'success',
          title: t('Successful deposit'),
          message: resData.message || t('Your deposit was processed successfully.'),
        });
        refreshDeposit();
        onClose(false);
      } else {
        setNotify({
          status: true,
          type: 'error',
          title: t('Failed deposit'),
          message: resData.message || t('Your deposit could not be processed.'),
        });
      }
    } catch (e) {
      let backendMsg = '';
      if (e.response && e.response.data && typeof e.response.data.message === 'string') {
        backendMsg = e.response.data.message;
      }

      setNotify({
        status: true,
        type: 'error',
        title: t('Upload failed'),
        message:
          backendMsg ||
          (e.response
            ? t('Server error: ') + e.response.status
            : t('Network/request error: ') + e.message),
      });
    }

    setTimeout(() => setNotify({ status: false }), 8000);

    return false;
  };

  const fetchAccountsBanck = async () => {
    try {
      const response = await axios.get('/Bank/accounts');
      setAccounts(response.data.data);
    } catch (error) {
      console.error("Error cargando cuentas", error);
    }
  };

  useEffect(() => {
    fetchAccountsBanck();
  }, []);
  return (
    <div className="flex justify-center items-center  bg-gray-50">
      {notify.status && (
        <Alert
          className="mb-4 fixed z-50 top-[2px] right-[4px] shadow-lg shadow-gray-400"
          typeTitle={notify.type}
          title={notify.title}
        >
          {notify.message}
        </Alert>
      )}
      <div className="w-full max-w-2xl bg-gray-50 rounded-xl p-4">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Send & Receive Group */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                {t('Sending Entity')}
              </label>
              <BankSelect
                name="send"
                value={formData.send}
                onChange={handleChange}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                {t('Receiving Entity')}
              </label>
              <select
                name="receive"
                value={formData.receive}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                ref={fieldRefs.receive}
              >
                <option value="">{t('Select account')}</option>
                {Array.from(new Set(accounts.map(acc => acc.bank_name))).map((bankName) => {
                  const account = accounts.find(acc => acc.bank_name === bankName);
                  return (
                    <option key={account.id} value={bankName}>
                      {bankName}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Reference & Operation Group */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                {t('Reference')}
              </label>
              <input
                type="text"
                name="reference"
                value={formData.reference}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                ref={fieldRefs.reference}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                {t('Operation')}
              </label>
              <select
                name="operation"
                value={formData.operation}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                ref={fieldRefs.operation}
              >
                <option value="">--</option>
                <option value={'Deposit'}>{t('Deposit')}</option>
                <option value={'Transfer'}>{t('Transfer')}</option>
                <option value={'Mobile Payment'}>{t('Mobile Payment')}</option>
                <option value={'Other'}>{t('Other')}</option>
              </select>
            </div>
          </div>

          {/* Amount & Coin Group */}
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1">{t('Amount')}</label>
              <input
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="0.00"
                ref={fieldRefs.amount}
              />
            </div>
            <div className="col-span-1">
              <label className="block text-sm font-semibold text-gray-700 mb-1">{t("Coin")}</label>
              <select
                name="coin"
                value={formData.coin}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                ref={fieldRefs.coin}
              >
                <option value="" className='hidden'>--</option>
                <option value="USD" className='hidden'>USD</option>
                <option value="EUR" className='hidden'>EUR</option>
                <option value="VES">VES</option>
              </select>
            </div>
          </div>
          <div className="border-gray-200 border-2 font-bold bg-gray-100 px-2 text-md text-gray-800 italic rounded-md">
            {t("You will recharge")} <span className="text-blue-600">{(formatAmount(formData.amount || 0, language))} {formData.coin}</span> {t("equivalent to")} <span className="text-green-900">{
              formData.amount && formData.coin === "USD"
                ? (+formatAmount(formData.amount || 0, language)).toFixed(2) + ' USD'
                : formData.amount && formData.coin === "EUR"
                ? ((+formData.amount * (+rateEUR / +rateUSD)).toFixed(2)) + ' USD'
                : formData.amount && formData.coin === "VES"
                ? ((+formData.amount / +rateUSD).toFixed(2)) + ' USD'
                : "0.00 USD"
            }</span>

              <Tooltip
                content={t("Once the deposit is approved, the equivalent amount in USD will be reflected in your digital wallet.")}
                classSize="!w-[170px] ms-2"
                className="place-top xl:place-top">
                <FontAwesomeIcon icon="circle-info" className="ms-4 mt-1 text-yellow-500 hidden" />
              </Tooltip>

          </div>

          {/* date deposit */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">{t("Date of deposit")}</label>
            <input
              type="date"
              name="dateDeposit"
              value={formData.dateDeposit}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              ref={fieldRefs.dateDeposit}
              max={new Date().toISOString().split('T')[0]}
            />
          </div>

          {/* upload image */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              {t("Payment support image")}
            </label>
            <div
              className={`w-full flex flex-col items-center justify-center px-4 py-8 border-2 border-dashed rounded-lg cursor-pointer transition-all duration-150
                ${formData.supportImagePreview ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white hover:border-blue-400 hover:bg-blue-50'}`}
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleChange({
                    target: {
                      name: 'supportImage',
                      files: e.dataTransfer.files
                    }
                  });
                }
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') { const el = document.getElementById('supportImageInput'); if (el) el.click(); } }}
              onClick={() => {
                const el = document.getElementById('supportImageInput');
                if (el) el.click();
              }}
            >
              {formData.supportImagePreview ? (
                <>
                  <img
                    src={formData.supportImagePreview}
                    alt="Preview"
                    className="h-32 object-contain mb-2 rounded"
                  />
                  {/* Show file name if available */}
                  {formData.supportImageFileName && (
                    <div className="text-xs text-gray-700 font-medium mb-1">{formData.supportImageFileName}</div>
                  )}
                  <button
                    type="button"
                    className="text-xs text-red-600 mt-1 underline"
                    onClick={e => {
                      e.stopPropagation();
                      handleChange({
                        target: {
                          name: 'supportImage',
                          files: undefined,
                          value: '',
                          reset: true
                        }
                      });
                    }}
                  >
                    {t("Remove image")}
                  </button>
                </>
              ) : (
                <div className="flex flex-col items-center pointer-events-none">
                  <svg
                    className="w-10 h-10 text-blue-400 mb-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 48 48"
                  >
                    <path
                      d="M20 37c.7.7 1.8.7 2.5 0l7.1-7.1c.5-.5.7-1.3.4-2-.3-.5-.9-.9-1.6-.9h-3v-9c0-.8-.7-1.5-1.5-1.5s-1.5.7-1.5 1.5v9h-3c-.7 0-1.3.4-1.6.9-.3.7-.1 1.5.4 2l7.1 7.1z"
                      fill="currentColor"
                    />
                  </svg>
                  <span className="text-sm text-gray-500 text-center">
                    {t("Drag & drop image here, or click to select")}
                  </span>
                  <span className="text-xs text-gray-400 mt-1">
                    {t("Only images are allowed")}
                  </span>
                  {/* Show selected file name if file was chosen, even if not previewable */}
                  {formData.supportImageFileName && (
                    <div className="text-xs text-gray-700 font-medium mt-2">{formData.supportImageFileName}</div>
                  )}
                </div>
              )}

              <input
                id="supportImageInput"
                type="file"
                name="supportImage"
                accept="image/*"
                onChange={e => {
                  handleChange(e);
                  // Ensure you update formData.supportImageFileName with the file name
                  if (e.target.files && e.target.files[0]) {
                    if (typeof setFormData === "function") {
                      setFormData(prev => ({
                        ...prev,
                        supportImageFileName: e.target.files[0].name
                      }));
                    }
                  } else {
                    if (typeof setFormData === "function") {
                      setFormData(prev => ({
                        ...prev,
                        supportImageFileName: ""
                      }));
                    }
                  }
                }}
                className="hidden"
                ref={fieldRefs.supportImage}
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">{t("Description")}</label>
            <textarea
              name="description"
              rows="3"
              value={formData.description}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
              placeholder={t("Additional details...")}
            ></textarea>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 mt-4"
          >
            {t("Process deposit")}
          </button>
        </form>
      </div>
    </div>
  );
};

AddPay.propTypes = {
  onClose: PropTypes.func.isRequired,
  refreshDeposit: PropTypes.func.isRequired,
  // Accepts array, object, or boolean without error
  rate: PropTypes.oneOfType([
    PropTypes.bool,
    PropTypes.object,
    PropTypes.array,
  ]).isRequired,
};
export default AddPay;
