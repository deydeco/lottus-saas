import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import axios from 'axios';
import { useTranslation } from '../../TranslationContext';
import Alert from "@/Components/Alert";
import BankSelect  from "@/Utils/BankSelect";

const Accounts = () => {
  let logo;
  try {
    logo = new URL('../../../img/account/', import.meta.url).href;
  } catch (e) {
    logo = '/img/account/';
    console.error(e);
  }
  const { t } = useTranslation();
  const [accounts, setAccounts] = useState([]);
  const [notify, setNotify] = useState({});
  const [formData, setFormData] = useState({
    titular: '',
    identification: '',
    bankName: '',
    bankNameText: '',
    accountNumber: '',
    type: '',
    email: '',
    phone: '',
    mobilePayment: '',
    thirdPartyAccount: ''
  });
  const [loading, setLoading] = useState(false);

  const fetchAccounts = async () => {
    try {
      const response = await axios.get('/Withdrawal/accounts');
      setAccounts(response.data.data);
    } catch (error) {
      console.error("Error cargando cuentas", error);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleInputChange = (e) => {
    if (e.target.name === 'bankName') {
      const selectedOption = e.target.options[e.target.selectedIndex];
      setFormData(prev => ({
        ...prev,
        [e.target.name]: e.target.value,
        bankNameText: selectedOption.text
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [e.target.name]: e.target.value
      }));
    }

  };

  const addAccount = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post('/Withdrawal/accounts', formData);
      if (response.data.success) {
        setAccounts(response.data.data);
        setFormData({ titular: '', identification: '', email: '', bankName: '', bankNameText: '', accountNumber: '', type: '', phone: '', mobilePayment: false, thirdPartyAccount: false });
        setNotify({
          status: true,
          type: 'success',
          title: t('Successful registration'),
          message: t(response.data.message),
        });
      } else {
        setNotify({
          status: true,
          type: 'error',
          title: t('Registration failed'),
          message: t(response.data.message),
        });
      }
      setTimeout(() => setNotify({ status: false }), 8000);
    } catch (error) {
      setNotify({
        status: true,
        type: 'error',
        title: t('Registration failed'),
        message: t('Registration failed, error in communication with the database.'),
      });
      console.error("Error:", error);
      setTimeout(() => setNotify({ status: false }), 8000);
    } finally {
      setLoading(false);
    }
  };

  const deleteAccount = async (id) => {
    if (!window.confirm(t("¿Eliminar esta cuenta?"))) return;
    try {
      const response = await axios.delete(`/Withdrawal/accounts/${id}`);
      setAccounts(response.data.data);
    } catch (error) {
      console.error("Error al eliminar", error);
    }
  };

  return (
    <div className="max-w-full mx-auto  sm:p-8">
      {notify.status && (
        <Alert
          className="mb-4 fixed z-50 top-[8px] right-[8px] shadow-lg shadow-gray-500"
          typeTitle={notify.type}
          title={notify.title}
        >
          {notify.message}
        </Alert>
      )}
      {/* Contenedor Grid: 1 columna en móvil, 2 columnas en desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

        {/* LADO IZQUIERDO: Formulario (Ocupa 5 de 12 columnas) */}
        <div className="lg:col-span-4">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 sticky top-8">
            <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <span className="w-2 h-6 bg-blue-600 rounded-full"></span>
              {t("Bank Account Management")}
            </h2>

            <form onSubmit={addAccount} className="space-y-4">
              <BankSelect
                name="bankName"
                value={formData.bankName}
                onChange={handleInputChange}
              />

              <input
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                name="titular"
                placeholder={t("Account holder")}
                value={formData.titular}
                onChange={handleInputChange}
                required
              />

              <input
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                name="identification"
                placeholder={t("Identity document")}
                value={formData.identification}
                onChange={handleInputChange}
                required
              />

              <input
                className={`${!['Paypal', 'Binance'].includes(formData.bankName) ? 'hidden' : ''} w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all`}
                name="email"
                type="email"
                maxLength="128"
                placeholder={t("Email or user id")}
                value={formData.email}
                onChange={handleInputChange}
                required={['Paypal', 'Binance'].includes(formData.bankName)}
              />

              <div className={`font-semibold`}>
                { t("The account belongs to a third party")}
                <input
                  className="border border-gray-300 focus:ring-blue-500 outline-none transition-all ms-4"
                  name="thirdPartyAccount"
                  type="checkbox"
                  checked={!!formData.thirdPartyAccount}
                  onChange={e =>
                    handleInputChange({
                      target: {
                        name: "thirdPartyAccount",
                        value: e.target.checked ? 1 : 0,
                        type: "checkbox",
                        checked: e.target.checked,
                      }
                    })
                  }
                />
              </div>
              <div className={`font-semibold ${['Paypal','Binance'].includes(formData.bankName ) ? 'hidden' : ''}`}>
                { t("It has mobile payment")}
                <input
                  className="border border-gray-300 focus:ring-blue-500 outline-none transition-all ms-4"
                  name="mobilePayment"
                  type="checkbox"
                  checked={!!formData.mobilePayment}
                  onChange={e =>
                    handleInputChange({
                      target: {
                        name: "mobilePayment",
                        value: e.target.checked ? 1 : 0,
                        type: "checkbox",
                        checked: e.target.checked,
                      }
                    })
                  }
                />

                <input
                  className="w-full px-4 py-2.5 my-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  name="phone"
                  placeholder={t("Phone number")}
                  value={formData.phone}
                  onChange={handleInputChange}
                  required={
                    (
                      (formData.mobilePayment === 1 && formData.phone.length < 11)
                    )
                  }
                />
              </div>

              <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${['Paypal','Binance'].includes(formData.bankName ) ? 'hidden' : ''}`}>
                <input
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  name="accountNumber"
                  placeholder={t("Account number")}
                  maxLength="20"
                  minLength="10"
                  value={formData.accountNumber}
                  onChange={handleInputChange}
                  required={!['Paypal', 'Binance'].includes(formData.bankName)}
                />
                <select
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all"
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  required={!['Paypal', 'Binance'].includes(formData.bankName)}
                >
                  <option value=""></option>
                  <option value="Savings">{t("Savings")}</option>
                  <option value="Checking">{t("Checking")}</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-all shadow-md active:scale-[0.98] disabled:bg-blue-300"
              >
                {loading ? t("Processing...") : t("Add account")}
              </button>
            </form>
          </div>
        </div>

        {/* LADO DERECHO: Listado (Ocupa 7 de 12 columnas) */}
        <div className="lg:col-span-8">
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 min-h-[440px]">
            <h3 className="text-lg font-bold text-gray-700 mb-4 border-b pb-2 italic">
              {t("Registered Accounts")}
              <span className='ms-4 badge badge-success'>{accounts.length}</span>
            </h3>

            {accounts.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                <svg className="w-12 h-12 mb-2 opacity-20" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                  <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                </svg>
                <p>{t("There are no added accounts.")}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-4 overflow-x-auto max-h-[480px]">
                {accounts.map((acc) => (
                  <div key={acc.id} className="bg-white p-2 rounded-lg border border-gray-200 shadow-sm flex justify-between items-start hover:border-blue-300 transition-all group">

                    <div className="bg-cover bg-center rounded-lg p-1 flex-1">
                      <img src={`${logo}/${acc.bank_name.split('-')[0].trim()}.webp`}
                        className='opacity-70 w-[48px] float-end mt-4'
                        alt=""
                      />
                      <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded mb-1 inline-block uppercase">
                        {acc.type === 'Wallet' ? t(acc.type) : t(`${acc.type === 'Savings' ? 'Savings account' : 'Checking account'}`)}
                      </span>
                      <p className="font-bold text-gray-900 leading-tight">{acc.bank_name}</p>
                      <p className="text-sm font-mono text-gray-600 mt-1">{acc.account_number}</p>
                      <p className="text-sm font-mono text-blue-600 mt-1">{acc.third_party_account === "1" ? t('The account belongs to a third party') : t('The account is my own') }</p>
                      <p className="text-sm font-mono text-gray-600 mt-1"><FontAwesomeIcon icon="envelope" className={acc.email ? '' : 'hidden'} />{acc.email}</p>
                      <p className="text-sm font-mono text-gray-600 mt-1"><FontAwesomeIcon icon="mobile" className={acc.phone ? '' : 'hidden'}  />
                        {acc.phone}
                        <span className='ms-4 text-blue-600'>{acc.mobile_payment === 1 ? t("This account has mobile payment") : ''}</span>
                      </p>
                      <p className="text-xs text-gray-400 mt-1 font-medium">{acc.titular} - {acc.identification}</p>
                    </div>
                    <button
                      onClick={() => deleteAccount(acc.id)}
                      className="text-gray-300 hover:text-red-500 transition-colors p-1"
                    >
                      <FontAwesomeIcon icon="trash" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Accounts;
