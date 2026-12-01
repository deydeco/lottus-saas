import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Head, usePage } from "@inertiajs/react";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { formatAmount, formatDateTime } from "@/Utils/Formats";
import { useTranslation } from "@/TranslationContext";
import { handlePrintDirectSimple } from '@/Utils/PrintTicket';
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  Filter,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Printer,
  RefreshCw,
  ShieldCheck,
  Unlock,
  UserCheck,
  Wallet,
  X,
} from "lucide-react";

const DEFAULT_USD_RATE = 922.5637;

function normalizeMovementType(mov) {
  const raw = (mov?.type || mov?.tipo || "").toLowerCase();
  if (raw === "sale" || raw === "ingreso") return "sale";
  if (raw === "payout" || raw === "premio") return "payout";
  if (raw === "canceled" || raw === "anulado") return "canceled";
  if (raw === "egreso") return "egreso";
  return "other";
}

function computeShiftMetrics(shift, movements = []) {
  const hasMovements = Array.isArray(movements) && movements.length > 0;

  let grossSales = Number(shift?.summary?.gross_sales ?? 0);
  let totalPayouts = Number(shift?.summary?.total_payouts ?? 0);
  let cancelledTotal = Number(shift?.summary?.canceled_amount ?? 0);
  let cancelledCount = Number(shift?.summary?.canceled_count ?? 0);

  let salesCash = Number(shift?.summary?.sales_cash ?? 0);
  let payoutsCash = Number(shift?.summary?.payouts_cash ?? 0);
  let salesDigital = Number(
    shift?.summary?.sales_mobile_payment ?? shift?.summary?.sales_digital ?? 0
  );
  let payoutsDigital = Number(
    shift?.summary?.payouts_mobile_payment ?? shift?.summary?.payouts_digital ?? 0
  );

  if (hasMovements) {
    grossSales = 0;
    totalPayouts = 0;
    cancelledTotal = 0;
    cancelledCount = 0;
    salesCash = 0;
    payoutsCash = 0;
    salesDigital = 0;
    payoutsDigital = 0;

    movements.forEach((mov) => {
      const kind = normalizeMovementType(mov);
      const amt = Number(mov.amount ?? mov.monto ?? 0);
      const method = (mov.payment_method || mov.metodo || "").toLowerCase();
      const isCash = method === "cash" || method === "efectivo";
      const isDigital =
        method === "mobile_payment" ||
        method === "pago movil" ||
        method === "pago móvil" ||
        method === "transfer" ||
        method === "punto";

      if (kind === "sale") {
        grossSales += amt;
        if (isCash) salesCash += amt;
        if (isDigital) salesDigital += amt;
      } else if (kind === "payout" || kind === "egreso") {
        totalPayouts += amt;
        if (isCash) payoutsCash += amt;
        if (isDigital) payoutsDigital += amt;
      } else if (kind === "canceled") {
        cancelledTotal += amt;
        cancelledCount += 1;
      }
    });
  }

  const openingBalance = Number(shift?.opening_balance ?? shift?.initial_amount ?? 0);
  const netBalance = grossSales - totalPayouts;
  const expectedCash = openingBalance + salesCash - payoutsCash;
  const expectedDigital = salesDigital - payoutsDigital;
  const expectedTotal = expectedCash + expectedDigital;

  const declaredCash = Number(shift?.declared_cash ?? 0);
  const declaredDigital = Number(
    shift?.declared_mobile_payment ?? shift?.declared_digital ?? 0
  );
  const declaredTotal = declaredCash + declaredDigital;
  const difference = declaredTotal - expectedTotal;

  return {
    openingBalance,
    grossSales,
    totalPayouts,
    netBalance,
    cancelledTotal,
    cancelledCount,
    salesCash,
    payoutsCash,
    salesDigital,
    payoutsDigital,
    expectedCash,
    expectedDigital,
    expectedTotal,
    declaredCash,
    declaredDigital,
    declaredTotal,
    difference,
  };
}

