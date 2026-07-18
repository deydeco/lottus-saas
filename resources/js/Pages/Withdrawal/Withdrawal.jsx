import React, { useReducer, useEffect, useMemo } from "react";
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import SecondaryButton from '@/Components/SecondaryButton';
import ModalCustom from '@/Components/ModalCustom';
import SupportPay from '@/Pages/Deposit/Partials/SupportPay';
import AddWithdrawal from './AddWithdrawal';
import Accounts from './Accounts';
import { Head } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../TranslationContext';
import { defColorStatus } from '../../Utils/Definitions';
import { formatAmount } from "@/Utils/Formats";
import DataTable from 'react-data-table-component';
import * as XLSX from 'xlsx';
import axios from "axios";

const initialState = {
  historyList: [],
  loadingHistory: true,
  message: '',
  filterText: '',
  sectionInfo: 'history',
  isModalOpen: false,
  iconTitleModal: '',
  titleModalCustom: '',
  isModalSupportData: null,
};

function withdrawalReducer(state, action) {
  switch (action.type) {
    case 'FETCH_START':
      return { ...state, loadingHistory: true };
    case 'FETCH_SUCCESS':
      return { ...state, loadingHistory: false, historyList: action.payload };
    case 'FETCH_ERROR':
      return { ...state, loadingHistory: false, message: action.payload };
    case 'SET_FILTER':
      return { ...state, filterText: action.payload };
    case 'SET_SECTION':
      return { ...state, sectionInfo: action.payload };
    case 'OPEN_MODAL':
      return { ...state, isModalOpen: true, iconTitleModal: action.icon, titleModalCustom: action.title, isModalSupportData: action.data };
    case 'CLOSE_MODAL':
      return { ...state, isModalOpen: false, isModalSupportData: null };
    default:
      return state;
  }
}

