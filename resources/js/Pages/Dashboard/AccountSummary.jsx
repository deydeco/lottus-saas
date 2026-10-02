import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Wallet, Dices, Trophy, Calendar, Activity, Percent } from 'lucide-react';
import { useTranslation } from "../../TranslationContext";
import Loading from "@/Components/Loading";
import { formatAmount, formatDate } from "@/Utils/Formats";

export default function AccountSummary({ balance, data, dateCurrent = '' }) {
  const { t, language } = useTranslation();

  const chartData = Array.isArray(data?.weekly_report)
  ? data.weekly_report.map((day) => ({
    ...day,
    name: `${t(day.name)} - ${formatDate(day.date, language)}`
  }))
  : [];


  // Helper to render metric value safely without nesting div inside p
  const SafeMetricValue = ({ value, children, textClass = "" }) => {
    // If children is a <Loading />, render it outside <p>
    if (!value && children) {
      return <div className={textClass}>{children}</div>;
    }
    return <p className={textClass}>{value}</p>;
  };

  return (
    <div className="w-full rounded-xl p-[18px] shadow-sm">
      {/* Título de la Sección */}
      <h2 className="text-xl font-semibold text-[#1e293b] text-center mb-5">
        {t('My betting summary')}
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

        {/* ================= RECUADROS DE MÉTRICAS (6 SPAN) ================= */}
        <div className="lg:col-span-12 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Balance Total */}
          {/*<div className="bg-[#e0f2fe] p-3 rounded-lg flex items-center gap-3 border border-[#bae6fd]">
            <div className="p-2 bg-[#0284c7] text-white rounded-md">
              <Wallet size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">{t('Total Balance')}:</p>
              {balance
                ? <SafeMetricValue
                    value={formatAmount(balance, language)}
                    textClass="text-base font-bold text-[#0369a1]"
                  />
                : <div className="text-base font-bold text-[#0369a1]"><Loading /></div>
              }
            </div>
          </div> */}

          {/* Apuestas Totales */}
          <div className="bg-[#f3e8ff] p-3 rounded-lg flex items-center gap-3 border border-[#e9d5ff]">
            <div className="p-2 bg-[#7c3aed] text-white rounded-md">
              <Dices size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">{t('Total Bets')}:</p>
              {
                formatAmount(data['total_bets'], language, 2)
                  ? <SafeMetricValue value={formatAmount(data['total_bets'], language, 2)} textClass="text-base font-bold text-[#6b21a8]" />
                  : <div className="text-base font-bold text-[#6b21a8]"><Loading /></div>
              }
            </div>
          </div>

          {/* Apuestas Activas */}
          <div className="bg-[#ecfeff] p-3 rounded-lg flex items-center gap-3 border border-[#cffafe]">
            <div className="p-2 bg-[#0891b2] text-white rounded-md">
              <Activity size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">{t('Active Bets')}:</p>
              {
                formatAmount(data['active_bets'], language, 2)
                  ? <SafeMetricValue value={formatAmount(data['active_bets'], language, 2)} textClass="text-base font-bold text-[#0e7490]" />
                  : <div className="text-base font-bold text-[#0e7490]"><Loading /></div>
              }
            </div>
          </div>

          {/* Apuestas pasadas (Duplicado) */}
          <div className="bg-red-100 p-3 rounded-lg flex items-center gap-3 border border-[#dcfce7]">
            <div className="p-2 bg-red-300 text-white rounded-md">
              <Calendar size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">{t('Bets closed')}:</p>
              {
                formatAmount(data['closed_bets'], language, 2)
                  ? <SafeMetricValue value={formatAmount(data['closed_bets'], language, 2)} textClass="text-base font-bold text-red-600" />
                  : <div className="text-base font-bold text-red-600"><Loading /></div>
              }
            </div>
          </div>

          {/* Ganancias Totales */}
          <div className="bg-[#fef3c7] p-3 rounded-lg flex items-center gap-3 border border-[#fde68a]">
            <div className="p-2 bg-[#d97706] text-white rounded-md">
              <Trophy size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">{t('Total historical winning bets')}:</p>
              {
                formatAmount(data['total_wins'], language)
                  ? <SafeMetricValue value={formatAmount(data['total_wins'], language)} textClass="text-base font-bold text-[#92400e]" />
                  : <div className="text-base font-bold text-[#92400e]"><Loading /></div>
              }
            </div>
          </div>

          {/* Efectividad */}
          <div className="bg-[#f0fdf4] p-3 rounded-lg flex items-center gap-3 border border-[#dcfce7]">
            <div className="p-2 bg-[#22c55e] text-white rounded-md">
              <Percent size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">{t('Effectiveness (Number of historical winning bets)')}:</p>
              {data['effectiveness'] >= 0 ? (
                <div className="text-base font-bold text-[#166534]">
                  {formatAmount(data['effectiveness'], language, 2)}% {t('with')} {formatAmount(data['effectiveness_total_titcket'], language, 2)} {data['effectiveness_total_titcket'] === 1 ? t('winning play'): t('winning plays')}
                </div>
              ) : (
                <div className="text-base font-bold text-[#166534]"><Loading /></div>
              )}
            </div>
          </div>
          {/* Efectividad hoy*/}
          <div className={`bg-[#f0fdf4] p-3 rounded-lg flex items-center gap-3 border border-[#dcfce7]`}>
            <div className="p-2 bg-[#2e8f30] text-white rounded-md">
              <Percent size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">{t('Effectiveness (Number of bets won today)')}: {formatDate(dateCurrent, language)}</p>
              {data['effectivenessToday'] >= 0 ? (
                <div className="text-base font-bold text-[#166534]">
                  {formatAmount(data['effectivenessToday'], language, 2)}% {t('with')} {formatAmount(data['effectiveness_total_titcketToday'], language, 2)} {data['effectiveness_total_titcketToday'] === 1 ? t('winning play'): t('winning plays')}
                </div>
              ) : (
                <div className="text-base font-bold text-[#166534]"><Loading /></div>
              )}
            </div>
          </div>
        </div>

        {/* ================= GRÁFICO DE RENDIMIENTO (7 SPAN) ================= */}
        <div className="lg:col-span-12 bg-white p-4 rounded-lg border border-gray-100 flex flex-col justify-between h-[220px] sm:h-auto">

          {/* Leyenda Personalizada */}
          <div className="flex justify-end gap-4 text-[10px] font-medium text-gray-600 mb-2">
            <div className="flex items-center gap-1">
              <span className="w-3 h-1.5 bg-violet-100 rounded-sm"></span> {t('Total bets for the day')}
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-1.5 bg-green-100 rounded-sm"></span> {t('Wins')}
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-1.5 bg-red-100 rounded-sm"></span> {t('Losses and/or active')}
            </div>
          </div>

          {/* Contenedor del Gráfico Apilado */}
          <div className="w-full h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 5, right: 5, left: -25, bottom: 5}}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F4F6FA" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />

                {/* TOOLTIP CON DISEÑO PROFESIONAL */}
                <Tooltip
                  cursor={{ fill: '#f1f5f9', opacity: 0.5 }}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '8px',
                    borderColor: '#e2e8f0',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)',
                    fontSize: '11px',
                    fontFamily: 'sans-serif'
                  }}
                  labelStyle={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '2px' }}
                  itemStyle={{ fontWeight: 'bold', opacity: 0.72 }}
                  // Custom content to translate legend labels
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      // { payload[1].total}
                      let porcEffective = ((parseInt(payload[0].value) * 100) / parseInt(payload[2].value)).toFixed(2);

                      // Assuming t is available via context or props
                      return (
                        <div style={{
                          backgroundColor: '#ffffff',
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)',
                          fontSize: '11px',
                          fontFamily: 'sans-serif',
                          padding: '8px 12px'
                        }}>
                          <div style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '2px' }}>{label} <span className='text-blue-700 float-right'>{payload[0].name === 'wins' && !isNaN(porcEffective) ? porcEffective + '%' : '0%' }</span></div>
                          {payload.map((entry, idx) => {
                            let labelKey = '';

                            if (entry.dataKey === 'wins') labelKey = 'Wins';
                            else if (entry.dataKey === 'losses') labelKey = 'Losses and/or active';
                            else if (entry.dataKey === 'total') labelKey = 'Total bets for the day';
                            else labelKey = entry.name;

                            return (
                              <div key={idx} style={{
                                color: entry.color,
                                fontWeight: 'bold',
                                opacity: 0.72,
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center'
                              }}>
                                <span>{typeof t === 'function' ? t(labelKey) : labelKey}</span>
                                <span className="ms-4">{entry.value}</span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    }
                    return null;
                  }}
                />

                <Bar dataKey="wins" stackId="a" fill="#22C55E" opacity="0.12" />
                <Bar dataKey="losses" stackId="a" fill="#EF4444" opacity="0.1" radius={[3, 3, 0, 0]} />
                <Bar dataKey="total" stackId="a" fill="#7C3AED" opacity="0.14" radius={[0, 0, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

        </div>

      </div>
    </div>
  );
}
