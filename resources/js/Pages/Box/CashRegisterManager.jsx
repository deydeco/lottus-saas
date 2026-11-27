import React, { useMemo, useState } from "react";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Head } from "@inertiajs/react";
import {
  Wallet,
  ShieldCheck,
  UserCheck,
  Calculator,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Printer,
  Filter,
  Eye,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
} from "lucide-react";

const EXCHANGE_RATES = {
  date: "25/11/2026",
  usd: 922.5637,
  eur: 1012.21844036,
  source: "Banco Central de Venezuela",
};

const INITIAL_SHIFTS = [
  {
    id: "SHIFT-104",
    operatorName: "Operador - Dey",
    operatorUser: "deydeco2@gmail.com",
    openedAt: "25/11/2026 07:30 AM",
    status: "abierta", // "abierta" | "pendiente_aprobacion" | "cerrada"
    rateUsd: EXCHANGE_RATES.usd,
    breakdownByMode: {
      animalitos: {
        sales: 48500,
        payouts: 16200,
        simpleSales: 31000,
        combinedSales: 17500,
        cancelledCount: 1,
        cancelledAmount: 1500,
      },
      triples: {
        sales: 32400,
        payouts: 11800,
        simpleSales: 22400,
        combinedSales: 10000,
        cancelledCount: 2,
        cancelledAmount: 2800,
      },
    },
    paymentMethods: {
      efectivo: { in: 34200, out: 14500 },
      pagoMovil: { in: 36700, out: 11000 },
      puntoTransferencia: { in: 10000, out: 2500 },
    },
    declaredCash: 19700,
    declaredDigital: 36200,
    observation: "",
    transactions: [
      {
        id: "TKT-88412",
        time: "08:15 AM",
        mode: "Animalitos",
        betType: "Simple",
        method: "Efectivo",
        amount: 4500,
        status: "Emitido",
      },
      {
        id: "TKT-88419",
        time: "09:02 AM",
        mode: "Triples",
        betType: "Combinada",
        method: "Pago Móvil",
        amount: 8200,
        status: "Emitido",
      },
      {
        id: "TKT-88425",
        time: "09:44 AM",
        mode: "Triples",
        betType: "Simple",
        method: "Efectivo",
        amount: 2800,
        status: "Anulado (Sorteo inactivo)",
      },
      {
        id: "TKT-88431",
        time: "10:18 AM",
        mode: "Animalitos",
        betType: "Combinada",
        method: "Punto / Transf.",
        amount: 6500,
        status: "Premio pagado (-4200)",
      },
    ],
  },
  {
    id: "SHIFT-103",
    operatorName: "Genesis Osorio",
    operatorUser: "genesita",
    openedAt: "25/11/2026 07:00 AM",
    status: "pendiente_aprobacion",
    rateUsd: EXCHANGE_RATES.usd,
    breakdownByMode: {
      animalitos: {
        sales: 54000,
        payouts: 21000,
        simpleSales: 36000,
        combinedSales: 18000,
        cancelledCount: 0,
        cancelledAmount: 0,
      },
      triples: {
        sales: 26000,
        payouts: 9000,
        simpleSales: 18000,
        combinedSales: 8000,
        cancelledCount: 1,
        cancelledAmount: 1200,
      },
    },
    paymentMethods: {
      efectivo: { in: 38000, out: 17000 },
      pagoMovil: { in: 32000, out: 9500 },
      puntoTransferencia: { in: 10000, out: 3500 },
    },
    declaredCash: 20400,
    declaredDigital: 29000,
    observation: "Faltante de Bs. 600 reportado al cerrar turno matutino.",
    transactions: [
      {
        id: "TKT-88301",
        time: "07:40 AM",
        mode: "Animalitos",
        betType: "Simple",
        method: "Efectivo",
        amount: 7000,
        status: "Emitido",
      },
      {
        id: "TKT-88318",
        time: "08:55 AM",
        mode: "Triples",
        betType: "Simple",
        method: "Pago Móvil",
        amount: 5500,
        status: "Emitido",
      },
    ],
  },
  {
    id: "SHIFT-102",
    operatorName: "Operador - Dey",
    operatorUser: "deydeco2@gmail.com",
    openedAt: "24/11/2026 01:00 PM",
    status: "cerrada",
    rateUsd: 918.12,
    breakdownByMode: {
      animalitos: {
        sales: 41000,
        payouts: 12000,
        simpleSales: 27000,
        combinedSales: 14000,
        cancelledCount: 0,
        cancelledAmount: 0,
      },
      triples: {
        sales: 29000,
        payouts: 10000,
        simpleSales: 21000,
        combinedSales: 8000,
        cancelledCount: 0,
        cancelledAmount: 0,
      },
    },
    paymentMethods: {
      efectivo: { in: 30000, out: 12000 },
      pagoMovil: { in: 30000, out: 8000 },
      puntoTransferencia: { in: 10000, out: 2000 },
    },
    declaredCash: 18000,
    declaredDigital: 30000,
    observation: "Cuadre exacto verificado por administración.",
    transactions: [
      {
        id: "TKT-88110",
        time: "02:10 PM",
        mode: "Animalitos",
        betType: "Combinada",
        method: "Pago Móvil",
        amount: 9000,
        status: "Emitido",
      },
    ],
  },
];

