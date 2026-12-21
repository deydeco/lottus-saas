import React, { useState, useMemo } from "react";
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';

import { useTranslation } from "../../TranslationContext";
import {
  Search,
  ChevronDown,
  HelpCircle,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
  Printer,
  Gamepad2,
  ChevronsUpDown,
  X,
  MessageCircleQuestion,
} from "lucide-react";

const FAQ_ITEMS = [
  // CATEGORÍA: JUEGOS Y OPERACIÓN
  {
    id: "juegos-disponibles",
    category: "juegos",
    role: "ambos",
    questionKey: "What game modes are currently available on Lottus Bets?",
    answerKey:
      "Currently, the platform specializes in the sale and management of Animalitos (including Lotto Activo, La Granjita, Ruleta Royal, Selva Plus, Guácharo Activo, and Loto Chaima) and Lotteries / Triples. New game modes will be added soon.",
    stepKeys: [
      "Go to 'Animalitos' or 'Triples' from the top navigation bar.",
      "Select the operator or lottery from the horizontal carousel.",
      "Check the open draw schedules before registering the bet.",
    ],
  },
  {
    id: "realizar-jugada",
    category: "juegos",
    role: "operador",
    questionKey: "How is an animalitos or triples bet registered and processed?",
    answerKey:
      "You can select one or multiple draw times simultaneously, choose numbers from the visual grid or by manual entry by amount/number, and confirm the bet in the right panel.",
    stepKeys: [
      "Check the desired draw times in the left panel (or use 'Select all').",
      "Select the animalitos or enter the amount and number manually.",
      "Review the summary in the 'Plays' tab on the right and click 'Bet'.",
    ],
  },
  {
    id: "resultados-historico",
    category: "juegos",
    role: "ambos",
    questionKey: "Where can I check official results and ticket history?",
    answerKey:
      "In the 'Lobby', you have a panel with the latest official results of the day and a date selector ('History') to audit previous days. You can also check 'Ticket Management' and 'Results' within the Animalitos and Triples menus.",
  },
  {
    id: "tasa-referencial",
    category: "juegos",
    role: "ambos",
    questionKey: "Where is the exchange rate shown in the top bar obtained from?",
    answerKey:
      "The platform displays daily reference rates for USD and EUR expressed in Bolivars (Bs.), taken from the Central Bank of Venezuela (BCV) as the official source.",
  },

  // CATEGORÍA: MULTI-USUARIO Y OPERADORES
  {
    id: "multi-usuario",
    category: "usuarios",
    role: "admin",
    questionKey: "How does the multi-user system with operators work?",
    answerKey:
      "The main account (Administrator) can create independent 'Operator' accounts. Each operator acts as an individual sales and payout register with its own login credentials.",
    stepKeys: [
      "Go to 'Operator Management' from the profile menu.",
      "Fill in the Name, Username (email or ID), Password, and Status ('Active').",
      "Click 'Create Operator'. You can edit their details or suspend access at any time.",
    ],
  },
  {
    id: "diferencia-admin-operador",
    category: "usuarios",
    role: "admin",
    questionKey: "What is the difference between what the main user and an operator see?",
    answerKey:
      "Each operator only views the sales, payouts, and transactions generated in their own active register. The main user can oversee overall operations, manage operator accounts, and audit the corresponding register closings.",
  },

  // CATEGORÍA: CAJA Y ARQUEO
  {
    id: "gestion-caja",
    category: "caja",
    role: "ambos",
    questionKey: "What information does the Cash Register Management module display?",
    answerKey:
      "Both the main user and each operator can open the 'Cash Register' module to check the real-time status of their 'Active Register': Gross Sales, Payouts made, Net Profits, and the detailed breakdown by payment method (Cash and Mobile Payment).",
  },
  {
    id: "arqueo-cierre",
    category: "caja",
    role: "ambos",
    questionKey: "How do I perform the cash count and register closing at the end of a shift?",
    answerKey:
      "The cash count allows you to reconcile the money received against tickets sold and prizes paid during the active shift, as well as export transactions to Excel.",
    stepKeys: [
      "Click on 'Cash Register' in the top menu.",
      "Inside 'Cash Register Management', press the 'Options' button (top right).",
      "You can review 'View Summary / Balance', 'View Transactions', or 'Export to Excel'.",
      "Select 'Perform Cash Count / Close' to end the shift and generate the reconciliation.",
    ],
  },

  // CATEGORÍA: TICKETS Y CONFIGURACIÓN
  {
    id: "personalizar-ticket",
    category: "tickets",
    role: "admin",
    questionKey: "How do I configure the logo, business details, and paper width of the ticket?",
    answerKey:
      "From 'Ticket Customization', you can adapt the printed receipt to your thermal printer (for example, 58 mm / 384 dots) and add your agency's tax or contact information.",
    stepKeys: [
      "Go to 'Ticket Customization' from the user menu.",
      "Edit the header text (Agency name, Tax ID/RIF, phone numbers, and address) and save changes.",
      "Adjust the paper width and logo size according to your printer.",
      "Use 'Test Print' to verify the output before selling.",
    ],
  },
  {
    id: "perfil-contrasena",
    category: "tickets",
    role: "ambos",
    questionKey: "How do I update my name, email address, or password?",
    answerKey:
      "Click on your username in the top right corner and go to 'Profile'. There you can update your basic information or set a new password by first entering your current password.",
  },
];