export default function Withdrawal() {
  const { t, language } = useTranslation();
  const [state, dispatch] = useReducer(withdrawalReducer, initialState);
  const { historyList, loadingHistory, message, filterText, sectionInfo, isModalOpen, iconTitleModal, titleModalCustom, isModalSupportData } = state;

  const fetchWithdrawal = async () => {
    try {
      dispatch({ type: 'FETCH_START' });
      const apiUrl = '/Withdrawal/history';
      const response = await axios.get(apiUrl);
      const data = response.data;
      if (data.success) {
        dispatch({ type: 'FETCH_SUCCESS', payload: data.data });
      } else {
        dispatch({ type: 'FETCH_ERROR', payload: data.message });
      }
    } catch (e) {
      console.error("Fallo al cargar los datos:", e);
    }
  };

  useEffect(() => {
    dispatch({ type: 'SET_SECTION', payload: 'history' });
    fetchWithdrawal();
  }, []);

  const closeModalDeposit = () => {
    dispatch({ type: 'CLOSE_MODAL' });
  };

  const showSupport = (data) => {
    dispatch({ type: 'OPEN_MODAL', icon: 'list', title: t(`Withdrawal details`), data });
  };

  const changeOption = (option) => {
    dispatch({ type: 'SET_SECTION', payload: option });
    if(option === 'history') {
      fetchWithdrawal();
    }
  };

  const columns = [
    { name: t('Send'), selector: row => t(row.entity_sender), sortable: true },
    { name: t('Receive'), selector: row => row.entity_receiver, sortable: true },
    {
      name: t('Reference'),
      selector: row => row.reference,
      sortable: true,
      cell: row => (
        <div
          style={row.image ? { cursor: 'pointer', whiteSpace: 'pre-line', wordBreak: 'break-word' } : { whiteSpace: 'pre-line', wordBreak: 'break-word' }}
          className="flex flex-row gap-1 min-w-max text-green-900 underline"
          onClick={ () => showSupport(row) }
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter') showSupport(row); }}
        >
          {row.image && <FontAwesomeIcon icon="image" className="mr-1" />} {t(row.reference)}
        </div>
      )
    },
    { name: t('Operation'), selector: row => t(row.type_operation), sortable: true },
    { name: t('Amount'), selector: row => formatAmount(row.amount, language), sortable: true },
    // { name: t('Coin'), selector: row => row.coin },
    {
      name: t('Date of deposit'),
      selector: row => row.date_deposit,
      sortable: true,
      cell: row => {
        const d = new Date(row.date_deposit);
        const pad = n => n.toString().padStart(2, '0');
        const formattedEN = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        const formattedES = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
        if (language === 'es') {
          return formattedES;
        }
        return formattedEN;
      }
    },
    {
      name: t('Concept'),
      selector: row => row.concept,
      sortable: true,
      cell: row => t(row.concept)
    },
    {
      name: t('Status'),
      selector: row => row.status,
      sortable: true,
      cell: row => defColorStatus(row.status, t)
    },
    {
      name: t('Description'),
      selector: row => row.description,
      wrap: true,
      cell: row => {
        const desc = row.description || '';
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = desc;
        const textContent = tempDiv.textContent || tempDiv.innerText || '';
        const truncated = textContent.length > 48 ? textContent.slice(0, 48) + '…' : textContent;
        return (
          <div
            onClick={ () => showSupport(row) }
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') showSupport(row); }}
            className='text-green-900'
            style={{ whiteSpace: 'pre-line', wordBreak: 'break-word' }}
          >
            {t(truncated)}
          </div>
        );
      }
    },
    {
      name: t('Datetime'),
      selector: row => row.created_at,
      sortable: true,
      cell: row => {
        const d = new Date(row.created_at);
        const pad = n => n.toString().padStart(2, '0');
        const formattedEN = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
        const formattedES = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
        if (language === 'es') {
          return formattedES;
        }
        return formattedEN;
      }
    },
  ];

  const filteredItems = historyList.filter(
    item =>
      (item.reference && item.reference.toLowerCase().includes(filterText.toLowerCase())) ||
      (item.entity_sender && item.entity_sender.toLowerCase().includes(filterText.toLowerCase())) ||
      (item.entity_receiver && item.entity_receiver.toLowerCase().includes(filterText.toLowerCase())) ||
      (item.operation && item.operation.toLowerCase().includes(filterText.toLowerCase())) ||
      (item.amount && item.amount.toString().toLowerCase().includes(filterText.toLowerCase())) ||
      (item.concept && item.concept.toLowerCase().includes(filterText.toLowerCase())) ||
      (item.description && item.description.toLowerCase().includes(filterText.toLowerCase())) ||
      (item.module && item.module.toLowerCase().includes(filterText.toLowerCase()))
  );

  const exportToExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(filteredItems);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Withdrawals");
    XLSX.writeFile(workbook, "Withdrawals_history.xlsx");
  };

  const subHeaderComponentMemo = useMemo(() => (
    <div className={`flex flex-col md:flex-row items-center justify-between w-full gap-4`}>
      <div className="flex gap-2">
        <button
          onClick={exportToExcel}
          className={`bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded text-sm flex items-center gap-2 transition  ${filteredItems.length === 0 ? 'hidden' : ''}`}
        >
          <FontAwesomeIcon icon="file-excel" className="text-2xl" /> {t("Export")}
        </button>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-gray-600">{t("Search")}:</span>
        <input
          type="text"
          className="border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
          value={filterText}
          onChange={e => dispatch({ type: 'SET_FILTER', payload: e.target.value })}
        />
      </div>
    </div>
  ), [filterText, t, filteredItems]);

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          <div className="grid" style={{ gridTemplateColumns: '148px auto' }}>
            <div><FontAwesomeIcon icon="bank" /> {t("Withdrawals")}</div>
            <div className="flex justify-end gap-4 text-blue-700 ms-8">
              <div>
                <SecondaryButton className="flex justify-between -ms-12" onClick={() => changeOption('history')}><FontAwesomeIcon icon="history" className="lg:me-2" /> <span className="hidden lg:block">{t("Record")}</span></SecondaryButton>
              </div>
              <div>
                <SecondaryButton className="flex justify-between" onClick={() => changeOption('add-withdrawal')}><FontAwesomeIcon icon="arrow-up" className="lg:me-2" /><span className="hidden lg:block">{t("Add withdrawal")}</span></SecondaryButton>
              </div>
              <div>
                <SecondaryButton className="flex justify-between" onClick={() => changeOption('account')}><FontAwesomeIcon icon="bank" className="lg:me-2" /><span className="hidden lg:block">{t("Accounts")}</span></SecondaryButton>
              </div>
            </div>
          </div>
        </h2>
      }
    >
      <Head title={t("Withdrawals")} />
      <ModalCustom
        className="!p-2 !m-0"
        dialogClassName="sm:!px-4 !px-0"
        titleClassName="!px-4"
        open={isModalOpen}
        onClose={closeModalDeposit}
        maxWidth="2xl"
        id="modalAddPay"
        iconTitle={iconTitleModal}
        classIcon="text-[20px] text-green-600"
        titleModal={titleModalCustom}
        showBtnClose={true}
      >
        <SupportPay
          defColorStatus={(status) => defColorStatus(status, t)}
          data={isModalSupportData || {}}
          onClose={closeModalDeposit}
        />
      </ModalCustom>
      <div className="py-6">
        <div className="mx-auto max-w-full sm:px-6 lg:px-8">
          <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
            {sectionInfo === 'history' && (
              <div className="p-6 text-gray-900">
                <div className="mb-4 font-bold text-lg">{t("My history")}</div>
                <DataTable
                  columns={columns}
                  data={filteredItems}
                  pagination
                  highlightOnHover
                  pointerOnHover
                  subHeader
                  subHeaderComponent={subHeaderComponentMemo}
                  noDataComponent={
                    <div className="py-12 text-gray-500">{t(message || t("No records found"))}</div>
                  }
                  paginationComponentOptions={{
                    rowsPerPageText: t('Rows per page'),
                    rangeSeparatorText: t('of'),
                    selectAllRowsItem: true,
                    selectAllRowsItemText: t('All'),
                  }}
                  progressPending={loadingHistory}
                  progressComponent={
                    <div style={{ width: '-webkit-fill-available' }} className="bg-blue-50 min-h-[20vh] opacity-50 flex items-center justify-center w-full">
                      {t('Loading data')}...
                    </div>
                  }
                />
              </div>
            )}
            {sectionInfo === 'add-withdrawal' && (
              <div className="p-6">
                <AddWithdrawal />
              </div>
            )}
            {sectionInfo === 'account' && (
              <div className="p-6">
                <Accounts />
              </div>
            )}
          </div>
        </div>
      </div>
    </AuthenticatedLayout>
  );
}