function formatBs(amount) {
  return `Bs. ${Number(amount || 0).toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatUsd(amountBs, rate = EXCHANGE_RATES.usd) {
  const usd = Number(amountBs || 0) / (rate || 1);
  return `$${usd.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function computeShiftMetrics(shift) {
  const ani = shift.breakdownByMode.animalitos;
  const tri = shift.breakdownByMode.triples;

  const grossSales = ani.sales + tri.sales;
  const totalPayouts = ani.payouts + tri.payouts;
  const netBalance = grossSales - totalPayouts;
  const cancelledTotal = ani.cancelledAmount + tri.cancelledAmount;
  const cancelledCount = ani.cancelledCount + tri.cancelledCount;

  const expectedCash =
    shift.paymentMethods.efectivo.in - shift.paymentMethods.efectivo.out;
  const expectedDigital =
    shift.paymentMethods.pagoMovil.in -
    shift.paymentMethods.pagoMovil.out +
    (shift.paymentMethods.puntoTransferencia.in -
      shift.paymentMethods.puntoTransferencia.out);

  const expectedTotal = expectedCash + expectedDigital;
  const declaredTotal =
    Number(shift.declaredCash || 0) + Number(shift.declaredDigital || 0);
  const difference = declaredTotal - expectedTotal; // > 0 sobrante, < 0 faltante

  return {
    grossSales,
    totalPayouts,
    netBalance,
    cancelledTotal,
    cancelledCount,
    expectedCash,
    expectedDigital,
    expectedTotal,
    declaredTotal,
    difference,
  };
}

export default function CashRegisterManager() {
  const [viewerRole, setViewerRole] = useState("operador"); // "operador" | "admin"
  const [shifts, setShifts] = useState(INITIAL_SHIFTS);
  const [selectedShiftId, setSelectedShiftId] = useState("SHIFT-104");

  // Controles de arqueo en turno seleccionado
  const [cashInput, setCashInput] = useState(String(INITIAL_SHIFTS[0].declaredCash));
  const [digitalInput, setDigitalInput] = useState(
    String(INITIAL_SHIFTS[0].declaredDigital)
  );
  const [observationInput, setObservationInput] = useState(
    INITIAL_SHIFTS[0].observation
  );
  const [formError, setFormError] = useState("");
  const [receiptModalShift, setReceiptModalShift] = useState(null);

  // Filtros para vista de administrador
  const [operatorFilter, setOperatorFilter] = useState("todos");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [onlyDifferences, setOnlyDifferences] = useState(false);

  const activeShift = useMemo(
    () => shifts.find((s) => s.id === selectedShiftId) || shifts[0],
    [shifts, selectedShiftId]
  );

  const selectShift = (shift) => {
    setSelectedShiftId(shift.id);
    setCashInput(String(shift.declaredCash));
    setDigitalInput(String(shift.declaredDigital));
    setObservationInput(shift.observation || "");
    setFormError("");
  };

  const liveShiftPreview = useMemo(() => {
    return {
      ...activeShift,
      declaredCash: Number(cashInput) || 0,
      declaredDigital: Number(digitalInput) || 0,
      observation: observationInput,
    };
  }, [activeShift, cashInput, digitalInput, observationInput]);

  const metrics = useMemo(
    () => computeShiftMetrics(liveShiftPreview),
    [liveShiftPreview]
  );

  const filteredAdminShifts = useMemo(() => {
    return shifts.filter((shift) => {
      const matchOp =
        operatorFilter === "todos" || shift.operatorName === operatorFilter;
      const matchStatus =
        statusFilter === "todos" || shift.status === statusFilter;
      const m = computeShiftMetrics(shift);
      const matchDiff = !onlyDifferences || Math.abs(m.difference) > 0.01;
      return matchOp && matchStatus && matchDiff;
    });
  }, [shifts, operatorFilter, statusFilter, onlyDifferences]);

  const adminTotals = useMemo(() => {
    return filteredAdminShifts.reduce(
      (acc, s) => {
        const m = computeShiftMetrics(s);
        acc.sales += m.grossSales;
        acc.payouts += m.totalPayouts;
        acc.balance += m.netBalance;
        acc.diff += m.difference;
        return acc;
      },
      { sales: 0, payouts: 0, balance: 0, diff: 0 }
    );
  }, [filteredAdminShifts]);

  const handleSubmitCashCount = (e) => {
    e.preventDefault();
    const hasDiff = Math.abs(metrics.difference) > 0.01;

    if (hasDiff && !observationInput.trim()) {
      setFormError(
        "Se detectó una diferencia entre el conteo declarado y el saldo esperado. Debes registrar una observación obligatoria."
      );
      return;
    }

    setFormError("");
    const nextStatus =
      viewerRole === "admin" ? "cerrada" : "pendiente_aprobacion";

    setShifts((prev) =>
      prev.map((s) =>
        s.id === activeShift.id
          ? {
              ...s,
              declaredCash: Number(cashInput) || 0,
              declaredDigital: Number(digitalInput) || 0,
              observation: observationInput.trim(),
              status: nextStatus,
            }
          : s
      )
    );
  };

  const handleApproveShift = (shiftId) => {
    setShifts((prev) =>
      prev.map((s) => (s.id === shiftId ? { ...s, status: "cerrada" } : s))
    );
  };

  const handleExportCsv = (shift) => {
    const m = computeShiftMetrics(shift);
    const lines = [
      ["Turno", shift.id],
      ["Operador", shift.operatorName],
      ["Estado", shift.status],
      ["Tasa USD (BCV)", shift.rateUsd],
      ["Ventas Brutas (Bs)", m.grossSales],
      ["Premios Pagados (Bs)", m.totalPayouts],
      ["Balance Neto (Bs)", m.netBalance],
      ["Efectivo Esperado (Bs)", m.expectedCash],
      ["Efectivo Declarado (Bs)", shift.declaredCash],
      ["Digital Esperado (Bs)", m.expectedDigital],
      ["Digital Declarado (Bs)", shift.declaredDigital],
      ["Diferencia (Bs)", m.difference],
      ["Observación", `"${(shift.observation || "").replace(/"/g, '""')}"`],
      [],
      ["Ticket", "Hora", "Modalidad", "Tipo", "Método", "Monto (Bs)", "Estado"],
      ...shift.transactions.map((t) => [
        t.id,
        t.time,
        t.mode,
        t.betType,
        t.method,
        t.amount,
        `"${t.status}"`,
      ]),
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      lines.map((row) => row.join(";")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `arqueo_${shift.id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusBadge = (status) => {
    if (status === "cerrada") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Cerrada / Auditada
        </span>
      );
    }
    if (status === "pendiente_aprobacion") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3.5 h-3.5" />
          Pendiente de aprobación
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
        <Wallet className="w-3.5 h-3.5" />
        Caja Abierta
      </span>
    );
  };

  const uniqueOperators = Array.from(
    new Set(shifts.map((s) => s.operatorName))
  );

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800"></h2>
      }
      bgImage="banner_selva_right_animals"
    >
      <Head title="Gestión de Caja y Arqueo" />

      <div className="min-h-screen bg-[#f4f6fa] text-slate-800 pb-14">
        {/* Cabecera */}
        <div className="bg-[#0f2454] text-white py-9 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <span className="inline-block text-xs font-semibold uppercase tracking-wider bg-white/10 text-blue-200 px-3 py-1 rounded-full mb-2">
                Simulador Operativo • Lottus Bets
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Gestión de Caja y Arqueo de Operadores
              </h1>
              <p className="text-sm text-blue-100/85 mt-1">
                Control detallado de ventas, premios, cancelaciones, métodos de
                pago y conciliación de cierre.
              </p>
            </div>

            {/* Simulador de rol para probar ambas experiencias */}
            <div className="flex items-center gap-2 bg-white/10 p-1.5 rounded-xl self-start">
              <button
                type="button"
                onClick={() => setViewerRole("operador")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                  viewerRole === "operador"
                    ? "bg-white text-[#0f2454] shadow-xs"
                    : "text-blue-100 hover:bg-white/10"
                }`}
              >
                <UserCheck className="w-4 h-4" />
                Vista Operador
              </button>
              <button
                type="button"
                onClick={() => setViewerRole("admin")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                  viewerRole === "admin"
                    ? "bg-white text-[#0f2454] shadow-xs"
                    : "text-blue-100 hover:bg-white/10"
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                Vista Administrador
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-7 space-y-6">
          {/* Selector de turno activo y acciones rápidas */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold uppercase text-slate-500">
                Turno seleccionado:
              </span>
              {shifts.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectShift(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    selectedShiftId === s.id
                      ? "bg-[#0f2454] text-white border-[#0f2454]"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {s.id} · {s.operatorName}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {renderStatusBadge(activeShift.status)}
              <button
                type="button"
                onClick={() => handleExportCsv(liveShiftPreview)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Exportar Excel/CSV
              </button>
              <button
                type="button"
                onClick={() => setReceiptModalShift(liveShiftPreview)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200"
              >
                <Printer className="w-4 h-4" />
                Comprobante Cierre
              </button>
            </div>
          </div>

          {/* KPIs principales con equivalencia multimoneda */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
                <span>Ventas Brutas</span>
                <ArrowUpRight className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-xl font-bold text-slate-900 mt-1.5">
                {formatBs(metrics.grossSales)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Ref. USD: {formatUsd(metrics.grossSales, activeShift.rateUsd)}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
                <span>Premios Pagados</span>
                <ArrowDownRight className="w-4 h-4 text-rose-600" />
              </div>
              <div className="text-xl font-bold text-slate-900 mt-1.5">
                {formatBs(metrics.totalPayouts)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Ref. USD: {formatUsd(metrics.totalPayouts, activeShift.rateUsd)}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500 uppercase">
                Balance Neto
              </div>
              <div className="text-xl font-bold text-[#0f2454] mt-1.5">
                {formatBs(metrics.netBalance)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Ref. USD: {formatUsd(metrics.netBalance, activeShift.rateUsd)}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs font-semibold text-slate-500 uppercase">
                Anulaciones (Sorteo inactivo)
              </div>
              <div className="text-xl font-bold text-amber-700 mt-1.5">
                {metrics.cancelledCount}{" "}
                <span className="text-sm font-semibold">
                  ({formatBs(metrics.cancelledTotal)})
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-1">
                No computan en venta neta
              </div>
            </div>
          </div>

          {/* Desglose por Modalidad + Métodos de Pago */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Modalidad y Tipo de Jugada */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <h2 className="text-base font-bold text-slate-800">
                Desglose por Modalidad y Tipo de Jugada
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
                  <div className="text-xs font-bold uppercase text-[#0f2454]">
                    Animalitos
                  </div>
                  <div className="text-lg font-bold text-slate-900 mt-1">
                    {formatBs(activeShift.breakdownByMode.animalitos.sales)}
                  </div>
                  <div className="text-xs text-slate-600 mt-1.5 space-y-0.5">
                    <div>
                      Simple:{" "}
                      <strong>
                        {formatBs(
                          activeShift.breakdownByMode.animalitos.simpleSales
                        )}
                      </strong>
                    </div>
                    <div>
                      Combinada:{" "}
                      <strong>
                        {formatBs(
                          activeShift.breakdownByMode.animalitos.combinedSales
                        )}
                      </strong>
                    </div>
                    <div>
                      Premios:{" "}
                      <strong>
                        {formatBs(activeShift.breakdownByMode.animalitos.payouts)}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
                  <div className="text-xs font-bold uppercase text-indigo-700">
                    Triples / Loterías
                  </div>
                  <div className="text-lg font-bold text-slate-900 mt-1">
                    {formatBs(activeShift.breakdownByMode.triples.sales)}
                  </div>
                  <div className="text-xs text-slate-600 mt-1.5 space-y-0.5">
                    <div>
                      Simple:{" "}
                      <strong>
                        {formatBs(
                          activeShift.breakdownByMode.triples.simpleSales
                        )}
                      </strong>
                    </div>
                    <div>
                      Combinada:{" "}
                      <strong>
                        {formatBs(
                          activeShift.breakdownByMode.triples.combinedSales
                        )}
                      </strong>
                    </div>
                    <div>
                      Premios:{" "}
                      <strong>
                        {formatBs(activeShift.breakdownByMode.triples.payouts)}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Métodos de Pago */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <h2 className="text-base font-bold text-slate-800">
                Flujo por Método de Pago (Ingresos vs. Pagos)
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase">
                      <th className="py-2">Método</th>
                      <th className="py-2 text-right">Ingresos</th>
                      <th className="py-2 text-right">Salidas/Premios</th>
                      <th className="py-2 text-right">Neto Esperado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-2.5 font-semibold text-slate-800">
                        Efectivo
                      </td>
                      <td className="py-2.5 text-right text-emerald-700">
                        {formatBs(activeShift.paymentMethods.efectivo.in)}
                      </td>
                      <td className="py-2.5 text-right text-rose-600">
                        {formatBs(activeShift.paymentMethods.efectivo.out)}
                      </td>
                      <td className="py-2.5 text-right font-bold text-slate-900">
                        {formatBs(metrics.expectedCash)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-semibold text-slate-800">
                        Pago Móvil
                      </td>
                      <td className="py-2.5 text-right text-emerald-700">
                        {formatBs(activeShift.paymentMethods.pagoMovil.in)}
                      </td>
                      <td className="py-2.5 text-right text-rose-600">
                        {formatBs(activeShift.paymentMethods.pagoMovil.out)}
                      </td>
                      <td className="py-2.5 text-right font-bold text-slate-900">
                        {formatBs(
                          activeShift.paymentMethods.pagoMovil.in -
                            activeShift.paymentMethods.pagoMovil.out
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-semibold text-slate-800">
                        Punto / Transferencia
                      </td>
                      <td className="py-2.5 text-right text-emerald-700">
                        {formatBs(
                          activeShift.paymentMethods.puntoTransferencia.in
                        )}
                      </td>
                      <td className="py-2.5 text-right text-rose-600">
                        {formatBs(
                          activeShift.paymentMethods.puntoTransferencia.out
                        )}
                      </td>
                      <td className="py-2.5 text-right font-bold text-slate-900">
                        {formatBs(
                          activeShift.paymentMethods.puntoTransferencia.in -
                            activeShift.paymentMethods.puntoTransferencia.out
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Simulador de Arqueo y Cierre */}
          <form
            onSubmit={handleSubmitCashCount}
            className="bg-white rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#0f2454]" />
                <h2 className="text-base font-bold text-slate-800">
                  Arqueo y Conciliación de Cierre ({activeShift.id})
                </h2>
              </div>
              <span className="text-xs text-slate-500">
                Tasa de referencia: <strong>{activeShift.rateUsd} Bs/USD</strong>{" "}
                ({EXCHANGE_RATES.source})
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Efectivo Declarado (Bs.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Esperado sistema: <strong>{formatBs(metrics.expectedCash)}</strong>
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Conciliado Digital / Pago Móvil / Punto (Bs.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={digitalInput}
                  onChange={(e) => setDigitalInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Esperado sistema:{" "}
                  <strong>{formatBs(metrics.expectedDigital)}</strong>
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 flex flex-col justify-between">
                <span className="text-xs font-bold uppercase text-[#0f2454]">
                  Resultado de Diferencia
                </span>
                {Math.abs(metrics.difference) < 0.01 ? (
                  <div className="text-base font-bold text-emerald-700 mt-1">
                    Cuadre exacto (Bs. 0,00)
                  </div>
                ) : metrics.difference > 0 ? (
                  <div className="text-base font-bold text-amber-700 mt-1">
                    Sobrante: +{formatBs(metrics.difference)}
                  </div>
                ) : (
                  <div className="text-base font-bold text-rose-700 mt-1">
                    Faltante: {formatBs(metrics.difference)}
                  </div>
                )}
                <span className="text-[11px] text-slate-600 mt-1">
                  Total declarado: <strong>{formatBs(metrics.declaredTotal)}</strong>{" "}
                  vs. Esperado: <strong>{formatBs(metrics.expectedTotal)}</strong>
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Observación del Arqueo{" "}
                {Math.abs(metrics.difference) > 0.01 && (
                  <span className="text-rose-600">
                    (Obligatoria por diferencia detectada)
                  </span>
                )}
              </label>
              <textarea
                rows={2}
                value={observationInput}
                onChange={(e) => setObservationInput(e.target.value)}
                placeholder="Registra notas sobre billetes pendientes, pagos móviles por confirmar o motivos de descuadre..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {formError && (
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="submit"
                className="px-4 py-2.5 rounded-lg bg-[#0f2454] text-white text-xs font-semibold hover:bg-[#173578] transition"
              >
                {viewerRole === "admin"
                  ? "Confirmar y Auditar Cierre"
                  : "Enviar Arqueo para Aprobación"}
              </button>
            </div>
          </form>

          {/* Movimientos recientes del turno */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-base font-bold text-slate-800 mb-3">
              Detalle de Movimientos del Turno ({activeShift.id})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase">
                    <th className="py-2">Ticket</th>
                    <th className="py-2">Hora</th>
                    <th className="py-2">Modalidad</th>
                    <th className="py-2">Tipo</th>
                    <th className="py-2">Método</th>
                    <th className="py-2 text-right">Monto</th>
                    <th className="py-2">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeShift.transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 font-mono font-semibold text-slate-800">
                        {tx.id}
                      </td>
                      <td className="py-2.5 text-slate-600">{tx.time}</td>
                      <td className="py-2.5 text-slate-700">{tx.mode}</td>
                      <td className="py-2.5 text-slate-700">{tx.betType}</td>
                      <td className="py-2.5 text-slate-700">{tx.method}</td>
                      <td className="py-2.5 text-right font-semibold text-slate-900">
                        {formatBs(tx.amount)}
                      </td>
                      <td className="py-2.5 text-slate-700">{tx.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Consolidado y Auditoría para Administrador */}
          {viewerRole === "admin" && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-[#0f2454]" />
                  <h2 className="text-base font-bold text-slate-800">
                    Auditoría Consolidada de Turnos por Operador
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={operatorFilter}
                    onChange={(e) => setOperatorFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white text-slate-700"
                  >
                    <option value="todos">Todos los operadores</option>
                    {uniqueOperators.map((op) => (
                      <option key={op} value={op}>
                        {op}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white text-slate-700"
                  >
                    <option value="todos">Todos los estados</option>
                    <option value="abierta">Caja Abierta</option>
                    <option value="pendiente_aprobacion">
                      Pendiente de aprobación
                    </option>
                    <option value="cerrada">Cerrada / Auditada</option>
                  </select>

                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyDifferences}
                      onChange={(e) => setOnlyDifferences(e.target.checked)}
                    />
                    <span>Solo diferencias</span>
                  </label>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase">
                      <th className="py-2">Turno</th>
                      <th className="py-2">Operador</th>
                      <th className="py-2 text-right">Ventas</th>
                      <th className="py-2 text-right">Premios</th>
                      <th className="py-2 text-right">Balance</th>
                      <th className="py-2 text-right">Diferencia</th>
                      <th className="py-2">Estado</th>
                      <th className="py-2 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAdminShifts.map((s) => {
                      const m = computeShiftMetrics(s);
                      return (
                        <tr key={s.id}>
                          <td className="py-2.5 font-semibold text-slate-900">
                            {s.id}
                          </td>
                          <td className="py-2.5 text-slate-700">
                            {s.operatorName}
                          </td>
                          <td className="py-2.5 text-right text-slate-800">
                            {formatBs(m.grossSales)}
                          </td>
                          <td className="py-2.5 text-right text-slate-800">
                            {formatBs(m.totalPayouts)}
                          </td>
                          <td className="py-2.5 text-right font-semibold text-slate-900">
                            {formatBs(m.netBalance)}
                          </td>
                          <td
                            className={`py-2.5 text-right font-bold ${
                              Math.abs(m.difference) < 0.01
                                ? "text-emerald-700"
                                : m.difference > 0
                                ? "text-amber-700"
                                : "text-rose-700"
                            }`}
                          >
                            {formatBs(m.difference)}
                          </td>
                          <td className="py-2.5">{renderStatusBadge(s.status)}</td>
                          <td className="py-2.5 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => selectShift(s)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 text-slate-700 hover:bg-slate-200 font-medium"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Ver
                            </button>
                            {s.status === "pendiente_aprobacion" && (
                              <button
                                type="button"
                                onClick={() => handleApproveShift(s.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 font-medium"
                              >
                                Aprobar
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-900">
                      <td className="py-2.5 px-2" colSpan={2}>
                        Total filtrado ({filteredAdminShifts.length} turnos)
                      </td>
                      <td className="py-2.5 text-right">
                        {formatBs(adminTotals.sales)}
                      </td>
                      <td className="py-2.5 text-right">
                        {formatBs(adminTotals.payouts)}
                      </td>
                      <td className="py-2.5 text-right">
                        {formatBs(adminTotals.balance)}
                      </td>
                      <td className="py-2.5 text-right">
                        {formatBs(adminTotals.diff)}
                      </td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal de comprobante imprimible de cierre */}
        {receiptModalShift && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Comprobante de Cierre de Caja
                  </h3>
                  <p className="text-xs text-slate-500">
                    Turno {receiptModalShift.id} · {receiptModalShift.operatorName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptModalShift(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {(() => {
                const rm = computeShiftMetrics(receiptModalShift);
                return (
                  <div className="space-y-2 text-xs text-slate-700 font-mono bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div className="flex justify-between">
                      <span>VENTAS BRUTAS:</span>
                      <strong>{formatBs(rm.grossSales)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>PREMIOS PAGADOS:</span>
                      <strong>{formatBs(rm.totalPayouts)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>BALANCE NETO:</span>
                      <strong>{formatBs(rm.netBalance)}</strong>
                    </div>
                    <div className="border-t border-dashed border-slate-300 my-2" />
                    <div className="flex justify-between">
                      <span>EFECTIVO ESPERADO:</span>
                      <span>{formatBs(rm.expectedCash)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>EFECTIVO DECLARADO:</span>
                      <span>{formatBs(receiptModalShift.declaredCash)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>DIGITAL DECLARADO:</span>
                      <span>{formatBs(receiptModalShift.declaredDigital)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-slate-900 pt-1">
                      <span>DIFERENCIA:</span>
                      <span>{formatBs(rm.difference)}</span>
                    </div>
                    {receiptModalShift.observation && (
                      <div className="pt-2 text-[11px] text-slate-600 border-t border-dashed border-slate-300">
                        OBS: {receiptModalShift.observation}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f2454] text-white text-xs font-semibold hover:bg-[#173578]"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AuthenticatedLayout>
  );
}
