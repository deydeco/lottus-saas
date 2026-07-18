import React, { useReducer, useEffect, useMemo } from "react";
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import SecondaryButton from '@/Components/SecondaryButton';
import ModalCustom from '@/Components/ModalCustom';
import AddPay from '@/Pages/Deposit/Partials/AddPay';
import SupportPay from '@/Pages/Deposit/Partials/SupportPay';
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
  isModalOpen: false,
  iconTitleModal: '',
  titleModalCustom: '',
  isModalSupportData: [],
  isModalOpenSupport: false,
  rate: false,
};

function reducerFn(state, action) {
  switch (action.type) {
    case 'SET_HISTORY_LIST': return { ...state, historyList: action.payload };
    case 'SET_LOADING_HISTORY': return { ...state, loadingHistory: action.payload };
    case 'SET_MESSAGE': return { ...state, message: action.payload };
    case 'SET_FILTER_TEXT': return { ...state, filterText: action.payload };
    case 'SET_RATE': return { ...state, rate: action.payload };
    case 'CLOSE_MODAL': return { ...state, isModalOpen: false, isModalOpenSupport: false };
    case 'OPEN_MODAL_ADD_PAY': return { ...state, isModalOpen: true, iconTitleModal: 'plus-circle', titleModalCustom: action.payload };
    case 'SHOW_SUPPORT': return { ...state, isModalSupportData: action.payload.data, isModalOpen: true, iconTitleModal: 'image', isModalOpenSupport: true, titleModalCustom: action.payload.title };
    default: return state;
  }
}

