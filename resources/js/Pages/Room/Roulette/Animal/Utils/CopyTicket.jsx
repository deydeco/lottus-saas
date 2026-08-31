import React from 'react';

const CopyTicket = ({ data = {} }) => {
  const { t, formatAmount, language } = window; // O puedes pasarlos como props si los necesitas fuera de un scope global/context

  if (!data || Object.keys(data).length === 0) {
    return (
      <div className="text-gray-400 text-sm py-8 text-center">
        {t ? t("No ticket copied yet.") : "No ticket copied yet."}
      </div>
    );
  }

  return (
    <div className="w-full">
      {Object.entries(data).map(([key, ticketGroup]) => (
        <div key={key} className="mb-4 bg-gray-50 rounded-xl p-4 shadow-md border border-gray-200">
          {/* Encabezado del sorteo */}
          <div className="flex justify-between items-center cursor-pointer">
            <div className="font-semibold text-indigo-700 flex items-center">
              {ticketGroup.lottery_name} - {ticketGroup.draw}
            </div>
            <div>
              {/* Ejemplo: Botón de acción */}
              <button
                type="button"
                className="bg-orange-400 text-white px-3 py-1 rounded text-xs font-bold hover:bg-orange-500"
                onClick={() => {
                  // Acción custom, usar ticketGroup.lotto_id, ticketGroup.draw_id si es necesario
                  console.log('Acción sorteo:', ticketGroup.lotto_id, ticketGroup.draw_id);
                }}
              >
                {t ? t("Acción") : "Acción"}
              </button>
            </div>
          </div>
          {/* Números apostados */}
          <div className="mt-3 space-y-2">
            {Array.isArray(ticketGroup.bets) && ticketGroup.bets.length > 0 ? (
              ticketGroup.bets.map(bet => (
                <div key={bet.id || `${bet.number}-${bet.name}`} className="flex gap-3 items-center px-4 py-2 rounded bg-white shadow">
                  <span className="font-bold text-gray-700">{bet.number}</span>
                  <span className="text-sm text-gray-500">{bet.name}</span>
                  <span className="text-green-600 font-mono ml-auto">
                    {formatAmount ? formatAmount(parseFloat(bet.amount).toFixed(2), language) : bet.amount}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-gray-500">
                {t ? t("No numbers in this draw.") : "No numbers in this draw."}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default CopyTicket;