const CATEGORIES = [
  { id: "todas", labelKey: "All", icon: HelpCircle },
  { id: "juegos", labelKey: "Animalitos and Lotteries", icon: Gamepad2 },
  { id: "usuarios", labelKey: "Multi-user and Operators", icon: Users },
  { id: "caja", labelKey: "Cash Register and Closing", icon: Wallet },
  { id: "tickets", labelKey: "Tickets and Profile", icon: Printer },
];

const ROLE_FILTERS = [
  { id: "todos", labelKey: "All roles" },
  { id: "admin", labelKey: "Main User" },
  { id: "operador", labelKey: "Operator / Register" },
];

export default function FAQ() {
  const { t } = useTranslation();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("todas");
  const [selectedRole, setSelectedRole] = useState("todos");
  const [openIds, setOpenIds] = useState(["juegos-disponibles", "arqueo-cierre"]);

  // Filtrado dinámico sobre los textos ya traducidos
  const filteredFaqs = useMemo(() => {
    return FAQ_ITEMS.filter((item) => {
      const matchesCategory =
        selectedCategory === "todas" || item.category === selectedCategory;

      const matchesRole =
        selectedRole === "todos" ||
        item.role === "ambos" ||
        item.role === selectedRole;

      const query = searchQuery.toLowerCase().trim();
      if (!query) return matchesCategory && matchesRole;

      const translatedQuestion = t(item.questionKey).toLowerCase();
      const translatedAnswer = t(item.answerKey).toLowerCase();
      const translatedSteps = item.stepKeys
        ? item.stepKeys.some((key) => t(key).toLowerCase().includes(query))
        : false;

      const matchesSearch =
        translatedQuestion.includes(query) ||
        translatedAnswer.includes(query) ||
        translatedSteps;

      return matchesCategory && matchesRole && matchesSearch;
    });
  }, [searchQuery, selectedCategory, selectedRole, t]);

  const toggleItem = (id) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleExpandAll = () => {
    if (openIds.length === filteredFaqs.length) {
      setOpenIds([]);
    } else {
      setOpenIds(filteredFaqs.map((item) => item.id));
    }
  };

  const renderRoleBadge = (role) => {
    if (role === "admin") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 border border-indigo-200">
          <ShieldCheck className="w-3.5 h-3.5" />
          {t("Main User")}
        </span>
      );
    }
    if (role === "operador") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
          <UserCheck className="w-3.5 h-3.5" />
          {t("Operator")}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 border border-slate-200">
        <Users className="w-3.5 h-3.5" />
        {t("Admin and Operator")}
      </span>
    );
  };

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
        </h2>
      }
      bgImage='banner_selva_right_animals'
    >
      <Head title={t("FAQ")} />
      <div className="min-h-screen bg-[#f4f6fa] text-slate-800 pb-14">
        {/* Cabecera estilo Lottus Bets */}
        <div className="bg-[#0f2454] text-white py-10 px-4 sm:px-6 lg:px-8 shadow-sm">
          <div className="max-w-5xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <span className="inline-block text-xs font-semibold uppercase tracking-wider bg-white/10 text-blue-200 px-3 py-1 rounded-full mb-3">
                  {t("Help Center • Lottus Bets")}
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  {t("Frequently Asked Questions")}
                </h1>
                <p className="mt-2 text-sm sm:text-base text-blue-100/85 max-w-2xl">
                  {t(
                    "Quick guide on animalitos and lottery sales, operator management, cash register closing, and ticket configuration."
                  )}
                </p>
              </div>
            </div>

            {/* Barra de búsqueda */}
            <div className="mt-6 relative max-w-2xl">
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  "Search by keyword (e.g. cash count, operator, ticket, mobile payment, BCV)..."
                )}
                className="w-full pl-11 pr-10 py-3 rounded-xl bg-white text-slate-800 placeholder-slate-400 text-sm shadow-md focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  title={t("Clear search")}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Contenido Principal */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
          {/* Filtros de Categoría */}
          <div className="flex flex-wrap items-center gap-2 mb-5">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? "bg-[#0f2454] text-white shadow-sm"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t(cat.labelKey)}
                </button>
              );
            })}
          </div>

          {/* Sub-barra: Filtro de Rol + Contador + Expandir/Colapsar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs mb-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 uppercase mr-1">
                {t("View by profile:")}
              </span>
              {ROLE_FILTERS.map((role) => (
                <button
                  key={role.id}
                  onClick={() => setSelectedRole(role.id)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                    selectedRole === role.id
                      ? "bg-blue-50 text-[#0f2454] border border-blue-200 font-semibold"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {t(role.labelKey)}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4">
              <span className="text-xs text-slate-500">
                {t("Showing")} <strong>{filteredFaqs.length}</strong>{" "}
                {filteredFaqs.length === 1 ? t("question") : t("questions")}
              </span>
              {filteredFaqs.length > 0 && (
                <button
                  onClick={toggleExpandAll}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f2454] hover:underline"
                >
                  <ChevronsUpDown className="w-3.5 h-3.5" />
                  {openIds.length === filteredFaqs.length
                    ? t("Collapse all")
                    : t("Expand all")}
                </button>
              )}
            </div>
          </div>

          {/* Lista de Acordeones */}
          {filteredFaqs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-xs">
              <HelpCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-800">
                {t("No results found for your search")}
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                {t("Try other terms or reset the selected filters.")}
              </p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("todas");
                  setSelectedRole("todos");
                }}
                className="mt-4 px-4 py-2 bg-[#0f2454] text-white text-sm font-medium rounded-lg hover:bg-[#173578] transition"
              >
                {t("Reset filters")}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFaqs.map((faq) => {
                const isOpen = openIds.includes(faq.id);
                return (
                  <div
                    key={faq.id}
                    className={`bg-white rounded-xl border transition-all ${
                      isOpen
                        ? "border-blue-300 shadow-sm"
                        : "border-slate-200/90 hover:border-slate-300"
                    }`}
                  >
                    <button
                      onClick={() => toggleItem(faq.id)}
                      aria-expanded={isOpen}
                      className="w-full text-left px-5 py-4 flex items-start sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div>{renderRoleBadge(faq.role)}</div>
                        <h3 className="text-base font-semibold text-slate-800 leading-snug">
                          {t(faq.questionKey)}
                        </h3>
                      </div>
                      <span
                        className={`mt-1 sm:mt-0 p-1.5 rounded-lg transition-transform duration-200 shrink-0 ${
                          isOpen
                            ? "bg-[#0f2454] text-white rotate-180"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <ChevronDown className="w-4 h-4" />
                      </span>
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-5 pt-1 border-t border-slate-100 text-sm text-slate-600 leading-relaxed">
                        <p>{t(faq.answerKey)}</p>

                        {faq.stepKeys && faq.stepKeys.length > 0 && (
                          <div className="mt-3.5 bg-slate-50 rounded-lg p-3.5 border border-slate-200/70">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                              {t("Quick steps in the system:")}
                            </p>
                            <ol className="list-decimal list-inside space-y-1.5 text-slate-700">
                              {faq.stepKeys.map((stepKey, index) => (
                                <li key={index} className="pl-1">
                                  {t(stepKey)}
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Banner inferior de soporte */}
          <div className="mt-10 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-blue-50 text-[#0f2454] shrink-0">
                <MessageCircleQuestion className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-semibold text-slate-800">
                  {t("Need additional help with your account or register?")}
                </h4>
                <p className="text-sm text-slate-500 mt-0.5">
                  {t(
                    "If you are an operator, check with your agency administrator first. If you are a main user, contact us for technical support."
                  )}
                </p>
              </div>
            </div>
            <a
              href="#soporte"
              className="px-4 py-2.5 rounded-lg bg-[#0f2454] text-white text-sm font-medium hover:bg-[#18367a] transition shrink-0"
            >
              {t("Contact Support")}
            </a>
          </div>
        </div>
      </div>
    </AuthenticatedLayout>
  );
}
