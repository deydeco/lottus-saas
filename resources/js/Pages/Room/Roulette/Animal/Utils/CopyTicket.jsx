import React from 'react';
import { useTranslation } from '@/TranslationContext';
import { formatAmount } from '@/Utils/Formats';
const CopyTicket = ({ data = {}, addPlaySelected }) => {
  const { t, language } = useTranslation();

  if (!data || Object.keys(data).length === 0) {
    return (
      <div className="text-gray-400 text-sm py-8 text-center">
        {t ? t("No ticket copied yet.") : "No ticket copied yet."}
      </div>
    );
  }

  return (

    <div className="w-full">
      {Object.entries(data).map(([key, ticketGroup]) => {
        // Controlar el estado abierto/cerrado de cada acordeón por key
        const [openAccordions, setOpenAccordions] = React.useState({});

        const isOpen = !!openAccordions[key];
        const toggleAccordion = () => {
          setOpenAccordions(prev => ({
            ...prev,
            [key]: !prev[key],
          }));
        };

        return (
          <div
            key={key}
            className="mb-4 bg-gray-50 rounded-xl shadow-md border border-gray-200"
          >
            {/* Encabezado del sorteo, actuando como acordeón */}
            <div
              className="flex justify-between items-center cursor-pointer p-4 select-none"
              onClick={toggleAccordion}
            >
              <div className="font-semibold text-indigo-700 flex items-center">
                {/* Icon de acordeón */}
                <span className="mr-2">
                  {isOpen ? (
                    <svg width="15" height="15" fill="none" viewBox="0 0 24 24">
                      <path d="M19 15l-7-7-7 7" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  ) : (
                    <svg width="15" height="15" fill="none" viewBox="0 0 24 24">
                      <path d="M5 9l7 7 7-7" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </span>
                {ticketGroup.lottery_name} - {ticketGroup.draw} - #{ticketGroup.serial}
              </div>
              <div>
                {/* Ejemplo: Botón de acción */}
                <button
                  type="button"
                  className="bg-orange-400 text-white px-3 py-1 rounded text-xs font-bold hover:bg-orange-500"
                  onClick={e => {
                    e.stopPropagation(); // Evitar que el botón abra/cierre el acordeón
                    addPlaySelected(ticketGroup);
                  }}
                >
                  {t("Select ticket")}
                </button>
              </div>
            </div>
            {/* Contenido del ticket visible sólo si abierto */}
            {isOpen && (
              <div className="mt-2 pb-2 px-2">
                {Array.isArray(ticketGroup.bets) && ticketGroup.bets.length > 0 ? (
                  <div className="max-w-sm mx-auto bg-white border border-gray-300 rounded-md shadow py-3 px-2">
                    {/* Header compacto */}
                    <div className="text-center mb-1">
                      <div className="text-sm font-bold text-indigo-700 uppercase leading-4">
                        {t ? t("Ticket") : "Ticket"}
                      </div>
                      <div className="text-[11px] text-gray-500 leading-3">
                        {ticketGroup.lottery_name}
                        <span className="mx-1 text-gray-400">|</span>
                        {t ? t("Draw:") : "Draw:"} <span className="font-semibold">{ticketGroup.draw}</span>
                      </div>
                      <div className="border-b border-dashed border-gray-200 my-1" />
                    </div>
                    {/* Ticket bets condensed */}
                    <div className="space-y-[2px] divide-y divide-dashed divide-gray-100">
                      {ticketGroup.bets.map((bet, idx) => (
                        <div
                          key={bet.id || `${bet.number}-${bet.name}-${idx}`}
                          className="flex flex-row items-center py-[2px]"
                        >
                          <div className="flex-1 text-xs font-mono font-bold text-gray-700 text-center">{bet.number}</div>
                          <div className="flex-1 text-xs text-gray-500 text-center truncate">{bet.name}</div>
                          <div className="flex-1 text-green-700 text-right font-bold font-mono text-xs">
                            {formatAmount ? formatAmount(parseFloat(bet.amount).toFixed(2), language) : bet.amount}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="border-t border-dashed border-gray-200 my-1" />
                    {/* Total condensed */}
                    <div className="flex justify-between items-center text-xs font-bold text-gray-700 mt-1">
                      <span>{t ? t("Total") : "Total"}</span>
                      <span className="text-green-700">
                        {formatAmount
                          ? formatAmount(
                              ticketGroup.bets.reduce(
                                (acc, bet) => acc + (parseFloat(bet.amount) || 0),
                                0
                              ).toFixed(2),
                              language
                            )
                          : ticketGroup.bets.reduce(
                              (acc, bet) => acc + (parseFloat(bet.amount) || 0),
                              0
                            ).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-gray-400 text-center py-2 text-xs">
                    {t ? t("No numbers in this draw.") : "No numbers in this draw."}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default CopyTicket;
