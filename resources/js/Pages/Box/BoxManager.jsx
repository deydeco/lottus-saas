import React, { useState, useMemo, useEffect } from 'react';
import { Lock, Unlock, DollarSign, ArrowUpRight, ArrowDownLeft, Receipt, AlertTriangle, CheckCircle2, RefreshCw, UserCheck, KeyRound } from 'lucide-react';
import axios from 'axios';

export default function BoxManager({ status = 'closed' }) {

  // Estados de la Caja: 'closed' | 'open' | 'closing'
  const [cajaEstado, setCajaEstado] = useState(status);
  const [boxId, setBoxId] = useState(null);

  // Operadores
  const [operadores, setOperadores] = useState([]);
  const [selectedOperatorId, setSelectedOperatorId] = useState('');
  const [operatorUsername, setOperatorUsername] = useState('');
  const [operatorPassword, setOperatorPassword] = useState('');
  const [activeOperator, setActiveOperator] = useState(null);

  // Datos de Apertura
  const [montoInicial, setMontoInicial] = useState('');
  const [turno, setTurno] = useState('Mañana');

  // Movimientos
  const [movimientos, setMovimientos] = useState([]);

  // Formulario de Ajuste de Caja (Gastos / Inyecciones)
  const [nuevoMovimiento, setNuevoMovimiento] = useState({ tipo: 'egreso', concepto: '', monto: '', metodo: 'Efectivo' });

  // Formulario de Arqueo Ciego
  const [efectivoDeclarado, setEfectivoDeclarado] = useState('');
  const [pagoMovilDeclarado, setPagoMovilDeclarado] = useState('');
  const [notaCierre, setNotaCierre] = useState('');
  const [resultadoCierre, setResultadoCierre] = useState(null);

  // Estados Globales de Feedback UI
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // ---------------------------------------------------------------------------
  // 1. CARGA INICIAL: Obtener Operadores y Verificar Estado Actual de Caja
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const initBox = async () => {
      setLoading(true);
      try {
        // Cargar operadores asignados
        const resOperators = await axios.get('/box/operators');
        if (Array.isArray(resOperators.data)) {
          setOperadores(resOperators.data);
          if (resOperators.data.length > 0) {
            setSelectedOperatorId(resOperators.data[0].id);
            setOperatorUsername(resOperators.data[0].username || '');
          }
        }

        // Consultar si hay una caja abierta previamente
        const resStatus = await axios.get('/box/status');
        if (resStatus.data.is_open && resStatus.data.cash_register) {
          const reg = resStatus.data.cash_register;
          setBoxId(reg.id);
          setCajaEstado('open');
          setMontoInicial(reg.opening_balance);
          setActiveOperator(reg.operator || { name: 'Operador Activo' });
          if (Array.isArray(reg.movimientos)) {
            setMovimientos(reg.movimientos);
          }
        }
      } catch (err) {
        console.error('Error durante la inicialización:', err);
      } finally {
        setLoading(false);
      }
    };

    initBox();
  }, []);

  // Al cambiar el selector de operador
  const handleOperatorChange = (e) => {
    const opId = e.target.value;
    setSelectedOperatorId(opId);
    const op = operadores.find(item => item.id.toString() === opId.toString());
    if (op) {
      setOperatorUsername(op.username || '');
    }
  };

  // Cálculo visual de resumenes locales
  const resumenCaja = useMemo(() => {
    let ventasEfectivo = 0;
    let ventasPagoMovil = 0;
    let inyecciones = 0;
    let premiosPagados = 0;
    let egresosGastos = 0;

    movimientos.forEach(mov => {
      if (mov.tipo === 'venta') {
        if (mov.metodo === 'Efectivo') ventasEfectivo += Number(mov.monto);
        if (mov.metodo === 'Pago Móvil') ventasPagoMovil += Number(mov.monto);
      } else if (mov.tipo === 'ingreso') {
        inyecciones += Number(mov.monto);
      } else if (mov.tipo === 'premio') {
        premiosPagados += Number(mov.monto);
      } else if (mov.tipo === 'egreso') {
        egresosGastos += Number(mov.monto);
      }
    });

    const baseInic = Number(montoInicial) || 0;
    const efectivoEsperado = baseInic + ventasEfectivo + inyecciones - premiosPagados - egresosGastos;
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
  }, [movimientos, montoInicial]);

  // ---------------------------------------------------------------------------
  // 2. APERTURA DE CAJA (Llamada al Endpoint /box/open)
  // ---------------------------------------------------------------------------
  const handleApertura = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!montoInicial || isNaN(montoInicial)) {
      return setErrorMessage('Ingrese un monto inicial válido.');
    }
    if (!operatorUsername || !operatorPassword) {
      return setErrorMessage('Complete las credenciales del operador.');
    }

    setLoading(true);

    try {
      const res = await axios.post('/box/open', {
        initial_amount: montoInicial,
        turno,
        operator_id: selectedOperatorId,
        operator_username: operatorUsername,
        operator_password: operatorPassword
      }, {
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }
      });

      const data = res.data;

      // Actualizar vista post-apertura
      setBoxId(data.id ?? data.cash_register?.id);
      setActiveOperator(data.operator);
      setCajaEstado('open');
      setOperatorPassword(''); // Limpiar contraseña por seguridad

      if (Array.isArray(data.movimientos)) {
        setMovimientos(data.movimientos);
      }

    } catch (err) {
      const msg = err?.response?.data?.message || 'Ocurrió un error al intentar abrir la caja.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 3. CIERRE DE CAJA (Llamada al Endpoint /box/close)
  // ---------------------------------------------------------------------------
  const handleProcesarCierre = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const efecDecl = Number(efectivoDeclarado) || 0;
      const pmDecl = Number(pagoMovilDeclarado) || 0;

      const res = await axios.post('/box/close', {
        declared_cash: efecDecl,
        declared_mobile_payment: pmDecl,
        notes: notaCierre,
      }, {
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }
      });

      const result = res.data;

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
      const msg = err?.response?.data?.message || 'Ocurrió un error al procesar el cierre.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleAgregarMovimiento = (e) => {
    e.preventDefault();
    if (!nuevoMovimiento.concepto || !nuevoMovimiento.monto) return;

    setMovimientos([...movimientos, {
      id: Date.now(),
      tipo: nuevoMovimiento.tipo,
      concepto: nuevoMovimiento.concepto,
      monto: Number(nuevoMovimiento.monto),
      metodo: nuevoMovimiento.metodo
    }]);
    setNuevoMovimiento({ tipo: 'egreso', concepto: '', monto: '', metodo: 'Efectivo' });
  };

  const formatBs = (val) => new Intl.NumberFormat('es-VE', { style: 'currency', currency: 'VES' }).format(val).replace('VES', 'Bs.');

  return (
    <div className="font-sans text-slate-800">

      {/* Banner de Mensajes de Error de la API */}
      {errorMessage && (
        <div className="max-w-md mx-auto mb-4 bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-xs flex items-center justify-between">
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage('')} className="font-bold text-red-900 ml-2">✕</button>
        </div>
      )}

      {/* ---------------- VISTA 1: CAJA CERRADA (FORMULARIO DE APERTURA CON API) ---------------- */}
      {cajaEstado === 'closed' && !resultadoCierre && (
        <div className="max-w-md mx-auto mt-6 bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <div className="bg-[#0f2447] p-6 text-center text-white">
            <Lock className="w-12 h-12 mx-auto mb-2 text-red-400" />
            <h2 className="text-xl font-bold">Caja de Ventas Cerrada</h2>
            <p className="text-xs text-gray-300 mt-1">Seleccione operador y proporcione las credenciales para abrir caja.</p>
          </div>

          <form onSubmit={handleApertura} className="p-6 space-y-4">

            {/* Combo Operadores */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Operador del Sistema</label>
              <select
                value={selectedOperatorId}
                onChange={handleOperatorChange}
                disabled={loading}
                className="w-full p-2 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0f2447] text-sm"
              >
                {operadores.length > 0 ? (
                  operadores.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.name} ({op.username})
                    </option>
                  ))
                ) : (
                  <option value="">Cargando / Sin operadores asignados...</option>
                )}
              </select>
            </div>

            {/* Credenciales Operador */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
              <span className="text-xs font-bold text-gray-600 flex items-center gap-1">
                <UserCheck className="w-4 h-4 text-[#0f2447]" /> Autenticación de Operador
              </span>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Usuario</label>
                <input
                  type="text"
                  required
                  disabled={loading}
                  value={operatorUsername}
                  onChange={(e) => setOperatorUsername(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0f2447]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Contraseña</label>
                <input
                  type="password"
                  required
                  disabled={loading}
                  placeholder="••••••••"
                  value={operatorPassword}
                  onChange={(e) => setOperatorPassword(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0f2447]"
                />
              </div>
            </div>

            {/* Datos Apertura */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Fondo Inicial en Efectivo</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-gray-400 font-medium text-sm">Bs.</span>
                <input
                  type="number"
                  required
                  disabled={loading}
                  placeholder="0,00"
                  value={montoInicial}
                  onChange={(e) => setMontoInicial(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2447]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Turno</label>
              <select
                value={turno}
                onChange={(e) => setTurno(e.target.value)}
                disabled={loading}
                className="w-full p-2 border border-gray-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0f2447]"
              >
                <option value="Mañana">Mañana (08:00 AM - 01:00 PM)</option>
                <option value="Tarde">Tarde (01:00 PM - 07:00 PM)</option>
                <option value="Completo">Jornada Completa</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-all shadow-sm disabled:opacity-60"
            >
              {loading ? 'Validando con API...' : 'Abrir Caja e Iniciar Sesión'}
            </button>
          </form>
        </div>
      )}

      {/* ---------------- VISTA 2: CAJA ABIERTA (OPERACIÓN Y MONITOREO) ---------------- */}
      {cajaEstado === 'open' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg"><Unlock className="w-6 h-6" /></div>
              <div>
                <h2 className="text-lg font-bold text-[#0f2447]">Control de Caja Activo #{boxId}</h2>
                <p className="text-xs text-gray-500">
                  Operador Activo: <strong className="text-slate-800">{activeOperator?.name || 'Operador en turno'}</strong> | Turno: {turno} | Base: {formatBs(montoInicial)}
                </p>
              </div>
            </div>
            <button
              onClick={() => setCajaEstado('closing')}
              className="mt-3 sm:mt-0 px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg text-sm transition-all"
            >
              Iniciar Cierre (Arqueo)
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Efectivo Teórico</span>
              <h3 className="text-xl font-bold text-slate-900 mt-1">{formatBs(resumenCaja.efectivoEsperado)}</h3>
            </div>
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Pago Móvil</span>
              <h3 className="text-xl font-bold text-slate-900 mt-1">{formatBs(resumenCaja.pagoMovilEsperado)}</h3>
            </div>
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm bg-gradient-to-br from-blue-50/50 to-white">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Ventas Brutas</span>
              <h3 className="text-xl font-bold text-blue-900 mt-1">{formatBs(resumenCaja.ventasEfectivo + resumenCaja.ventasPagoMovil)}</h3>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Movimientos / Ajustes */}
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm h-fit">
              <h4 className="font-bold text-sm text-[#0f2447] mb-3 flex items-center gap-2">
                <Receipt className="w-4 h-4" /> Registrar Ajuste de Caja
              </h4>
              <form onSubmit={handleAgregarMovimiento} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNuevoMovimiento({...nuevoMovimiento, tipo: 'egreso'})}
                    className={`py-1.5 text-xs font-semibold rounded-md ${nuevoMovimiento.tipo === 'egreso' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-gray-50 text-gray-600'}`}
                  >
                    Egreso
                  </button>
                  <button
                    type="button"
                    onClick={() => setNuevoMovimiento({...nuevoMovimiento, tipo: 'ingreso'})}
                    className={`py-1.5 text-xs font-semibold rounded-md ${nuevoMovimiento.tipo === 'ingreso' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-gray-50 text-gray-600'}`}
                  >
                    Ingreso
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Concepto / Descripción"
                  value={nuevoMovimiento.concepto}
                  onChange={(e) => setNuevoMovimiento({...nuevoMovimiento, concepto: e.target.value})}
                  className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    required
                    placeholder="Monto Bs."
                    value={nuevoMovimiento.monto}
                    onChange={(e) => setNuevoMovimiento({...nuevoMovimiento, monto: e.target.value})}
                    className="w-full p-2 border border-gray-200 rounded-lg text-sm"
                  />
                  <select
                    value={nuevoMovimiento.metodo}
                    onChange={(e) => setNuevoMovimiento({...nuevoMovimiento, metodo: e.target.value})}
                    className="w-full p-2 border border-gray-200 rounded-lg bg-white text-sm"
                  >
                    <option value="Efectivo">Efectivo</option>
                    <option value="Pago Móvil">Pago Móvil</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2 bg-[#0f2447] text-white font-semibold text-xs rounded-lg"
                >
                  Guardar Ajuste
                </button>
              </form>
            </div>

            {/* Tabla de Movimientos */}
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm lg:col-span-2">
              <h4 className="font-bold text-sm text-[#0f2447] mb-3">Movimientos de la Sesión</h4>
              <div className="overflow-x-auto max-h-[250px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-medium">
                      <th className="p-3">Detalle</th>
                      <th className="p-3">Método</th>
                      <th className="p-3 text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {movimientos.length === 0 ? (
                      <tr><td colSpan="3" className="p-4 text-center text-gray-400">Sin movimientos registrados.</td></tr>
                    ) : (
                      movimientos.map((mov) => (
                        <tr key={mov.id}>
                          <td className="p-3 font-medium">{mov.concepto}</td>
                          <td className="p-3 text-gray-500">{mov.metodo}</td>
                          <td className={`p-3 text-right font-semibold ${mov.tipo === 'venta' || mov.tipo === 'ingreso' ? 'text-emerald-600' : 'text-red-600'}`}>
                            {mov.tipo === 'venta' || mov.tipo === 'ingreso' ? '+' : '-'}{formatBs(mov.monto)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- VISTA 3: PROCESO DE CIERRE ---------------- */}
      {cajaEstado === 'closing' && (
        <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <div className="bg-[#0f2447] p-5 text-white">
            <h3 className="font-bold text-lg">Proceso de Arqueo Ciego</h3>
            <p className="text-xs text-gray-300">Declare montos reales en taquilla para enviar al endpoint de cierre.</p>
          </div>

          <form onSubmit={handleProcesarCierre} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Efectivo Físico Declarado</label>
                <input
                  type="number"
                  required
                  disabled={loading}
                  placeholder="0.00"
                  value={efectivoDeclarado}
                  onChange={(e) => setEfectivoDeclarado(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Pago Móvil Declarado</label>
                <input
                  type="number"
                  required
                  disabled={loading}
                  placeholder="0.00"
                  value={pagoMovilDeclarado}
                  onChange={(e) => setPagoMovilDeclarado(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Notas del Cierre</label>
              <textarea
                rows={2}
                disabled={loading}
                value={notaCierre}
                onChange={e => setNotaCierre(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg text-sm resize-none"
              />
            </div>

            <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setCajaEstado('open')}
                disabled={loading}
                className="px-4 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg"
              >
                Volver
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 text-sm font-bold bg-red-600 hover:bg-red-700 text-white rounded-lg"
              >
                {loading ? 'Cerrando en API...' : 'Confirmar Cierre'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ---------------- VISTA 4: REPORTE FINAL POST-CIERRE ---------------- */}
      {resultadoCierre && cajaEstado === 'closed' && (
        <div className="max-w-xl mx-auto bg-white rounded-xl shadow-md border border-gray-200 p-6 space-y-4 text-sm">
          <h3 className="font-bold text-base text-[#0f2447]">Resumen del Cierre Procesado</h3>

          <div className="space-y-2 border-t pt-3">
            <div className="flex justify-between">
              <span>Efectivo (Esperado vs Declarado):</span>
              <strong className="font-medium">{formatBs(resultadoCierre.efectivoEsperado)} / {formatBs(resultadoCierre.efecDecl)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Pago Móvil (Esperado vs Declarado):</span>
              <strong className="font-medium">{formatBs(resultadoCierre.pagoMovilEsperado)} / {formatBs(resultadoCierre.pmDecl)}</strong>
            </div>
          </div>

          <div className={`p-4 rounded-xl font-bold flex justify-between ${
            resultadoCierre.difTotal === 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
          }`}>
            <span>Diferencia Total:</span>
            <span>{formatBs(resultadoCierre.difTotal)}</span>
          </div>

          <button
            onClick={() => {
              setResultadoCierre(null);
              setMontoInicial('');
              setBoxId(null);
              setActiveOperator(null);
            }}
            className="w-full py-2 bg-gray-900 text-white font-semibold rounded-lg text-xs"
          >
            Preparar Nueva Apertura
          </button>
        </div>
      )}
    </div>
  );
}
