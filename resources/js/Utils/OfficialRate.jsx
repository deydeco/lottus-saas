import React, { useState, useEffect } from 'react';
import { useTranslation } from '../../js/TranslationContext';
import { formatDate } from '../../js/Utils/Formats';

const API_URL = "/rate-change";

const OfficialRate = () => {
  const { t, language } = useTranslation();
  const [dataRate, setDataRate] = useState({ usdToVes: '', usdToEur: '', source: '', url: '', dateCurrent: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tryRate, setTryRate] = useState(0);


   let isActive = true;

    const fetchData = async () => {
      setError(null);
      try {
        const response = await fetch(API_URL);
        if (response.status === 404) {
          // Backend NO implementado o API mal definida
          throw new Error("No existe el endpoint /api/oficial-rate en tu servidor backend.");
        }

        if (!response.ok) {
          throw new Error("Error consultando el backend (status: " + response.status + ")");
        }

        const data = await response.json();
        if (isActive) {
          if (data[0]?.tableChange) {
            setDataRate({
              usdToVes: data[0].tableChange.bcv.usd ?? "N/A",
              usdToEur: data[0].tableChange.bcv.eur ?? "N/A",
              source: data.source ?? "N/A",
              url: data.url ?? "N/A",
              dateCurrent: formatDate(data[0].dateCurrent, language) ?? "N/A"
            });
          } else {
            setError(
              <span>
                {t("Trying to obtain the official exchange rate.")}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setTryRate(0);
                    setLoading(true);
                    fetchData();
                  }}
                  style={{ color: "#007bff", textDecoration: "underline", cursor: "pointer", background: 'none', border: 'none', padding: 0 }}
                >
                  {t('Reload')}
                </button>
              </span>
            );
          }
        }
      } catch (err) {
        if (isActive) {
            setError(
              <span>
                {t("Trying to obtain the official exchange rate.")}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setTryRate(0);
                    setLoading(true);
                    fetchData();
                  }}
                  style={{ color: "#007bff", textDecoration: "underline", cursor: "pointer", background: 'none', border: 'none', padding: 0 }}
                >
                  {t('Reload')}
                </button>
              </span>
            );
        }
        console.error("Error al obtener tasas desde el backend: ", err);
      } finally {
        if (isActive) setLoading(false);
      }
    };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) return <p className="mt-2 mb-2 overflow-hidden">{t("Loading exchange rate")}...</p>;
  if (error)
    return (
      <div className="mt-4 mb-2 overflow-hidden" style={{ color: "red", fontSize: "13px", padding: "10px", border: "1px solid #f99", background: "#fff0f0" }}>
        <p><b>Error:</b> {error}</p>
      </div>
    );

  return (
    error === null ? (
      <div className="mt-4 mb-2 overflow-hidden">
        <div className="text-blue-900 text-xs font-medium">
          <span className="animate-marquee">
            <span className='text-blue-700'>{t("Reference exchange rates")}</span>: {t("Today")} {dataRate.dateCurrent} | <b>USD &rarr; Bs:</b> {dataRate.usdToVes} / <b>EUR &rarr; Bs:</b> {dataRate.usdToEur} |
            <span className="text-xs text-gray-400 ml-4">
              {t("Source")}:&nbsp;
              <a href={dataRate.url} className='text-red-600 underline' target="_blank" rel="noopener noreferrer">
                {dataRate.source}
              </a>
            </span>
          </span>
        </div>
      </div>
    ) : (
      null
    )
  );
};

export default OfficialRate;