export default function CashRegisterManager({
  initialRole = "operador",
  usdRate = DEFAULT_USD_RATE,
  onClose,
}) {
  const { t, language } = useTranslation();
  const user = usePage().props.auth.user;
  const [viewerRole, setViewerRole] = useState(initialRole); // "operador" | "admin"
  const [activeTab, setActiveTab] = useState("resumen"); // "resumen" | "arqueo" | "movimientos"
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Estado de caja y operadores
  const [boxId, setBoxId] = useState(null);
  const [boxStatus, setBoxStatus] = useState("closed"); // "open" | "closed" | "pending_approval"
  const [activeOperator, setActiveOperator] = useState(null);
  const [operators, setOperators] = useState([]);
  const [selectedOperatorId, setSelectedOperatorId] = useState("");
  const [operatorUsername, setOperatorUsername] = useState("");
  const [operatorPassword, setOperatorPassword] = useState("");
  const [openingBalance, setOpeningBalance] = useState("");
  const [shiftTurn, setShiftTurn] = useState("Morning");
  const [openNotes, setOpenNotes] = useState("");

  // Movimientos y resumen del turno
  const [shiftSummary, setShiftSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [transactionsMessage, setTransactionsMessage] = useState("");

  // Arqueo y cierre
  const [declaredCash, setDeclaredCash] = useState("");
  const [declaredDigital, setDeclaredDigital] = useState("");
  const [closingNotes, setClosingNotes] = useState("");
  const [closingResult, setClosingResult] = useState(null);
  const [receiptShift, setReceiptShift] = useState(null);

  // Auditoría admin
  const [adminShifts, setAdminShifts] = useState([]);
  const [selectedAuditShiftId, setSelectedAuditShiftId] = useState(null);
  const [operatorFilter, setOperatorFilter] = useState("todos");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [onlyDifferences, setOnlyDifferences] = useState(false);

  const formatMoney = useCallback(
    (amount) => formatAmount(Number(amount || 0), language),
    [language]
  );

  const formatUsdRef = useCallback(
    (amount) => {
      const rate = Number(usdRate) || 1;
      const usd = Number(amount || 0) / rate;
      return `$${usd.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    },
    [usdRate]
  );

  const fetchShiftActivity = useCallback(async (registerId = null) => {
    try {
      const url = registerId
        ? `/operator/active-sales?cash_register_id=${registerId}`
        : "/operator/active-sales";
      const res = await axios.get(url);
      const payload = res.data?.data ?? res.data;

      if (payload) {
        if (payload.operator) setActiveOperator(payload.operator);
        if (payload.cash_register_id) setBoxId(payload.cash_register_id);
        setShiftSummary(payload.summary || null);
        const list = Array.isArray(payload.transactions) ? payload.transactions : [];
        setTransactions(list);
        setTransactionsMessage(
          list.length === 0 ? payload.message || t("No transactions.") : ""
        );
      }
    } catch {
      setTransactions([]);
      setTransactionsMessage(t("Could not load operator transactions."));
    }
  }, [t]);

  const fetchAdminShifts = useCallback(async () => {
    try {
      const res = await axios.get("/box/shifts");
      const list = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
        ? res.data
        : [];
      setAdminShifts(list);
      if (list.length > 0 && !selectedAuditShiftId) {
        setSelectedAuditShiftId(list[0].id);
      }
    } catch {
      // Si el endpoint aún no está habilitado en algún entorno, no bloquea la vista
    }
  }, [selectedAuditShiftId]);

  const initializeBox = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const [opsRes, statusRes] = await Promise.all([
        axios.get("/box/operators"),
        axios.get(
          sessionStorage.getItem("active_operator_id")
            ? `/box/status?operator_id=${sessionStorage.getItem("active_operator_id")}`
            : "/box/status"
        ),
      ]);

      if (Array.isArray(opsRes.data)) {
        setOperators(opsRes.data);
        if (opsRes.data.length > 0) {
          const savedOpId = sessionStorage.getItem("active_operator_id");
          const matchOp =
            opsRes.data.find((op) => String(op.id) === String(savedOpId)) ||
            opsRes.data[0];
          setSelectedOperatorId(String(matchOp.id));
          setOperatorUsername(matchOp.username || "");
        }
      }

      const reg = statusRes.data?.cash_register;
      if (statusRes.data?.is_open && reg) {
        setBoxId(reg.id);
        setBoxStatus(reg.status || "open");
        setOpeningBalance(String(reg.opening_balance ?? ""));
        setActiveOperator(reg.operator || { name: t("Active Operator") });
        setDeclaredCash(String(reg.declared_cash ?? ""));
        setDeclaredDigital(String(reg.declared_mobile_payment ?? ""));
        await fetchShiftActivity(reg.id);
      } else {
        setBoxStatus(reg?.status === "pending_approval" ? "pending_approval" : "closed");
        setBoxId(reg?.id ?? null);
        sessionStorage.removeItem("active_operator_id");
      }
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message || t("Error during initialization:")
      );
    } finally {
      setLoading(false);
    }
  }, [fetchShiftActivity, t]);

  useEffect(() => {
    initializeBox();
  }, [initializeBox]);

  useEffect(() => {
    if (viewerRole === "admin") {
      fetchAdminShifts();
    }
  }, [viewerRole, fetchAdminShifts]);

  const handleOperatorSelect = (e) => {
    const opId = e.target.value;
    setSelectedOperatorId(opId);
    const found = operators.find((op) => String(op.id) === String(opId));
    if (found) {
      setOperatorUsername(found.username || "");
    }
  };

  const handleOpenBox = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (openingBalance === "" || Number.isNaN(Number(openingBalance)) || Number(openingBalance) < 0) {
      setErrorMessage(t("Enter a valid initial amount."));
      return;
    }
    if (!operatorUsername.trim() || !operatorPassword) {
      setErrorMessage(t("Complete the operator's credentials."));
      return;
    }

    setSubmitting(true);
    try {
      const res = await axios.post("/box/open", {
        initial_amount: Number(openingBalance),
        opening_balance: Number(openingBalance),
        turno: shiftTurn,
        operator_id: selectedOperatorId,
        operator_username: operatorUsername.trim(),
        operator_password: operatorPassword,
        notes: openNotes.trim() || null,
      });

      const data = res.data;
      const reg = data.cash_register || data;
      const op = data.operator || {
        id: selectedOperatorId,
        name: operatorUsername.trim(),
        username: operatorUsername.trim(),
      };

      sessionStorage.setItem("active_operator_id", String(op.id));
      setBoxId(reg.id);
      setActiveOperator(op);
      setBoxStatus("open");
      setOperatorPassword("");
      setOpenNotes("");
      setClosingResult(null);
      setSuccessMessage(data.message || t("Box successfully opened."));
      await fetchShiftActivity(reg.id);
      if (viewerRole === "admin") fetchAdminShifts();
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          t("An error occurred while trying to open the box.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const currentShiftSnapshot = useMemo(
    () => ({
      id: boxId ? `${t(shiftTurn)}` : `ACTUAL`,
      cash_register_id: boxId,
      operator_name: activeOperator?.name || t("Active Operator"),
      opening_balance: Number(openingBalance) || 0,
      summary: shiftSummary,
      declared_cash: declaredCash === "" ? 0 : Number(declaredCash),
      declared_mobile_payment: declaredDigital === "" ? 0 : Number(declaredDigital),
      notes: closingNotes,
    }),
    [
      boxId,
      activeOperator,
      openingBalance,
      shiftSummary,
      declaredCash,
      declaredDigital,
      closingNotes,
      t,
    ]
  );

  const metrics = useMemo(
    () => computeShiftMetrics(currentShiftSnapshot, transactions),
    [currentShiftSnapshot, transactions]
  );

  const handleCloseBox = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const currentOperatorId =
      activeOperator?.id || sessionStorage.getItem("active_operator_id");

    if (!currentOperatorId) {
      setErrorMessage(t("No active operator registered to close the box."));
      return;
    }

    const efecDecl = declaredCash === "" ? 0 : Number(declaredCash);
    const pmDecl = declaredDigital === "" ? 0 : Number(declaredDigital);
    const liveDiff =
      efecDecl + pmDecl - (metrics.expectedCash + metrics.expectedDigital);

    if (Math.abs(liveDiff) > 0.01 && !closingNotes.trim()) {
      setErrorMessage(
        "Se detectó diferencia entre el conteo declarado y el saldo esperado. Registra una observación obligatoria."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await axios.post("/box/close", {
        cash_register_id: boxId,
        operator_id: currentOperatorId,
        declared_cash: efecDecl,
        declared_mobile_payment: pmDecl,
        closing_balance_real: efecDecl + pmDecl,
        notes: closingNotes.trim() || null,
        requires_approval: viewerRole !== "admin",
      });

      const result = res.data;
      const nextStatus = result.status || (viewerRole === "admin" ? "closed" : "pending_approval");

      sessionStorage.removeItem("active_operator_id");
      setBoxStatus(nextStatus);
      setClosingResult({
        efectivoEsperado: result.expected_cash ?? metrics.expectedCash,
        pagoMovilEsperado: result.expected_pm ?? metrics.expectedDigital,
        efecDecl: result.declared_cash ?? efecDecl,
        pmDecl: result.declared_pm ?? pmDecl,
        difEfectivo: result.difference_cash ?? efecDecl - metrics.expectedCash,
        difPagoMovil: result.difference_pm ?? pmDecl - metrics.expectedDigital,
        difTotal: result.difference_total ?? liveDiff,
        notes: result.notes ?? closingNotes,
        status: nextStatus,
      });
      setSuccessMessage(result.message || "Cierre registrado correctamente.");
      if (viewerRole === "admin") fetchAdminShifts();
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          t("An error occurred while processing the closing.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveShift = async (shiftId) => {
    setErrorMessage("");
    try {
      await axios.post(`/box/shifts/${shiftId}/approve`);
      setSuccessMessage(`Turno #${shiftId} aprobado y auditado.`);
      await fetchAdminShifts();
      if (String(boxId) === String(shiftId)) {
        setBoxStatus("closed");
      }
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message || "No se pudo aprobar el cierre del turno."
      );
    }
  };

  const handleExport = () => {
    if (!transactions || transactions.length === 0) return;

    const rows = [
      [
        t("Status"),
        t("Detail"),
        t("Method"),
        t("Ticket Number"),
        t("Date"),
        t("Amount"),
      ],
      ...transactions.map((mov) => {
        const kind = normalizeMovementType(mov);
        const sign = kind === "sale" ? "+" : "-";
        const methodLabel =
          mov.payment_method === "cash"
            ? t("Cash")
            : mov.payment_method === "mobile_payment"
            ? t("Mobile Payment")
            : mov.payment_method || mov.metodo || "-";

        return [
          t(mov.type || mov.tipo || ""),
          t(mov.description || mov.concepto || "-"),
          methodLabel,
          mov.ticket_code || mov.id || "-",
          mov.created_at ? formatDateTime(mov.created_at, language) : "-",
          `${sign}${formatMoney(mov.amount ?? mov.monto ?? 0)}`,
        ];
      }),
    ];

    try {
      const ws = XLSX.utils.aoa_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Movimientos");
      XLSX.writeFile(wb, `MovimientosCaja-${activeOperator?.name || "Turno"}.xlsx`);
    } catch {
      const csv =
        "data:text/csv;charset=utf-8," +
        rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
      const link = document.createElement("a");
      link.href = encodeURI(csv);
      link.download = `MovimientosCaja-${activeOperator?.name || "Turno"}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const filteredAdminShifts = useMemo(() => {
    return adminShifts.filter((s) => {
      const opName = s.operator?.name || s.operator_name || "";
      const matchOp = operatorFilter === "todos" || opName === operatorFilter;
      const matchStatus = statusFilter === "todos" || s.status === statusFilter;
      const diff = Number(s.difference ?? computeShiftMetrics(s).difference);
      const matchDiff = !onlyDifferences || Math.abs(diff) > 0.01;
      return matchOp && matchStatus && matchDiff;
    });
  }, [adminShifts, operatorFilter, statusFilter, onlyDifferences]);

  const uniqueOperators = useMemo(() => {
    const names = adminShifts
      .map((s) => s.operator?.name || s.operator_name)
      .filter(Boolean);
    return Array.from(new Set(names));
  }, [adminShifts]);

  const renderStatusBadge = (status) => {
    if (status === "closed" || status === "cerrada") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {t("Closed")}
        </span>
      );
    }
    if (status === "pending_approval") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3.5 h-3.5" />
          Pendiente aprobación
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
        <Wallet className="w-3.5 h-3.5" />
        {t("Open")}
      </span>
    );
  };

  /*Para imprimir el comprobante*/
  const formatLine = (left, right, width = 32) => {
    const l = String(left ?? "");
    const r = String(right ?? "");
    const spaces = Math.max(1, width - l.length - r.length);
    return `${l}${" ".repeat(spaces)}${r}`;
  };

  const formatReceiptDateTime = (rawDate) => {
    const date = rawDate ? new Date(rawDate) : new Date();
    if (Number.isNaN(date.getTime())) return "";

    const pad = (n) => String(n).padStart(2, "0");
    const day = pad(date.getDate());
    const month = pad(date.getMonth() + 1);
    const year = date.getFullYear();
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());

    return `${day}/${month}/${year} ${hours}:${minutes}`;
  };

  const buildReceiptPlainText = (receiptShift, metrics, t, formatMoney, width = 32) => {
    if (!receiptShift || !metrics) return "";

    const divider = "-".repeat(width);
    const doubleDivider = "=".repeat(width);
    const dateTime = formatReceiptDateTime(
      receiptShift.closed_at || receiptShift.created_at || new Date()
    );

    const lines = [
      doubleDivider,
      t("Cash Register Receipt/Voucher"),
      `${t("Date")}: ${dateTime}`,
      `${t("Shift")}: ${receiptShift.id}`,
      `${t("Operator")}: ${receiptShift.operator_name || "-"}`,
      divider,
      formatLine(t("GROSS SALES"), formatMoney(metrics.grossSales), width),
      formatLine(t("PRIZES / PAYOUTS"), formatMoney(metrics.totalPayouts), width),
      formatLine(t("EXPECTED CASH"), formatMoney(metrics.expectedCash), width),
      formatLine(t("EXPECTED DIGITAL"), formatMoney(metrics.expectedDigital), width),
      divider,
      formatLine(t("DIFFERENCE"), formatMoney(metrics.difference), width),
      doubleDivider,
      "", // línea extra para avance de papel
    ];

    return lines.join("\n");
  };


  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          {t("Box Management Module")}
        </h2>
      }
      bgImage="banner_selva_right_animals"
    >
      <Head title="Gestión de Caja y Arqueo" />

      <div className="min-h-screen bg-[#f4f6fa] text-slate-800 pb-14">
        {/* Cabecera */}
        <div className="bg-[#0f2454] text-white py-8 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <span className="inline-block text-xs font-semibold uppercase tracking-wider bg-white/10 text-blue-200 px-3 py-1 rounded-full mb-2">
                {t("Box Management Module")}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                { t('Cash Management and Cashier Reconciliation') }
              </h1>
              <p className="text-sm text-blue-100/85 mt-1">
                { t('Opening, sales and prize control, end-of-shift reconciliation, and auditing.') }
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {renderStatusBadge(boxStatus)}
              <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setViewerRole("operador")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    viewerRole === "operador"
                      ? "bg-white text-[#0f2454]"
                      : "text-blue-100 hover:bg-white/10"
                  }`}
                >
                  <UserCheck className="w-4 h-4" />
                  {t('Operator')}
                </button>
                <button
                  type="button"
                  onClick={() => setViewerRole("admin")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    viewerRole === "admin"
                      ? "bg-white text-[#0f2454]"
                      : "text-blue-100 hover:bg-white/10"
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  {t('Administrator')}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
          {/* Alertas */}
          {errorMessage && (
            <div className="flex items-center justify-between bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-xs font-semibold">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <button type="button" onClick={() => setErrorMessage("")}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {successMessage && (
            <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl text-xs font-semibold">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
              <button type="button" onClick={() => setSuccessMessage("")}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              {t("Processing...")}
            </div>
          ) : boxStatus === "closed" && !closingResult ? (
            /* ---------------- APERTURA DE CAJA ---------------- */
            <div className="max-w-lg mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="bg-[#0f2447] p-6 text-center text-white">
                <Lock className="w-10 h-10 mx-auto mb-2 text-rose-300" />
                <h2 className="text-xl font-bold">{t("Sales Box Closed")}</h2>
                <p className="text-xs text-blue-100/80 mt-1">
                  {t("Select operator and fill in credentials.")}
                </p>
              </div>

              <form onSubmit={handleOpenBox} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t("System Operator")}
                  </label>
                  <select
                    value={selectedOperatorId}
                    onChange={handleOperatorSelect}
                    disabled={submitting}
                    className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-sm"
                  >
                    {operators.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.name} ({op.username})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-[#0f2447]" />
                    {t("Authentication")}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {t("Username")}
                      </label>
                      <input
                        type="text"
                        required
                        disabled={submitting}
                        value={operatorUsername}
                        onChange={(e) => setOperatorUsername(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {t("Password")}
                      </label>
                      <input
                        type="password"
                        required
                        disabled={submitting}
                        placeholder="••••••••"
                        value={operatorPassword}
                        onChange={(e) => setOperatorPassword(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t("Initial Fund")}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      disabled={submitting}
                      placeholder="0.00"
                      value={openingBalance}
                      onChange={(e) => setOpeningBalance(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t("Shift")}
                    </label>
                    <select
                      value={shiftTurn}
                      onChange={(e) => setShiftTurn(e.target.value)}
                      disabled={submitting}
                      className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-sm"
                    >
                      <option value="Morning">{t("Morning")}</option>
                      <option value="Afternoon">{t("Afternoon")}</option>
                      <option value="Full Shift">{t("Full Shift")}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t("Closing Notes")} (Opcional)
                  </label>
                  <input
                    type="text"
                    disabled={submitting}
                    value={openNotes}
                    onChange={(e) => setOpenNotes(e.target.value)}
                    placeholder="Observación inicial..."
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-sm transition disabled:opacity-50"
                >
                  {submitting ? t("Processing...") : t("Open Box")}
                </button>
              </form>
            </div>
          ) : (
            <>
              {/* Barra superior de caja activa y navegación */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
                    <Unlock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {boxId ? `${t('Shift')} #${boxId}` : t("Active Box")} ·{" "}
                      {activeOperator?.name || t("Active Operator")}
                    </div>
                    <div className="text-xs text-slate-500">
                      {t("Initial Fund")}: <strong>{formatMoney(metrics.openingBalance)}</strong> ·{" "}
                      {t("Shift")}: <strong>{t(shiftTurn)}</strong>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setActiveTab("resumen")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${
                      activeTab === "resumen"
                        ? "bg-[#0f2454] text-white border-[#0f2454]"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    {t("View Summary / Balance")}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("movimientos")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${
                      activeTab === "movimientos"
                        ? "bg-[#0f2454] text-white border-[#0f2454]"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    {t("View Transactions")}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("arqueo")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${
                      activeTab === "arqueo"
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    }`}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    {t("Perform Closeout / Closing")}
                  </button>

                  <button
                    type="button"
                    onClick={handleExport}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    {t("Export to Excel")}
                  </button>

                  <button
                    type="button"
                    onClick={() => setReceiptShift(currentShiftSnapshot)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    { t('Receipt/Voucher') }
                  </button>
                </div>
              </div>

              {/* KPIs principales */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
                    <span>{t("Gross Sales")}</span>
                    <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-xl font-bold text-slate-900 mt-1.5">
                    {formatMoney(metrics.grossSales)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Ref. USD: {formatUsdRef(metrics.grossSales)}
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
                    <span>{t("Payments")}</span>
                    <ArrowDownRight className="w-4 h-4 text-rose-600" />
                  </div>
                  <div className="text-xl font-bold text-slate-900 mt-1.5">
                    {formatMoney(metrics.totalPayouts)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Ref. USD: {formatUsdRef(metrics.totalPayouts)}
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="text-xs font-semibold text-slate-500 uppercase">
                    {t("Profit")}
                  </div>
                  <div className="text-xl font-bold text-[#0f2454] mt-1.5">
                    {formatMoney(metrics.netBalance)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Ref. USD: {formatUsdRef(metrics.netBalance)}
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="text-xs font-semibold text-slate-500 uppercase">
                    Anulaciones
                  </div>
                  <div className="text-xl font-bold text-amber-700 mt-1.5">
                    {metrics.cancelledCount}{" "}
                    <span className="text-sm font-semibold">
                      ({formatMoney(metrics.cancelledTotal)})
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {t('Actual cash')}: {formatMoney(metrics.expectedCash)}
                  </div>
                </div>
              </div>

              {/* Pestaña Resumen / Arqueo */}
              {(activeTab === "resumen" || activeTab === "arqueo") && (
                <form
                  onSubmit={handleCloseBox}
                  className="bg-white rounded-xl border border-slate-200 p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Calculator className="w-5 h-5 text-[#0f2454]" />
                      <h2 className="text-base font-bold text-slate-800">
                        {t("Blind Count Process")}
                      </h2>
                    </div>
                    <span className="text-xs text-slate-500">
                      {t("Declare actual teller amounts.")}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {t("Declared Physical Cash")}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={declaredCash}
                        onChange={(e) => setDeclaredCash(e.target.value)}
                        placeholder="0.00"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
                      />
                      <p className="text-[11px] text-slate-500 mt-1">
                        { t('Expected') }: <strong>{formatMoney(metrics.expectedCash)}</strong>
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {t("Declared Mobile Payment")}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={declaredDigital}
                        onChange={(e) => setDeclaredDigital(e.target.value)}
                        placeholder="0.00"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
                      />
                      <p className="text-[11px] text-slate-500 mt-1">
                        { t('Expected') }: <strong>{formatMoney(metrics.expectedDigital)}</strong>
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 flex flex-col justify-between">
                      <span className="text-xs font-bold uppercase text-[#0f2454]">
                        {t("Total Difference:")}
                      </span>
                      <div
                        className={`text-base font-bold mt-1 ${
                          Math.abs(metrics.difference) < 0.01
                            ? "text-emerald-700"
                            : metrics.difference > 0
                            ? "text-amber-700"
                            : "text-rose-700"
                        }`}
                      >
                        {formatMoney(metrics.difference)}
                      </div>
                      <span className="text-[11px] text-slate-600 mt-1">
                        { t('Declared') }: <strong>{formatMoney(metrics.declaredTotal)}</strong> vs.
                        { t('Expected') }: <strong>{formatMoney(metrics.expectedTotal)}</strong>
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t("Closing Notes")}
                    </label>
                    <textarea
                      rows={2}
                      value={closingNotes}
                      onChange={(e) => setClosingNotes(e.target.value)}
                      placeholder={t('Closing remarks or justification for any discrepancy...')}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  {boxStatus === "open" && (
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition disabled:opacity-50"
                      >
                        {submitting ? t("Processing...") : t("Confirm Closing")}
                      </button>
                    </div>
                  )}
                </form>
              )}

              {/* Pestaña Movimientos */}
              {activeTab === "movimientos" && (
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-800">
                      {t("Transaction History")}
                    </h2>
                    <button
                      type="button"
                      onClick={() => fetchShiftActivity(boxId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Actualizar
                    </button>
                  </div>

                  {transactions.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-400">
                      {transactionsMessage || t("No transactions.")}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[700px] text-xs text-left">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 uppercase">
                            <th className="py-2">{t("Status")}</th>
                            <th className="py-2">{t("Detail")}</th>
                            <th className="py-2">{t("Method")}</th>
                            <th className="py-2">{t("Ticket Number")}</th>
                            <th className="py-2">{t("Date")}</th>
                            <th className="py-2 text-right">{t("Amount")}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {transactions.map((mov, idx) => {
                            const kind = normalizeMovementType(mov);
                            const amt = Number(mov.amount ?? mov.monto ?? 0);
                            return (
                              <tr key={mov.id || idx}>
                                <td className="py-2.5 font-semibold">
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
                                <td className="py-2.5">{t(mov.description || mov.concepto || "-")}</td>
                                <td className="py-2.5 text-slate-600">
                                  {mov.payment_method === "cash"
                                    ? t("Cash")
                                    : mov.payment_method === "mobile_payment"
                                    ? t("Mobile Payment")
                                    : mov.payment_method || mov.metodo || "-"}
                                </td>
                                <td className="py-2.5 font-mono">{mov.ticket_code || "-"}</td>
                                <td className="py-2.5 text-slate-500">
                                  {mov.created_at ? formatDateTime(mov.created_at, language) : "-"}
                                </td>
                                <td
                                  className={`py-2.5 text-right font-bold ${
                                    kind === "sale"
                                      ? "text-emerald-600"
                                      : kind === "canceled"
                                      ? "text-amber-600"
                                      : "text-rose-600"
                                  }`}
                                >
                                  {kind === "sale" ? "+" : "-"}
                                  {formatMoney(amt)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Resumen post-cierre */}
              {closingResult && (
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-sm">
                  <h3 className="font-bold text-[#0f2454]">
                    {t("Processed Closing Summary")}
                  </h3>
                  <div className="flex justify-between">
                    <span>{t("Cash (Expected vs Declared):")}</span>
                    <strong>
                      {formatMoney(closingResult.efectivoEsperado)} /{" "}
                      {formatMoney(closingResult.efecDecl)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>{t("Mobile Payment (Expected vs Declared):")}</span>
                    <strong>
                      {formatMoney(closingResult.pagoMovilEsperado)} /{" "}
                      {formatMoney(closingResult.pmDecl)}
                    </strong>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 font-bold flex justify-between">
                    <span>{t("Total Difference:")}</span>
                    <span>{formatMoney(closingResult.difTotal)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setClosingResult(null);
                      setBoxStatus("closed");
                      if (onClose) onClose();
                    }}
                    className="w-full py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold"
                  >
                    {t("Accept and Return to Main Menu")}
                  </button>
                </div>
              )}
            </>
          )}

          {/* Vista Administrador: Auditoría de turnos */}
          {viewerRole === "admin" && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-[#0f2454]" />
                  <h2 className="text-base font-bold text-slate-800">
                    {t("Consolidated Shift Audit")}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={operatorFilter}
                    onChange={(e) => setOperatorFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white"
                  >
                    <option value="todos">{t("All operators")}</option>
                    {uniqueOperators.map((op) => (
                      <option key={op} value={op}>
                        {op}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white"
                  >
                    <option value="todos">{t("All statuses")}</option>
                    <option value="open">{t("Open")}</option>
                    <option value="pending_approval">{t("Pending approval")}</option>
                    <option value="closed">{t("Closed")}</option>
                  </select>

                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyDifferences}
                      onChange={(e) => setOnlyDifferences(e.target.checked)}
                    />
                    <span>{t("Differences only")}</span>
                  </label>
                </div>
              </div>

              <div className="overflow-x-auto">
                { filteredAdminShifts.length > 0 ? (
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase">
                        <th className="py-2">{t("Shift")}</th>
                        <th className="py-2">{t("Operator")}</th>
                        <th className="py-2 text-right">{t("Difference")}</th>
                        <th className="py-2">{t("Status")}</th>
                        <th className="py-2 text-right">{t("Actions")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredAdminShifts.map((s) => (
                        <tr key={s.id}>
                          <td className="py-2.5 font-semibold">#{s.id}</td>
                          <td className="py-2.5">{s.operator?.name || s.operator_name || "-"}</td>
                          <td className="py-2.5 text-right font-bold">
                            {formatMoney(s.difference ?? 0)}
                          </td>
                          <td className="py-2.5">{renderStatusBadge(s.status)}</td>
                          <td className="py-2.5 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => {
                                setBoxId(s.id);
                                setBoxStatus(s.status);
                                fetchShiftActivity(s.id);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 text-slate-700 font-medium"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              {t("View")}
                            </button>
                            {s.status === "pending_approval" && (
                              <button
                                type="button"
                                onClick={() => handleApproveShift(s.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 text-white font-medium"
                              >
                                {t("Approve")}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div>{t("There are no records for this status.")}</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal comprobante */}
        {receiptShift && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    { t('Cash Register Receipt/Voucher') }
                  </h3>
                  <p className="text-xs text-slate-500">
                    {t('Shift')} - {t(shiftTurn)} / {receiptShift.operator_name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptShift(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 text-xs font-mono bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="flex justify-between">
                  <span>{t('GROSS SALES')}:</span>
                  <strong>{formatMoney(metrics.grossSales)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>{t('PRIZES / PAYOUTS')}:</span>
                  <strong>{formatMoney(metrics.totalPayouts)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>{t('EXPECTED CASH')}:</span>
                  <span>{formatMoney(metrics.expectedCash)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{t('EXPECTED DIGITAL')}:</span>
                  <span>{formatMoney(metrics.expectedDigital)}</span>
                </div>
                <div className="flex justify-between font-bold pt-1 border-t border-dashed border-slate-300">
                  <span>{t('DIFFERENCE')}:</span>
                  <span>{formatMoney(metrics.difference)}</span>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const plainTextReceipt = buildReceiptPlainText(
                      receiptShift,
                      metrics,
                      t,
                      formatMoney,
                      32 // Cambia a 42 o 48 si tu impresora térmica es de 80 mm
                    );
                    handlePrintDirectSimple(plainTextReceipt, '', user.id);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f2454] text-white text-xs font-semibold"
                >
                  <Printer className="w-4 h-4" />
                  {t("Print")}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AuthenticatedLayout>
  );
}
