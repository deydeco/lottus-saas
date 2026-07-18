import React, { useState, useEffect, useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import axios from 'axios';
import { useTranslation } from '../../TranslationContext';
import Alert from "@/Components/Alert";
import { formatAmount } from "@/Utils/Formats";

const AddWithdrawal = () => {
  let logo;
  try {
    logo = new URL('../../../img/account/', import.meta.url).href;
  } catch (e) {
    logo = '/img/account/';
    console.error(e);
  }
  const { t, language } = useTranslation();
  const [accounts, setAccounts] = useState([]);
  const [loadAccount, setLoadAccount] = useState({});
  const [notify, setNotify] = useState({});
  const [formData, setFormData] = useState({
    amount: '',
    account_id: '',
    bank_name: '',
    info_account: '',
  });
  const [loading, setLoading] = useState(false);
  const amountInputRef = useRef(null);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const selectAccount = (value) => {
    setLoadAccount(value);

    if (amountInputRef && amountInputRef.current) {
      setTimeout(() => {
        amountInputRef.current.focus();
      }, 100);
    }
  };

  const fetchAccounts = async () => {
    try {
      const response = await axios.get('/Withdrawal/accounts');
      setAccounts(response.data.data);
    } catch (error) {
      console.error("Error cargando cuentas", error);
    }
  };

  const handleInputChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const addWithdrawalToAccount = async (e) => {
    e.preventDefault();
    setLoading(true);
    formData.account_id = loadAccount.id;
    formData.bank_name = loadAccount.bank_name;
    formData.info_account = loadAccount;
    try {
      const response = await axios.post('/Withdrawal/withdrawal-to-account', formData);
      if (response.data.success) {
        setFormData({ amount: '', account_id: '', bank_name: '', info_account: '' });
        setLoadAccount({});
        window.dispatchEvent(new Event('update-balance'));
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
              {t("Withdrawal request")}
            </h2>
            {/* Mostrar datos bancarios de loadAccount si existen */}
            {loadAccount.id && (
              <div className="mb-4 p-4 rounded-lg border border-blue-200 bg-blue-50 shadow-sm">
                <div className="flex justify-between items-center mb-2">
                  <p className="text-base font-semibold text-blue-800">{t("Selected account details")}</p>
                  <img
                    src={`${logo}/${(loadAccount.bank_name || 'default').split('-')[0].trim()}.webp`}
                    className='opacity-70 w-[38px] h-[38px] ml-2'
                    alt={loadAccount.bank_name}
                  />
                </div>
                <span className="text-xs font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded mb-1 inline-block uppercase">
                  {loadAccount.type === 'Wallet'
                    ? t(loadAccount.type)
                    : t(`${loadAccount.type === 'Savings' ? 'Savings account' : 'Checking account'}`)}
                </span>
                <p className="text-sm font-mono text-blue-600 mt-1">{loadAccount.third_party_account === "1" ? t('The account belongs to a third party') : t('The account is my own') }</p>
                <p className="font-bold text-gray-800 leading-tight">{loadAccount.bank_name}</p>
                <p className="text-sm font-mono text-gray-600 mt-1">{loadAccount.account_number}</p>
                {loadAccount.email && (
                  <p className="text-sm font-mono text-gray-600 mt-1">
                    <FontAwesomeIcon icon="envelope" className="mr-1" />
                    {loadAccount.email}
                  </p>
                )}
                {loadAccount.phone && (
                  <p className="text-sm font-mono text-gray-600 mt-1">
                    <FontAwesomeIcon icon="mobile" className="mr-1" />
                    {loadAccount.phone}
                    <span className='ms-4 text-blue-600'>
                      {loadAccount.mobile_payment === 1 ? t("This account has mobile payment") : ''}
                    </span>
                  </p>
                )}
                <p className="text-xs text-gray-400 mt-1 font-medium">
                  {loadAccount.titular} - {loadAccount.identification}
                </p>
              </div>
            )}

            <form onSubmit={addWithdrawalToAccount} className="space-y-4">

              <div className={`font-semibold`}>
                <div className="relative w-full my-4">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 font-bold text-lg select-none">{ formatAmount('', language) } </span>
                  <input
                    ref={amountInputRef}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    name="amount"
                    placeholder={t("Amount to withdraw")}
                    value={formData.amount}
                    type='number'
                    min="100"
                    max="250000"
                    step="0.10"
                    required
                    disabled={!loadAccount.id}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !loadAccount.id}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-all shadow-md active:scale-[0.98] disabled:bg-blue-300"
              >
                {loading ? t("Processing...") : t("Request withdrawal")}
              </button>

              <button
                type="reset"
                onClick={() => {
                  setLoadAccount({});
                  setFormData({
                    amount: '',
                    account_id: '',
                    bank_name: '',
                    info_account: '',
                  });
                }}
                disabled={loading || !loadAccount.id}
                className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-3 rounded-lg transition-all shadow-md active:scale-[0.98] disabled:bg-red-200"
              >
                {loading ? t("Processing...") : t("Cancel withdrawal")}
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
                {accounts.map((acc) => {
                  const isSelected = loadAccount && loadAccount.id === acc.id;
                  return (
                    <div
                      key={acc.id}
                      onClick={() => { selectAccount(acc) }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => { if (e.key === 'Enter') selectAccount(acc); }}
                      className={
                        `cursor-pointer bg-white p-2 rounded-lg border shadow-sm flex justify-between items-start transition-all group
                        ${isSelected ? 'border-blue-200 border-2  bg-sky-100' : 'border-gray-200 hover:border-blue-300'}`
                      }
                    >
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
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default AddWithdrawal;
