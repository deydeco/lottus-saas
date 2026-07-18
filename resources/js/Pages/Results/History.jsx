import React, { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { fixNumber } from "@/Utils/Formats";
import axios from 'axios';
import { useTranslation } from './../../TranslationContext';

function History() {
  const { t } = useTranslation();
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedLottery, setSelectedLottery] = useState(t("All"));
  const [results, setResults] = useState([]);
  const [listResult, setListResult] = useState([]);
  const [loading, setLoading] = useState(false);

  let baseUrl;
  try {
    baseUrl = new URL('./../../../img/', import.meta.url).href;
  } catch {
    baseUrl = '/img/lottoactivo';
  }

  // Fetch results for the selected date (or today if blank)
  const fetchResults = async (date = "") => {
    setLoading(true);
    let dateToUse = date;
    if (!dateToUse) {
      // Default to today if not set
      const today = new Date();
      dateToUse = today.toISOString().split("T")[0];
      setSelectedDate(dateToUse);
    }
    const apiUrl = `/roullete/animals/results?current_date=${dateToUse}`;
    try {
      const response = await axios.get(apiUrl);
      if (Array.isArray(response.data?.data)) {
        setListResult(response.data.data);
        setResults(response.data.data); // Show all by default on initial load/search
      } else {
        setListResult([]);
        setResults([]);
      }
    } catch (e) {
      setListResult([]);
      setResults([]);
      console.error("Fallo al cargar los datos de los resultados:", e);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchResults(selectedDate); // Autoload with today's date or existing selected date
  }, []);

  const LOTTERIES = [
  t("All"),
    ...Array.from(new Set(listResult.map(r => r.lottery)))
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    // Always filter based on latest listResult
    let filtered = listResult;
    if (selectedDate) {
      filtered = filtered.filter((res) => res.date_draw === selectedDate);
    }
    if (selectedLottery && selectedLottery !== t("All")) {
      filtered = filtered.filter((res) => res.lottery === selectedLottery);
    }
    setResults(filtered);
  };

  // If user selects a date, automatically query for that date
  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
    // Fetch new results for the date, and update dropdowns and table immediately
    fetchResults(e.target.value);
  };

  // If user clicks Buscar, just reload for current selected date
  const handleFetchClick = () => {
    fetchResults(selectedDate);
  };

  return (
    <div className="max-w-full mx-auto p-4">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
        <FontAwesomeIcon icon="list-ul" /> {t('Animal Results History')}
      </h2>
      <form
        className="flex flex-col md:flex-row items-center gap-3 bg-white rounded-lg shadow-md p-4 mb-6"
        onSubmit={handleSearch}
      >
        <div className="flex items-center gap-2 w-[100%] lg:w-auto">
          <FontAwesomeIcon icon="calendar-alt" className="text-gray-500" />
          <input
            type="date"
            className="border rounded px-2 py-1 w-[100%] lg:w-auto"
            value={selectedDate}
            onChange={handleDateChange}
            required
          />
        </div>
        <div className="flex items-center gap-2 w-[100%] lg:w-auto">
          <span className="font-medium text-gray-700 hidden lg:flex">{t('Lottery')}:</span>
          <select
            value={selectedLottery}
            onChange={(e) => setSelectedLottery(e.target.value)}
            className="border rounded px-2 py-1 w-[100%] lg:w-auto"
          >
            {LOTTERIES.map((lot) => (
              <option key={lot} value={lot}>
                {lot}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded flex items-center justify-center gap-2 hover:bg-blue-700 transition  w-[100%] lg:w-auto"
        >
          <FontAwesomeIcon icon="search" />
          {t('Search')}
        </button>
        <button
          type="button"
          onClick={handleFetchClick}
          className="bg-gray-400 text-white px-2 py-2 rounded hover:bg-gray-500 transition flex items-center justify-center w-[100%] lg:w-auto"
        >
          <FontAwesomeIcon icon="refresh" className="mr-2" />
          {t('Reload')}
        </button>
      </form>

      <div className="bg-white rounded shadow-md">
        {loading ? (
          <div className="text-center py-8 text-gray-400">{ t('Loading')}...</div>
        ) : results.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            No hay resultados {selectedDate && "para la fecha seleccionada"}.
          </div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200 text-xl">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-2 py-2 text-left text-sm lg:text-lg font-semibold text-gray-700">{t('Lottery')}</th>
                <th className="px-2 py-2 text-left text-sm lg:text-lg font-semibold text-gray-700">{t('Hour')}</th>
                {/* <th className="px-4 py-2 text-left text-sm lg:text-lg font-semibold text-gray-700">{t('Number')}</th> */}
                <th className="px-2 py-2 text-left text-sm lg:text-lg font-semibold text-gray-700">{t('Animals')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                  {results.map((res) => (

                <tr key={res.id} className="hover:bg-blue-50">
                  <td className="px-2 py-2 flex text-xl items-center">
                     <img
                        src={`${baseUrl}/${res.folder}/logo_${res.folder}.png`}
                        alt={res.animal || res.name}
                        className="w-10 h-10 rounded-full border mr-4"
                        loading="lazy"
                        />
                        <span className="hidden md:flex">{res.lottery}</span>
                  </td>
                  <td className="px-2 py-2"><span className="text-sm lg:text-lg badge badge-info">{res.hour_draw}</span></td>
                  {/* <td className="px-4 py-2"><span className="text-sm lg:text-lg badge badge-success">{fixNumber(res.number)}</span></td> */}
                  <td className="px-2 py-2 flex items-center text-sm lg:text-lg gap-2">

                    <div className=" w-full bg-blue-900 text-white text-sm lg:text-lg flex justify-between items-center px-2 rounded-full relative">
                        <div className="text-sm lg:text-lg -ml-1.5 mr-1.5 rounded-full min-w-[40px] h-[40px] flex place-items-center justify-center badge-info">{fixNumber(res.number)}</div>

                        <span className="text-xs lg:text-lg">{res.name}</span>

                          <img
                            src={`${baseUrl}/${res.folder}/${fixNumber(res.number)}.png`}
                            alt={res.animal || res.name}
                            className="w-10 h-10 rounded-full border transition-transform duration-200 hover:absolute hover:z-50 hover:-top-6 hover:right-0 hover:w-[96px] hover:h-[96px] ml-1.5 -mr-1.5 bg-white"
                            loading="lazy"
                            />

                      </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default History;
