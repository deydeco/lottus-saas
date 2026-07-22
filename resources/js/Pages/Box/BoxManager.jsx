import React, { useState, useMemo } from 'react';
import { Lock, Unlock, DollarSign, ArrowUpRight, ArrowDownLeft, Receipt, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../TranslationContext';
import axios from 'axios';

export default function BoxManager({ status = 'closed' }) {

  const { t, langugage } = useTranslation();

  // Estados de la Caja: 'closed' | 'open' | 'closing'
  const [cajaEstado, setCajaEstado] = useState(status);
  const [boxId, setBoxId] = useState(null);

  // Datos de la sesión actual
  const [montoInicial, setMontoInicial] = useState('');
  const [turno, setTurno] = useState('Mañana');

  // Movimientos internos (simulación visual)
  const [movimientos, setMovimientos] = useState([
    { id: 1, tipo: 'venta', concepto: 'Venta de Ticket tkt-2158620', monto: 47500, metodo: 'Efectivo' },
    { id: 2, tipo: 'venta', concepto: 'Venta de Ticket tkt-6573734', monto: 45000, metodo: 'Pago Móvil' },
    { id: 3, tipo: 'premio', concepto: 'Pago de Premio: 15-Zorro', monto: 45000, metodo: 'Efectivo' },
  ]);

  // Formulario de movimientos manuales (Gastos / Inyecciones)
  const [nuevoMovimiento, setNuevoMovimiento] = useState({ tipo: 'egreso', concepto: '', monto: '', metodo: 'Efectivo' });

  // Formulario de Arqueo Ciego (Cierre)
  const [efectivoDeclarado, setEfectivoDeclarado] = useState('');
  const [pagoMovilDeclarado, setPagoMovilDeclarado] = useState('');
  const [notaCierre, setNotaCierre] = useState(''); // NUEVO: para la nota en cierre de caja
  const [resultadoCierre, setResultadoCierre] = useState(null);

  // Estado de carga
  const [loading, setLoading] = useState(false);

  // Totales (logica local, simulación)
  const resumenCaja = useMemo(() => {
    let ventasEfectivo = 0;
    let ventasPagoMovil = 0;
    let inyecciones = 0;
    let premiosPagados = 0;
    let egresosGastos = 0;

    movimientos.forEach(mov => {
      if (mov.tipo === 'venta') {
        if (mov.metodo === 'Efectivo') ventasEfectivo += mov.monto;
        if (mov.metodo === 'Pago Móvil') ventasPagoMovil += mov.monto;
      } else if (mov.tipo === 'ingreso') {
        inyecciones += mov.monto;
      } else if (mov.tipo === 'premio') {
        premiosPagados += mov.monto;
      } else if (mov.tipo === 'egreso') {
        egresosGastos += mov.monto;
      }
    });

    const baseInic = Number(montoInicial) || 0;
    const efectivoEsperado = baseInic + ventasEfectivo + inyecciones - premiosPagados - egresosGastos;
    const pagoMovilEsperado = ventasPagoMovil;
    const saldoTotalEsperado = efectivoEsperado + pagoMovilEsperado;

    return {
      ventasEfectivo,
      ventasPagoMovil,
      inyecciones,
      premiosPagados,
      egresosGastos,
      efectivoEsperado,
      pagoMovilEsperado,
      saldoTotalEsperado
    };
  }, [movimientos, montoInicial]);

  // Adapted: manejar apertura de caja (llama a /box/open)
  const handleApertura = async (e) => {
    e.preventDefault();
    if (!montoInicial || isNaN(montoInicial)) return alert('Ingrese un monto inicial válido.');
    setLoading(true);

    try {
      const res = await axios.post('/box/open', {
        initial_amount: montoInicial,
        turno
      }, {
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }
      });
      const data = res.data;

      setCajaEstado('open');
      setBoxId(data.id ?? null);
      if (Array.isArray(data.movimientos)) {
        setMovimientos(data.movimientos);
      }
      if (data.initial_amount) setMontoInicial(data.initial_amount);

    } catch (err) {
      alert('No se pudo abrir la caja: ' + (err?.response?.data?.message || err.message || 'Error desconocido'));
    } finally {
      setLoading(false);
    }
  };

  // Adaptación: manejo de cierre de caja según (@CashRegisterController.php líneas 112-167)
  const handleProcesarCierre = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const efecDecl = Number(efectivoDeclarado) || 0;
      const pmDecl = Number(pagoMovilDeclarado) || 0;

      const res = await axios.post('/box/close', {
        declared_cash: efecDecl,
        declared_mobile_payment: pmDecl,
        notes: notaCierre, // <<--- AGREGAR NOTA AL BACKEND
      }, {
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }
      });
      const result = res.data;

      /*
        result fields esperados (por adaptación al CashRegisterController):
        - expected_cash
        - expected_pm
        - declared_cash
        - declared_pm
        - difference_cash
        - difference_pm
        - difference_total
        - movimientos (solo si se quiere refrescar)
        - notes (opcional)
      */

      // Usamos los valores recibidos del backend; nunca recalculamos por frontend
      setResultadoCierre({
        efectivoEsperado: result.expected_cash ?? 0,
        pagoMovilEsperado: result.expected_pm ?? 0,
        efecDecl: result.declared_cash ?? efecDecl,
        pmDecl: result.declared_pm ?? pmDecl,
        difEfectivo: result.difference_cash ?? ((result.declared_cash ?? efecDecl) - (result.expected_cash ?? 0)),
        difPagoMovil: result.difference_pm ?? ((result.declared_pm ?? pmDecl) - (result.expected_pm ?? 0)),
        difTotal: result.difference_total ?? (
          ((result.declared_cash ?? efecDecl) - (result.expected_cash ?? 0)) +
          ((result.declared_pm ?? pmDecl) - (result.expected_pm ?? 0))
        ),
        notes: result.notes ?? notaCierre // incluir nota en resultadoCierre si disponible
      });

      setCajaEstado('closed');
      if (Array.isArray(result.movimientos)) setMovimientos(result.movimientos);

    } catch (err) {
      alert('No se pudo cerrar la caja: ' + (err?.response?.data?.message || err.message || 'Error desconocido'));
    } finally {
      setLoading(false);
    }
  };

  // Guardar movimiento (solo visual local por ahora)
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
      {/* ---------------- VISTA: CAJA CERRADA (APERTURA) ---------------- */}
      {cajaEstado === 'closed' && !resultadoCierre && (
        <div className="max-w-md mx-auto mt-12 bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <div className="bg-[#0f2447] p-6 text-center text-white">
            <Lock className="w-12 h-12 mx-auto mb-2 text-red-400" />
            <h2 className="text-xl font-bold">Caja de Ventas Cerrada</h2>
            <p className="text-xs text-gray-300 mt-1">Debe abrir la caja para habilitar el módulo de apuestas.</p>
          </div>
          <form onSubmit={handleApertura} className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Monto Base Inicial (Fondo en Efectivo)</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-gray-400 font-medium">Bs.</span>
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
              <label className="block text-sm font-semibold text-gray-700 mb-1">Turno de Trabajo</label>
              <select
                value={turno}
                onChange={(e) => setTurno(e.target.value)}
                disabled={loading}
                className="w-full p-2 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0f2447]"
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
              {loading ? 'Abriendo...' : 'Abrir Caja e Iniciar Turno'}
            </button>
          </form>
        </div>
      )}

      {/* ---------------- VISTA: CAJA EN OPERACIÓN (ABIERTA) ---------------- */}
      {cajaEstado === 'open' && (
        <div className="space-y-6">
          {/* Encabezado Principal */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg"><Unlock className="w-6 h-6" /></div>
              <div>
                <h2 className="text-lg font-bold text-[#0f2447]">Control de Caja Activo</h2>
                <p className="text-xs text-gray-500">Operador: Taquilla 1 | Turno: {turno} | Base: {formatBs(montoInicial)}</p>
              </div>
            </div>
            <button
              onClick={() => setCajaEstado('closing')}
              className="mt-3 sm:mt-0 px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg text-sm transition-all"
            >
              Iniciar Cierre de Caja (Arqueo)
            </button>
          </div>

          {/* Grilla Superior: Monitoreo del Sistema */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Efectivo Teórico en Caja</span>
              <h3 className="text-xl font-bold text-slate-900 mt-1">{formatBs(resumenCaja.efectivoEsperado)}</h3>
              <p className="text-[11px] text-gray-400 mt-1">Incluye base inicial + ventas efect. - egresos</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Pago Móvil Digital</span>
              <h3 className="text-xl font-bold text-slate-900 mt-1">{formatBs(resumenCaja.pagoMovilEsperado)}</h3>
              <p className="text-[11px] text-gray-400 mt-1">Ventas totales registradas vía banco</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm bg-gradient-to-br from-blue-50/50 to-white">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Ventas Brutas</span>
              <h3 className="text-xl font-bold text-blue-900 mt-1">{formatBs(resumenCaja.ventasEfectivo + resumenCaja.ventasPagoMovil)}</h3>
              <p className="text-[11px] text-emerald-600 font-medium mt-1">Premios Retirados de Caja: {formatBs(resumenCaja.premiosPagados)}</p>
            </div>
          </div>

          {/* Sección de Movimientos Manuales (Gastos / Ajustes) y Tabla */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Formulario Novedades/Gastos */}
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm h-fit">
              <h4 className="font-bold text-sm text-[#0f2447] mb-3 flex items-center gap-2">
                <Receipt className="w-4 h-4" /> Registrar Ajuste de Caja
              </h4>
              <form onSubmit={handleAgregarMovimiento} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Tipo de Movimiento</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setNuevoMovimiento({...nuevoMovimiento, tipo: 'egreso'})}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-all ${nuevoMovimiento.tipo === 'egreso' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-gray-50 text-gray-600'}`}
                    >
                      Egreso (Gasto/Retiro)
                    </button>
                    <button
                      type="button"
                      onClick={() => setNuevoMovimiento({...nuevoMovimiento, tipo: 'ingreso'})}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-all ${nuevoMovimiento.tipo === 'ingreso' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-gray-50 text-gray-600'}`}
                    >
                      Ingreso (Inyección)
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Concepto / Descripción</label>
                  <input
                    type="text"
                    required
                    disabled={loading}
                    placeholder="Ej: Compra rollo papel fiscal / Ajuste adm"
                    value={nuevoMovimiento.concepto}
                    onChange={(e) => setNuevoMovimiento({...nuevoMovimiento, concepto: e.target.value})}
                    className="w-full p-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#0f2447]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Monto Bs.</label>
                    <input
                      type="number"
                      required
                      disabled={loading}
                      placeholder="0.00"
                      value={nuevoMovimiento.monto}
                      onChange={(e) => setNuevoMovimiento({...nuevoMovimiento, monto: e.target.value})}
                      className="w-full p-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#0f2447]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Método</label>
                    <select
                      value={nuevoMovimiento.metodo}
                      disabled={loading}
                      onChange={(e) => setNuevoMovimiento({...nuevoMovimiento, metodo: e.target.value})}
                      className="w-full p-2 border border-gray-200 rounded-lg bg-white text-sm focus:outline-none"
                    >
                      <option value="Efectivo">Efectivo</option>
                      <option value="Pago Móvil">Pago Móvil</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-2 bg-[#0f2447] hover:bg-[#163363] text-white font-semibold text-xs rounded-lg transition-all disabled:opacity-60"
                >
                  Guardar Transacción
                </button>
              </form>
            </div>

            {/* Lista Auditora de todos los movimientos del turno */}
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm lg:col-span-2">
              <h4 className="font-bold text-sm text-[#0f2447] mb-3">Auditoría de Flujo de Caja Continuo</h4>
              <div className="overflow-x-auto max-h-[280px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-medium uppercase">
                      <th className="p-3">Detalle</th>
                      <th className="p-3">Vía</th>
                      <th className="p-3 text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {movimientos.map((mov) => (
                      <tr key={mov.id} className="hover:bg-gray-50/50">
                        <td className="p-3 font-medium">
                          <div className="flex items-center gap-2">
                            {mov.tipo === 'venta' || mov.tipo === 'ingreso' ? (
                              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            ) : (
                              <ArrowDownLeft className="w-3.5 h-3.5 text-red-500 shrink-0" />
                            )}
                            <span>{mov.concepto}</span>
                          </div>
                        </td>
                        <td className="p-3 text-gray-500">{mov.metodo}</td>
                        <td className={`p-3 text-right font-semibold ${mov.tipo === 'venta' || mov.tipo === 'ingreso' ? 'text-emerald-600' : 'text-red-600'}`}>
                          {mov.tipo === 'venta' || mov.tipo === 'ingreso' ? '+' : '-'}{formatBs(mov.monto)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- VISTA: CIERRE / ARQUEO CIEGO ---------------- */}
      {cajaEstado === 'closing' && (
        <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <div className="bg-[#0f2447] p-5 text-white flex items-center justify-between">
            <div>
              <h3 className="font-bold text-lg">Proceso de Arqueo Ciego</h3>
              <p className="text-xs text-gray-300">Declare el dinero físico / digital real antes de emitir diferencias.</p>
            </div>
            <span className="px-3 py-1 bg-yellow-500/20 text-yellow-300 text-xs font-bold rounded-full border border-yellow-500/30">Auditoría Final</span>
          </div>

          <form onSubmit={handleProcesarCierre} className="p-6 space-y-6">
            <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-lg text-amber-800 text-xs flex gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p><strong>Nota de Seguridad:</strong> El operador debe contar de forma exacta la cantidad de dinero físico en taquilla y los reportes conciliados en su cuenta de pago móvil. El sistema cruzará la información con el histórico digital.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Total Efectivo en Físico (Billetes)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400 font-medium text-sm">Bs.</span>
                  <input
                    type="number"
                    required
                    disabled={loading}
                    placeholder="0.00"
                    value={efectivoDeclarado}
                    onChange={(e) => setEfectivoDeclarado(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2447]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Total Conciliado en Pago Móvil</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400 font-medium text-sm">Bs.</span>
                  <input
                    type="number"
                    required
                    disabled={loading}
                    placeholder="0.00"
                    value={pagoMovilDeclarado}
                    onChange={(e) => setPagoMovilDeclarado(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f2447]"
                  />
                </div>
              </div>
            </div>

            {/* Campo para Nota/Cierre */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Nota para el cierre (opcional)</label>
              <textarea
                rows={2}
                disabled={loading}
                placeholder="Anote comentarios, novedades o diferencias relevantes en este cierre"
                value={notaCierre}
                onChange={e => setNotaCierre(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0f2447] resize-none"
                maxLength={250}
              />
              <div className="text-xs text-gray-400 text-right mt-1">{notaCierre.length}/250</div>
            </div>

            <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setCajaEstado('open')}
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 bg-gray-100 rounded-lg transition-all disabled:opacity-60"
              >
                Volver a la Caja
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 text-sm font-bold bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all shadow-sm disabled:opacity-60"
              >
                {loading ? 'Procesando...' : 'Procesar y Guardar Cierre'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ---------------- REPORTE RESULTANTE POST-CIERRE ---------------- */}
      {resultadoCierre && cajaEstado === 'closed' && (
        <div className="max-w-xl mx-auto bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
            <div>
              <h3 className="font-bold text-base text-[#0f2447]">Resultados del Arqueo Guardados</h3>
              <p className="text-xs text-gray-400">Comprobante de auditoría de cierre de turno</p>
            </div>
            {resultadoCierre.difTotal === 0 ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-500" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-amber-500" />
            )}
          </div>

          <div className="p-6 space-y-4 text-sm">
            <div className="space-y-2">
              <div className="flex justify-between border-b border-gray-100 pb-1.5">
                <span className="text-gray-500">Efectivo (Esperado vs Declarado):</span>
                <span className="font-medium">{formatBs(resultadoCierre.efectivoEsperado)} / {formatBs(resultadoCierre.efecDecl)}</span>
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-1.5">
                <span className="text-gray-500">Pago Móvil (Esperado vs Declarado):</span>
                <span className="font-medium">{formatBs(resultadoCierre.pagoMovilEsperado)} / {formatBs(resultadoCierre.pmDecl)}</span>
              </div>
            </div>

            <div className={`p-4 rounded-xl font-bold flex justify-between items-center ${
              resultadoCierre.difTotal === 0 ? 'bg-emerald-50 text-emerald-800' :
              resultadoCierre.difTotal > 0 ? 'bg-blue-50 text-blue-800' : 'bg-red-50 text-red-800'
            }`}>
              <span>Estado Final:</span>
              <span>
                {resultadoCierre.difTotal === 0 && "CAJA CUADRADA"}
                {resultadoCierre.difTotal > 0 && `SOBRANTE (+${formatBs(resultadoCierre.difTotal)})`}
                {resultadoCierre.difTotal < 0 && `FALTANTE (${formatBs(resultadoCierre.difTotal)})`}
              </span>
            </div>

            {/* Mostrar nota del cierre si existe */}
            {(resultadoCierre.notes && resultadoCierre.notes.trim() !== '') && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-gray-700 text-xs whitespace-pre-line">
                <span className="font-semibold text-[#0f2447]">Nota del Cierre:&nbsp;</span>
                <span>{resultadoCierre.notes}</span>
              </div>
            )}

            <button
              onClick={() => {
                setResultadoCierre(null);
                setMontoInicial('');
                setMovimientos([
                  { id: 1, tipo: 'venta', concepto: 'Venta de Ticket tkt-2158620', monto: 47500, metodo: 'Efectivo' }
                ]);
                setBoxId(null);
                setNotaCierre('');
              }}
              className="w-full py-2 bg-gray-900 hover:bg-black text-white font-semibold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all mt-2"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Preparar para Nueva Apertura
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
