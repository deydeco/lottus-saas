import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Lock, Unlock, DollarSign, ArrowUpRight, ArrowDownLeft,
  Receipt, AlertTriangle, CheckCircle2, RefreshCw, UserCheck,
  KeyRound, Menu, LayoutDashboard, History, PlusCircle, LogOut, X, ArrowLeft, MoreVertical, FileText
} from 'lucide-react';
import axios from 'axios';
import { formatDateTime, formatAmount } from "@/Utils/Formats";
import { useTranslation } from '@/TranslationContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

// Utilidades para exportar a Excel
import * as XLSX from "xlsx";

export default function BoxManager({ status = 'closed', onClose }) {
  const { t, language } = useTranslation();

  // Estados de la Caja: 'closed' | 'open' | 'closing'
  const [cajaEstado, setCajaEstado] = useState(status);
  const [boxId, setBoxId] = useState(null);

  // Control de visibilidad del menú desplegable "boxStatusMenu"
  const [showMenu, setShowMenu] = useState(false);

  // Sub-menú / Pestañas de la Caja Abierta: 'resumen' | 'ajuste' | 'movimientos'
  const [activeTab, setActiveTab] = useState('resumen');

  // Operadores
  const [operadores, setOperadores] = useState([]);
  const [selectedOperatorId, setSelectedOperatorId] = useState('');
  const [operatorUsername, setOperatorUsername] = useState('');
  const [operatorPassword, setOperatorPassword] = useState('');
  const [activeOperator, setActiveOperator] = useState(null);

  // Datos de Apertura
  const [montoInicial, setMontoInicial] = useState('');
  const [turno, setTurno] = useState(t('Morning'));

  // Movimientos
  const [movimientos, setMovimientos] = useState([]);

  // Data de /operator/transactions API
  const [operatorTransSummary, setOperatorTransSummary] = useState(null);
  const [operatorTransList, setOperatorTransList] = useState([]);
  const [operatorTransMessage, setOperatorTransMessage] = useState('');

  // Formulario de Ajuste de Caja
  const [nuevoMovimiento, setNuevoMovimiento] = useState({ tipo: 'egreso', concepto: '', monto: '', metodo: t('Cash') });

  // Formulario de Arqueo Ciego
  const [efectivoDeclarado, setEfectivoDeclarado] = useState('');
  const [pagoMovilDeclarado, setPagoMovilDeclarado] = useState('');
  const [notaCierre, setNotaCierre] = useState('');
  const [resultadoCierre, setResultadoCierre] = useState(null);

  // Estados Globales de Feedback UI
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // ---------------------------------------------------------------------------
  // 1. CARGA INICIAL
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const initBox = async () => {
      setLoading(true);
      try {
        const resOperators = await axios.get('/box/operators');
        if (Array.isArray(resOperators.data)) {
          setOperadores(resOperators.data);
          if (resOperators.data.length > 0) {
            setSelectedOperatorId(resOperators.data[0].id);
            setOperatorUsername(resOperators.data[0].username || '');
          }
        }

        const localOperatorId = sessionStorage.getItem('active_operator_id');
        const statusUrl = localOperatorId ? `/box/status?operator_id=${localOperatorId}` : '/box/status';

        const resStatus = await axios.get(statusUrl);

        if (resStatus.data.is_open && resStatus.data.cash_register) {
          const reg = resStatus.data.cash_register;
          setBoxId(reg.id);
          setCajaEstado('open');
          setMontoInicial(reg.opening_balance);
          setActiveOperator(reg.operator || { name: t('Active Operator') });
        } else {
          setCajaEstado('closed');
          sessionStorage.removeItem('active_operator_id');
        }
      } catch (err) {
        console.error(t('Error during initialization:'), err);
      } finally {
        setLoading(false);
      }
    };

    initBox();
  }, [t]);

  const handleOperatorChange = (e) => {
    const opId = e.target.value;
    setSelectedOperatorId(opId);
    const op = operadores.find(item => item.id.toString() === opId.toString());
    if (op) {
      setOperatorUsername(op.username || '');
    }
  };

  const fetchOperatorTransactions = useCallback(async () => {
    setLoading(true);
    setOperatorTransSummary(null);
    setOperatorTransList([]);
    setOperatorTransMessage('');
    try {
      const res = await axios.get('/operator/active-sales');
      if (res.data && res.data.success && res.data.data) {
        setActiveOperator(res.data.data.operator);
        setBoxId(res.data.data.cash_register_id);
        setOperatorTransSummary(res.data.data.summary);

        setOperatorTransList(Array.isArray(res.data.data.transactions) ? res.data.data.transactions : []);
        setOperatorTransMessage(
          (Array.isArray(res.data.data.transactions) && res.data.data.transactions.length === 0)
            ? (res.data.data.message ?? t('No transactions.'))
            : ''
        );
      } else {
        setOperatorTransSummary(null);
        setOperatorTransList([]);
        setOperatorTransMessage(t('No transactions.'));
      }
    } catch (err) {
      setOperatorTransSummary(null);
      setOperatorTransList([]);
      setOperatorTransMessage(err?.response?.data?.message || t('Could not load operator transactions.'));
    }
    setLoading(false);
  }, [t]);

  useEffect(() => {
    if (cajaEstado === 'open' && (activeTab === 'movimientos' || activeTab === 'resumen')) {
      fetchOperatorTransactions();
    }
  }, [cajaEstado, activeTab, fetchOperatorTransactions]);

  // Acumulados calculados manualmente a partir de operatorTransList para reflejar payout
  const totals = useMemo(() => {
    let grossSales = 0;
    let payments = 0;
    // Puede usarse para profit directo si sólo es suma ventas - suma pagos
    if (Array.isArray(operatorTransList)) {
      operatorTransList.forEach(mov => {
        // Considera tanto mov.type como mov.tipo por compatibilidad
        const type = mov.type || mov.tipo;
        const amt = Number(mov.amount ?? mov.monto ?? 0);
        if (type === 'sale' || type === 'ingreso') {
          grossSales += amt;
        } else if (type === 'payout' || type === 'egreso' || type === 'premio') {
          payments += amt;
        } else if (type === 'canceled' || type === 'egreso') {
          grossSales -= amt;
        }
      });
    }
    return {
      grossSales,
      payments,
      profit: grossSales - payments,
    };
  }, [operatorTransList]);

  const resumenCaja = useMemo(() => {
    if (operatorTransSummary) {
      const ventasEfectivo = operatorTransSummary.sales_cash || 0;
      const ventasPagoMovil = operatorTransSummary.sales_mobile_payment || 0;
      const premiosPagados = operatorTransSummary.total_payouts || 0;
      const inyecciones = 0;
      const egresosGastos = 0;
      const efectivoEsperado = ventasEfectivo + inyecciones - premiosPagados - egresosGastos;
      const pagoMovilEsperado = ventasPagoMovil;
      return {
        ventasEfectivo,
        ventasPagoMovil,
        inyecciones,
        premiosPagados,
        egresosGastos,
        efectivoEsperado,
        pagoMovilEsperado,
      };
    }
    return {
      ventasEfectivo: 0,
      ventasPagoMovil: 0,
      inyecciones: 0,
      premiosPagados: 0,
      egresosGastos: 0,
      efectivoEsperado: 0,
      pagoMovilEsperado: 0,
    };
  }, [operatorTransSummary]);

  // ---------------------------------------------------------------------------
  // EXPORT FUNCTIONS
  // ---------------------------------------------------------------------------
  // Export to Excel
  const handleExportExcel = () => {
    if (!operatorTransList || operatorTransList.length === 0) return;
    // Construir los datos
    const wsData = [
      [
        t('Status'),
        t('Detail'),
        t('Method'),
        t('Ticket Number'),
        t('Date'),
        t('Amount'),
      ],
      ...operatorTransList.map(mov => [
        (t(mov.type) || ''),
        (t(mov.description) || mov.concepto || '-'),
        mov.payment_method
          ? (mov.payment_method === 'cash'
            ? t('Cash')
            : mov.payment_method === 'mobile_payment'
              ? t('Mobile Payment')
              : t(mov.payment_method))
          : (mov.metodo || '-'),
        mov.ticket_code || '-',
        formatDateTime(mov.created_at, language),
        (mov.type === 'sale' || mov.tipo === 'ingreso' ? '+' : '-') + formatAmount(mov.amount ?? mov.monto ?? 0, language)
      ])
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Movimientos');
    XLSX.writeFile(wb, `MovimientosCaja-${(activeOperator?.name || '')}.xlsx`);
  };

  // ---------------------------------------------------------------------------
  // 2. APERTURA Y CIERRE DE CAJA
  // ---------------------------------------------------------------------------
  const handleApertura = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!montoInicial || isNaN(montoInicial)) return setErrorMessage(t('Enter a valid initial amount.'));
    if (!operatorUsername || !operatorPassword) return setErrorMessage(t('Complete the operator\'s credentials.'));

    setLoading(true);

    try {
      const res = await axios.post('/box/open', {
        initial_amount: montoInicial,
        turno,
        operator_id: selectedOperatorId,
        operator_username: operatorUsername,
        operator_password: operatorPassword
      }, {
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
      });

      const data = res.data;
      const activeOpId = data.operator?.id || selectedOperatorId;
      sessionStorage.setItem('active_operator_id', activeOpId);

      setBoxId(data.id ?? data.cash_register?.id);
      setActiveOperator(data.operator);
      setCajaEstado('open');
      setOperatorPassword('');

      setOperatorTransSummary(null);
      setOperatorTransList([]);

    } catch (err) {
      setErrorMessage(err?.response?.data?.message || t('An error occurred while trying to open the box.'));
    } finally {
      setLoading(false);
    }
  };

  const handleProcesarCierre = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const currentOperatorId = activeOperator?.id || sessionStorage.getItem('active_operator_id');
    if (!currentOperatorId) return setErrorMessage(t('No active operator registered to close the box.'));

    setLoading(true);

    try {
      const efecDecl = Number(efectivoDeclarado) || 0;
      const pmDecl = Number(pagoMovilDeclarado) || 0;

      const res = await axios.post('/box/close', {
        operator_id: currentOperatorId,
        declared_cash: efecDecl,
        declared_mobile_payment: pmDecl,
        notes: notaCierre,
      }, {
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
      });

      const result = res.data;
      sessionStorage.removeItem('active_operator_id');

      setResultadoCierre({
        efectivoEsperado: result.expected_cash ?? 0,
        pagoMovilEsperado: result.expected_pm ?? 0,
        efecDecl: result.declared_cash ?? efecDecl,
        pmDecl: result.declared_pm ?? pmDecl,
        difEfectivo: result.difference_cash ?? 0,
        difPagoMovil: result.difference_pm ?? 0,
        difTotal: result.difference_total ?? 0,
        notes: result.notes ?? notaCierre
      });

      setCajaEstado('closed');

    } catch (err) {
      setErrorMessage(err?.response?.data?.message || t('An error occurred while processing the closing.'));
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // COMPONENTE: MENÚ DE OPCIONES "boxStatusMenu"
  // ---------------------------------------------------------------------------
  const boxStatusMenu = (
    <div className="relative inline-block text-left">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center gap-1 text-xs font-semibold"
      >
        <MoreVertical className="w-4 h-4" />
        <span>{t('Options')}</span>
      </button>

      {showMenu && (
        <div
          className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-gray-100 z-50 py-1 text-xs text-gray-700"
          onMouseLeave={() => setShowMenu(false)}
        >
          {cajaEstado === 'open' && (
            <>
              <button
                onClick={() => { setActiveTab('resumen'); setShowMenu(false); }}
                className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-center gap-2"
              >
                <LayoutDashboard className="w-3.5 h-3.5" /> {t('View Summary / Balance')}
              </button>

              <button
                onClick={() => { setActiveTab('movimientos'); setShowMenu(false); }}
                className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-center gap-2"
              >
                <History className="w-3.5 h-3.5" /> {t('View Transactions')}
              </button>

              {/* Opciones de exportar */}
              <button
                onClick={() => { handleExportExcel(); setShowMenu(false); }}
                className="w-full text-left px-4 py-2 hover:bg-green-50 flex items-center gap-2"
              >
                <FontAwesomeIcon icon="file-excel" className="text-green-700 w-3.5 h-3.5" /> {t('Export to Excel')}
              </button>

              <hr className="my-1 border-gray-100" />
              <button
                onClick={() => { setCajaEstado('closing'); setShowMenu(false); }}
                className="w-full text-left px-4 py-2 hover:bg-red-50 text-red-600 font-bold flex items-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" /> {t('Perform Closeout / Closing')}
              </button>
            </>
          )}

          {onClose && (
            <>
              <hr className="my-1 border-gray-100" />
              <button
                onClick={() => { setShowMenu(false); onClose(); }}
                className="w-full text-left px-4 py-2 hover:bg-slate-50 text-slate-800 font-semibold flex items-center gap-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> {t('Return to Main Menu')}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="font-sans text-slate-800 relative w-full overflow-x-auto p-1 sm:p-2">

      {/* BANNER SUPERIOR CON BREADCRUMB Y MENU BOX STATUS */}
      <div className="flex justify-between items-center mb-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div className="flex items-center gap-2">
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded-md text-slate-500 hover:bg-slate-200 transition-colors"
              title={t('Return')}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <span className="font-bold text-slate-700">{t('Box Management Module')}</span>
        </div>

        {/* AQUÍ RENDERIZAMOS EL MENU boxStatusMenu */}
        <div className="flex items-center gap-2">
          {boxStatusMenu}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Banner de Errores */}
      {errorMessage && (
        <div className="max-w-md mx-auto mb-4 bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-xs flex items-center justify-between">
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage('')} className="font-bold text-red-900 ml-2">✕</button>
        </div>
      )}

      {/* ---------------- VISTA 1: CAJA CERRADA ---------------- */}
      {cajaEstado === 'closed' && !resultadoCierre && (
        <div className="max-w-md mx-auto mt-2 bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <div className="bg-[#0f2447] p-6 text-center text-white">
            <Lock className="w-12 h-12 mx-auto mb-2 text-red-400" />
            <h2 className="text-xl font-bold">{t('Sales Box Closed')}</h2>
            <p className="text-xs text-gray-300 mt-1">{t('Select operator and fill in credentials.')}</p>
          </div>

          <form onSubmit={handleApertura} className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">{t('System Operator')}</label>
              <select
                value={selectedOperatorId}
                onChange={handleOperatorChange}
                disabled={loading}
                className="w-full p-2 border border-gray-300 rounded-lg bg-white text-sm"
              >
                {operadores.map((op) => (
                  <option key={op.id} value={op.id}>{op.name} ({op.username})</option>
                ))}
              </select>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
              <span className="text-xs font-bold text-gray-600 flex items-center gap-1">
                <UserCheck className="w-4 h-4 text-[#0f2447]" /> {t('Authentication')}
              </span>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">{t('Username')}</label>
                <input
                  type="text"
                  required
                  disabled={loading}
                  value={operatorUsername}
                  onChange={(e) => setOperatorUsername(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">{t('Password')}</label>
                <input
                  type="password"
                  required
                  disabled={loading}
                  placeholder="••••••••"
                  value={operatorPassword}
                  onChange={(e) => setOperatorPassword(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">{t('Initial Fund')}</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-gray-400 font-medium text-sm">{formatAmount('', language)}</span>
                <input
                  type="number"
                  required
                  disabled={loading}
                  placeholder="0,00"
                  value={montoInicial}
                  onChange={(e) => setMontoInicial(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">{t('Shift')}</label>
              <select
                value={turno}
                onChange={(e) => setTurno(e.target.value)}
                disabled={loading}
                className="w-full p-2 border border-gray-300 rounded-lg bg-white text-sm"
              >
                <option value={t('Morning')}>{t('Morning')}</option>
                <option value={t('Afternoon')}>{t('Afternoon')}</option>
                <option value={t('Full Shift')}>{t('Full Shift')}</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-all"
            >
              {loading ? t('Processing...') : t('Open Box')}
            </button>
          </form>
        </div>
      )}

      {/* ---------------- VISTA 2: CAJA ABIERTA ---------------- */}
      {cajaEstado === 'open' && (
        <div className="space-y-6 w-full">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg"><Unlock className="w-6 h-6" /></div>
              <div>
                <h2 className="text-lg font-bold text-[#0f2447]">{t('Active Box')} </h2>
                <p className="text-xs text-gray-500">
                  {t('Operator')}: <strong className="text-slate-800">{activeOperator?.name}</strong> | {t('Shift')}: {turno}
                </p>
              {/* Mostrar total de ventas, pagos y ganancia */}
              <div className="mt-1 flex gap-4 flex-wrap">
                <span className="text-xs text-gray-500">
                  {t('Gross Sales')}: <strong className="text-blue-900">{formatAmount(totals.grossSales, language)}</strong>
                </span>
                <span className="text-xs text-gray-500">
                  {t('Payments')}: <strong className="text-emerald-700">{formatAmount(totals.payments, language)}</strong>
                </span>
                <span className="text-xs text-gray-500">
                  {t('Profit')}: <strong className="text-slate-900">{formatAmount(totals.profit, language)}</strong>
                </span>
              </div>

              </div>
            </div>
          </div>

          {activeTab === 'resumen' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                <span className="text-xs font-semibold text-gray-400 uppercase">{t('Cash')}</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{formatAmount(resumenCaja.efectivoEsperado, language)}</h3>
              </div>
              <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                <span className="text-xs font-semibold text-gray-400 uppercase">{t('Mobile Payment')}</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{formatAmount(resumenCaja.pagoMovilEsperado, language)}</h3>
              </div>
              <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm bg-gradient-to-br from-blue-50/50 to-white">
                <span className="text-xs font-semibold text-gray-500 uppercase">{t('Gross Sales')}</span>
                <h3 className="text-xl font-bold text-blue-900 mt-1">{formatAmount(totals.grossSales, language)}</h3>
              </div>
            </div>
          )}

          {activeTab === 'movimientos' && (
            <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200 shadow-sm w-full">
              {/* Encabezado superior */}
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-3">
                <h4 className="font-bold text-sm text-[#0f2447]">{t('Transaction History')}</h4>
                <div className="flex gap-3 items-center">
                  <button
                    title={t('Export to Excel')}
                    onClick={handleExportExcel}
                    className="px-2 py-1 bg-green-50 hover:bg-green-100 border border-green-300 rounded-lg flex items-center gap-1 text-xs text-green-700 font-semibold transition"
                  >
                    <FontAwesomeIcon icon="file-excel" className="w-4 h-4" />
                    {t('Excel')}
                  </button>
                  <FontAwesomeIcon
                    icon="refresh"
                    className='text-xs cursor-pointer text-gray-500 hover:text-gray-700 transition-colors'
                    onClick={() => { fetchOperatorTransactions() }}
                  />
                </div>
              </div>

              {/*
                  CONTENEDOR DE SCROLL COMPLETO:
                  Permite un scroll horizontal suave sobre toda la tabla sin apretar texto
              */}
              <div className="w-full overflow-x-auto overflow-y-auto max-h-[50dvh] border border-gray-100 rounded-lg">
                {operatorTransList.length === 0 ? (

                    <div className="flex justify-center p-4 text-sm text-center text-gray-400 whitespace-nowrap">
                      {t('No transactions.')}
                    </div>

                ) : (
                  <table className="w-full min-w-[750px] text-left text-xs border-collapse">
                    <thead className="sticky top-0 z-10 bg-gray-100 text-gray-600 font-medium">
                      <tr>
                        <th className="p-3 whitespace-nowrap">{t('Status')}</th>
                        <th className="p-3 whitespace-nowrap">{t('Detail')}</th>
                        <th className="p-3 whitespace-nowrap">{t('Method')}</th>
                        <th className="p-3 whitespace-nowrap">{t('Ticket Number')}</th>
                        <th className="p-3 whitespace-nowrap">{t('Date')}</th>
                        <th className="p-3 whitespace-nowrap text-right">{t('Amount')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                      {operatorTransList.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="p-4 text-center text-gray-400 whitespace-nowrap">
                            {operatorTransMessage || t('No transactions.')}
                          </td>
                        </tr>
                      ) : (
                        operatorTransList.map((mov) => (
                          <tr key={mov.id} className="hover:bg-slate-50 transition-colors">
                            <td className="p-3 font-medium whitespace-nowrap">
                              {mov.type === 'canceled' ? (
                                <span className='me-2 text-[10px] bg-orange-100 p-[2px] border-[0.5px] border-orange-200 rounded-md text-orange-600'>
                                  {t(mov.type)}
                                </span>
                                ) : mov.type === 'payout' ? (
                                  <span className='me-2 text-[10px] bg-green-100 p-[2px] border-[0.5px] border-green-200 rounded-md text-green-600'>
                                    {t(mov.type)}
                                  </span>
                                ) : mov.type === 'sale' && (
                                  <span className='me-2 text-[10px] bg-blue-100 p-[2px] border-[0.5px] border-blue-200 rounded-md text-blue-600'>
                                    {t(mov.type)}
                                  </span>
                                )
                              }
                            </td>
                            <td className="p-3 font-medium whitespace-nowrap">
                              {t(mov.description) || mov.concepto || '-'}
                            </td>
                            <td className="p-3 text-gray-500 whitespace-nowrap">
                              {mov.payment_method
                                ? (mov.payment_method === 'cash'
                                  ? t('Cash')
                                  : mov.payment_method === 'mobile_payment'
                                    ? t('Mobile Payment')
                                    : t(mov.payment_method))
                                : (mov.metodo || '-')}
                            </td>
                            <td className="p-3 text-gray-700 font-mono whitespace-nowrap">
                              {mov.ticket_code || '-'}
                            </td>
                            <td className="p-3 text-gray-500 whitespace-nowrap">
                              {formatDateTime(mov.created_at, language)}
                            </td>
                            <td
                              className={`p-3 text-right font-semibold whitespace-nowrap ${mov.type === 'sale' || mov.tipo === 'ingreso'
                                  ? 'text-emerald-600'
                                  : mov.type === 'payout' || mov.tipo === 'egreso' || mov.tipo === 'premio'
                                    ? 'text-red-600' : mov.type === 'canceled' ? 'text-orange-400'
                                    : ''
                                }`}
                            >
                              {mov.type === 'sale' || mov.tipo === 'ingreso' ? '+' : '-'}
                              {formatAmount(mov.amount ?? mov.monto ?? 0, language)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------- VISTA 3: PROCESO DE CIERRE ---------------- */}
      {cajaEstado === 'closing' && (
        <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <div className="bg-[#0f2447] p-5 text-white">
            <h3 className="font-bold text-lg">{t('Blind Count Process')}</h3>
            <p className="text-xs text-gray-300">{t('Declare actual teller amounts.')}</p>
          </div>

          <form onSubmit={handleProcesarCierre} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">{t('Declared Physical Cash')}</label>
                <input
                  type="number"
                  required
                  placeholder="0.00"
                  value={efectivoDeclarado}
                  onChange={(e) => setEfectivoDeclarado(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">{t('Declared Mobile Payment')}</label>
                <input
                  type="number"
                  required
                  placeholder="0.00"
                  value={pagoMovilDeclarado}
                  onChange={(e) => setPagoMovilDeclarado(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">{t('Closing Notes')}</label>
              <textarea
                rows={2}
                value={notaCierre}
                onChange={e => setNotaCierre(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg text-sm resize-none"
              />
            </div>

            <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setCajaEstado('open')}
                className="px-4 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg"
              >
                {t('Return')}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 text-sm font-bold bg-red-600 text-white rounded-lg"
              >
                {loading ? t('Processing...') : t('Confirm Closing')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ---------------- VISTA 4: REPORTE FINAL POST-CIERRE ---------------- */}
      {resultadoCierre && cajaEstado === 'closed' && (
        <div className="max-w-xl mx-auto bg-white rounded-xl shadow-md border border-gray-200 p-6 space-y-4 text-sm">
          <h3 className="font-bold text-base text-[#0f2447]">{t('Processed Closing Summary')}</h3>
          <div className="space-y-2 border-t pt-3">
            <div className="flex justify-between">
              <span>{t('Cash (Expected vs Declared):')}</span>
              <strong className="font-medium">{formatAmount(resultadoCierre.efectivoEsperado, language)} / {formatAmount(resultadoCierre.efecDecl, language)}</strong>
            </div>
            <div className="flex justify-between">
              <span>{t('Mobile Payment (Expected vs Declared):')}</span>
              <strong className="font-medium">{formatAmount(resultadoCierre.pagoMovilEsperado, language)} / {formatAmount(resultadoCierre.pmDecl, language)}</strong>
            </div>
          </div>

          <div className={`p-4 rounded-xl font-bold flex justify-between ${
            resultadoCierre.difTotal === 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
          }`}>
            <span>{t('Total Difference:')}</span>
            <span>{formatAmount(resultadoCierre.difTotal, language)}</span>
          </div>

          <button
            onClick={() => {
              setResultadoCierre(null);
              setMontoInicial('');
              setBoxId(null);
              setActiveOperator(null);
              setOperatorTransSummary(null);
              setOperatorTransList([]);
              sessionStorage.removeItem('active_operator_id');
              if (onClose) onClose();
            }}
            className="w-full py-2 bg-gray-900 text-white font-semibold rounded-lg text-xs"
          >
            {t('Accept and Return to Main Menu')}
          </button>
        </div>
      )}
    </div>
  );
}