export default function Deposit() {
  const { t, language } = useTranslation();
  const [state, dispatch] = useReducer(reducerFn, initialState);
  const { historyList, loadingHistory, message, filterText, isModalOpen, iconTitleModal, titleModalCustom, isModalSupportData, isModalOpenSupport, rate } = state;

  const closeModalDeposit = () => {
    dispatch({ type: 'CLOSE_MODAL' });
  };

  const openModalAddPay = () => {
    dispatch({ type: 'OPEN_MODAL_ADD_PAY', payload: t(`Add payment`) });
  };

  const showSupport = (data) => {
    dispatch({ type: 'SHOW_SUPPORT', payload: { data, title: t(`Payment support image`) } });
  };

  const columns = [
    { name: t('Section'), selector: row => t(row.module), sortable: true },
    { name: t('Send'), selector: row => t(row.entity_sender), sortable: true },
    { name: t('Receive'), selector: row => t(row.entity_receiver), sortable: true },
    {
      name: t('Reference'),
      selector: row => row.reference,
      sortable: true,
      cell: row => {
        // Separar los seriales por el caracter '-'
        let serials = [];
        if (typeof row.reference === 'string' && row.reference.includes('-')) {
          const serialRegex = /([A-Z]{2,}-\d+-\d+)/g;
          serials = row.reference.match(serialRegex);
          if (!serials || serials.length === 0) {
            serials = row.reference.split('-');
          }
        } else if (typeof row.reference === 'string') {
          serials = [row.reference];
        }
        return (
          <div
            style={row.image ? { cursor: 'pointer', whiteSpace: 'pre-line', wordBreak: 'break-word' } : { whiteSpace: 'pre-line', wordBreak: 'break-word' }}
            className="flex flex-col gap-1 min-w-max text-green-900 underline"
            onClick={() => showSupport(row)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') showSupport(row); }}
          >
            {row.image && <FontAwesomeIcon icon="image" className="mr-1" />}
            {serials && serials.map((serial, idx) => <div key={idx}>{t(serial)}</div>)}
          </div>
        );
      }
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
        let finalText = truncated;
        const translateKeys = ["Winner with:"]; // agregar mas palabras
        translateKeys.forEach(key => {
          const regexp = new RegExp(key.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&'), "g");
          finalText = finalText.replace(regexp, t(key));
        });
        return <div onClick={ () => showSupport(row) } role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') showSupport(row); }} className='text-green-900' style={{ whiteSpace: 'pre-line', wordBreak: 'break-word' }}>{t(finalText)}</div>;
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
      (item.amount && item.amount.toLowerCase().includes(filterText.toLowerCase())) ||
      (item.concept && item.concept.toLowerCase().includes(filterText.toLowerCase())) ||
      (item.description && item.description.toLowerCase().includes(filterText.toLowerCase())) ||
      (item.module && item.module.toLowerCase().includes(filterText.toLowerCase()))
  );

  const exportToExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(filteredItems);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Deposits");
    XLSX.writeFile(workbook, "Deposit_history.xlsx");
  };

  const subHeaderComponentMemo = useMemo(() => {
    return (
      <div className={`flex flex-col md:flex-row items-center justify-between w-full gap-4`}>
        <div className="flex gap-2">
          <button
            onClick={exportToExcel}
            className={`bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded text-sm flex items-center gap-2 transition  ${filteredItems.length === 0 ? 'hidden' : ''}`}
          >
            <FontAwesomeIcon icon="file-excel" className="text-2xl" /> {t("Export")}
          </button>
        </div>

        {/* Buscador */}
        <div className="flex items-center gap-2">
          <span className="text-gray-600">{t("Search")}:</span>
          <input
            type="text"
            className="border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
            value={filterText}
            onChange={e => dispatch({ type: 'SET_FILTER_TEXT', payload: e.target.value })}
          />
        </div>
      </div>
    );
  }, [filterText, t, filteredItems]);

  const fetchDeposits = async () => {
    try {
      dispatch({ type: 'SET_LOADING_HISTORY', payload: true });
      const apiUrl = '/deposit/history';
      const response = await axios.get(apiUrl);
      const data = response.data;
      if (data.success) {
        dispatch({ type: 'SET_HISTORY_LIST', payload: data.data });
        dispatch({ type: 'SET_RATE', payload: data?.rate });
      } else {
        dispatch({ type: 'SET_MESSAGE', payload: data.message });
      }
      dispatch({ type: 'SET_LOADING_HISTORY', payload: false });
    } catch (e) {
      dispatch({ type: 'SET_LOADING_HISTORY', payload: false });
      console.error("Fallo al cargar los datos:", e);
    }
  };

  useEffect(() => {
    fetchDeposits();
  }, []);

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          <div className="grid" style={{ gridTemplateColumns: '220px auto' }}>
            <div className=""><FontAwesomeIcon icon="bank" /> {t("Deposits")}</div>
            <div className="flex justify-end gap-4 text-blue-700">
              <div className="">
                <SecondaryButton className="flex justify-between -ms-12" onClick={() => fetchDeposits()}><FontAwesomeIcon icon="history" className="lg:me-2" /> <span className="hidden lg:block">{t("Record")}</span></SecondaryButton>
              </div>

              <div className="">
                <SecondaryButton className="flex justify-between" onClick={() => openModalAddPay()}><FontAwesomeIcon icon="arrow-down" className="lg:me-2" /><span className="hidden lg:block">{t("Add payment")}</span></SecondaryButton>
              </div>
            </div>
          </div>
        </h2>
      }
    >
      <Head title={t("Deposits")} />
      <ModalCustom
        className="!p-2 !m-0"
        dialogClassName="sm:!px-4 !px-0"
        titleClassName="!px-4"
        open={isModalOpen}
        onClose={closeModalDeposit}
        maxWidth='2xl'
        id="modalAddPay"
        iconTitle={iconTitleModal}
        classIcon='text-[20px] text-green-600'
        titleModal={titleModalCustom}
        showBtnClose="true">

        {isModalOpenSupport ? (
          <SupportPay
            defColorStatus={(status) => defColorStatus(status, t)}
            data={isModalSupportData}
            onClose={closeModalDeposit}
          />
        ) : (
          <AddPay
              onClose={closeModalDeposit}
              refreshDeposit={fetchDeposits}
              rate={rate}
          />
        )}
      </ModalCustom>
      <div className="py-6">
        <div className="mx-auto max-w-full sm:px-6 lg:px-8">
          <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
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
          </div>
        </div>
      </div>
    </AuthenticatedLayout>
  );
}
