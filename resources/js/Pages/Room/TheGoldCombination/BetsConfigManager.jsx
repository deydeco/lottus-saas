import React, { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from "@/TranslationContext";
import SecondaryButton from '@/Components/SecondaryButton';
import Alert from '@/Components/Alert';
import { getImage } from "@/Utils/GetImages";
import axios from 'axios';

const BetsConfigManager = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [saveLoading, setSaveLoading] = useState(false);
  const [alertMsg, setAlertMsg] = useState(null);
  const [alertType, setAlertType] = useState('info');
  const { t, language } = useTranslation();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/bets-config');
      if (response.data.success) {
        setItems(response.data.data);
      }
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (item) => {
    setSelectedItem(item);
    setFormData({
      base_amount_factor: item.base_amount_factor,
      amount_award_base: item.amount_award_base,
      percentage_home: item.percentage_home,
      percentage4: item.percentage4,
      percentage5: item.percentage5,
      percentage6: item.percentage6,
      active: item.active,
      numbers: item.numbers,
      note: item.note,
    });
    setIsEditing(true);
    setAlertMsg(null);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? (checked ? 1 : 0) : value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    setAlertMsg(null);
    try {
      const response = await axios.put(`/bets-config/${selectedItem.id}`, formData);
      if (response.data && response.data.success) {
        setAlertType('success');
        setAlertMsg(t('The record has been successfully updated.'));
        setTimeout(() => {
          // setIsEditing(false);
          fetchData();
        }, 900);
      } else {
        setAlertType('error');
        setAlertMsg(t('An error occurred while updating the record.'));
      }
    } catch (error) {
      setAlertType('error');
      setAlertMsg(t('An error occurred while updating the record.'));
      console.error('Error al guardar cambios:', error);
    } finally {
      setSaveLoading(false);
      setTimeout(() => {
        setAlertMsg(null);
      }, 8000);
    }
  };

  if (loading) {
    return <div className="p-6 text-center text-gray-600">{t("Loading records...")}</div>;
  }

  return (
    <AuthenticatedLayout
      header={
        <h2
          className="text-xl font-bold leading-tight text-white md:text-gray-700 flex justify-between items-center"
          style={{ textShadow: '1px 1px 8px rgba(55,55,55,0.5)' }}
        >
          <span className="block overflow-hidden whitespace-nowrap text-ellipsis align-middle w-auto">
            <FontAwesomeIcon icon="gears" className="text-2xl me-3 text-gray-600" />
            {t("Management of Combinations and Bet Configuration")}
          </span>
          <span className="flex flex-nowrap gap-2 ml-4">
            <Link href={route('room')}>
              <SecondaryButton>
                <FontAwesomeIcon icon="shield-dog" className="text-cyan-700 md:me-2 me-auto text-lg" />
                <span className="hidden lg:flex">{t('Little animals')}</span>
              </SecondaryButton>
            </Link>
            <Link href={route('thegoldcombination')}>
              <SecondaryButton className="me-3">
                <FontAwesomeIcon icon="shield-dog" className="text-yellow-700 md:me-2 me-auto text-lg" />
                <span className="hidden lg:flex">{t('The gold combination')}</span>
              </SecondaryButton>
            </Link>
          </span>
        </h2>
      }
      bgImage="banner_selva_right_animals"
      className='border-b-2 shadow-2xl'
    >
      <Head title={t("Management of Combinations and Bet Configuration")} />
      <div className="p-6 bg-[#F3F4F6] flex justify-center">
        {/* VISTA PREVIA (TABLA) */}
        <div className="overflow-x-auto bg-white rounded-lg shadow border border-gray-200 w-full max-w-[1600px]">
          <table className="w-full text-sm text-left text-gray-600">
            <thead className="bg-gray-100 text-gray-700 font-semibold border-b">
              <tr>
                <th className="p-3">{t("Actions")}</th>
                <th className="p-3 min-w-[320px]" colSpan={2}>{t("Lottery")}</th>
                <th className="p-3">{t("Base Factor")}</th>
                <th className="p-3">{t("Base Amount")}</th>
                <th className="p-3">% {t("Home")}</th>
                <th className="p-3">% {t("4 Hits")}</th>
                <th className="p-3">% {t("5 Hits")}</th>
                <th className="p-3">% {t("6 Hits")}</th>
                <th className="p-3">{t("Numbers")}</th>
                <th className="p-3">{t("Status")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b hover:bg-gray-50 transition">
                  <td className="p-3">
                    <button
                      onClick={() => handleEditClick(item)}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs shadow"
                    >
                      {t("Edit")}
                    </button>
                  </td>
                  <td className="p-3"><img src={getImage('logo_' + item.folder, item.folder) } className='w-12' /></td>
                  <td className="p-3">{item.lottery_name}</td>
                  <td className="p-3">{item.base_amount_factor}</td>
                  <td className="p-3">${item.amount_award_base}</td>
                  <td className="p-3">{item.percentage_home}%</td>
                  <td className="p-3">{item.percentage4}%</td>
                  <td className="p-3">{item.percentage5}%</td>
                  <td className="p-3">{item.percentage6}%</td>
                  <td className="p-3">{item.numbers}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${
                        item.active === 1
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {item.active === 1 ? t('Active') : t('Inactive')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* MODAL / FORMULARIO DE EDICIÓN */}
        {isEditing && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex justify-center items-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-6">
              <h2 className="text-xl font-bold mb-4 border-b pb-2 text-gray-800 flex justify-between">
                {t('Edit lottery')}: {selectedItem.lottery_name} <img src={getImage('logo_' + selectedItem.folder, selectedItem.folder)} className='w-16' />
              </h2>

              {alertMsg && (
                <Alert className="mb-4 fixed z-50 top-[10%] right-[5%] shadow-lg shadow-gray-400"
                  typeTitle={alertType}
                  title={alertType === 'success' ? t('Success') : t('Error')}
                  widthTitleBody="!max-w-[100%]"
                >
                  {
                    (() => {
                      const translationKeys = [
                        'Your bet has been successfully generated, under ticket number',
                      ];
                      const matchingKey = translationKeys.find(key => alertMsg && alertMsg.startsWith(key));
                      if (matchingKey) {
                        const variablePart = alertMsg.substring(matchingKey.length);
                        return (
                          <>
                            {t(matchingKey)}
                            {variablePart}
                          </>
                        );
                      }
                      return t(`${alertMsg}`);
                    })()
                  }
                </Alert>
              )}

              <form onSubmit={handleSave} className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    {t('Multiplier Base Factor')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="base_amount_factor"
                    value={formData.base_amount_factor}
                    onChange={handleInputChange}
                    className="w-full border rounded p-2 text-sm focus:ring focus:ring-blue-300"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    {t('Prize Base Amount (USD)')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="amount_award_base"
                    value={formData.amount_award_base}
                    onChange={handleInputChange}
                    className="w-full border rounded p-2 text-sm focus:ring focus:ring-blue-300"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    % {t('Home Deduction')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="percentage_home"
                    value={formData.percentage_home}
                    onChange={handleInputChange}
                    className="w-full border rounded p-2 text-sm focus:ring focus:ring-blue-300"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    % {t('4 Hits Prize')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="percentage4"
                    value={formData.percentage4}
                    onChange={handleInputChange}
                    className="w-full border rounded p-2 text-sm focus:ring focus:ring-blue-300"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    % {t('5 Hits Prize')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="percentage5"
                    value={formData.percentage5}
                    onChange={handleInputChange}
                    className="w-full border rounded p-2 text-sm focus:ring focus:ring-blue-300"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    % {t('6 Hits Prize')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="percentage6"
                    value={formData.percentage6}
                    onChange={handleInputChange}
                    className="w-full border rounded p-2 text-sm focus:ring focus:ring-blue-300"
                    required
                  />
                </div>

                <div className="flex items-center mt-6">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="active"
                      checked={formData.active === 1}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="text-sm font-semibold text-gray-700">{t('Active')}</span>
                  </label>
                </div>

                <div className="col-span-2 mb-2 text-xs text-gray-600 w-full">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    {t('Note')}
                  </label>
                  <textarea
                    type="text"
                    name="note"
                    maxLength="500"
                    rows="4"
                    value={formData.note}
                    onChange={handleInputChange}
                    className="w-full border rounded p-2 text-sm focus:ring focus:ring-blue-300"
                    placeholder={`${t('Add note')}...`}
                  ></textarea>
                </div>

                <div className="col-span-2 mb-2 text-xs text-gray-600 w-full">
                  <Alert title={t('Description')} typeTitle='info' widthTitleBody='!max-w-[100%]' className='shadow-lg'>
                      <ul className="list-disc pl-5 space-y-1">
                        <li><strong>{t('Multiplier Base Factor')}</strong>: {t('Factor for multiplying the amounts bet, usually expressed as a decimal (e.g., 0.25, 0.15, 0.10, 0.05).')}</li>
                        <li><strong>{t('Prize Base Amount (USD)')}</strong>: {t('Base prize amount referenced in USD.')}</li>
                        <li><strong>{t('Home Deduction')}</strong>: {t('Percentage retained by the house from the bet prize.')}</li>
                        <li><strong>{t('4 Hits Prize')}</strong>: {t('Percentage of the prize awarded for achieving 4 correct hits.')}</li>
                        <li><strong>{t('5 Hits Prize')}</strong>: {t('Percentage of the prize awarded for achieving 5 correct hits.')}</li>
                        <li><strong>{t('6 Hits Prize')}</strong>: {t('Percentage of the prize awarded for achieving 6 correct hits.')}</li>
                        <li><strong>{t('Active')}</strong>: {t('Check if the lottery is active and available for play.')}</li>
                      </ul>
                  </Alert>
                </div>

                <div className="col-span-2 flex justify-end space-x-3 mt-4 border-t pt-4">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 rounded text-sm transition"
                    disabled={saveLoading}
                  >
                    {t('Cancel')}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded text-sm transition shadow flex items-center"
                    disabled={saveLoading}
                  >
                    {saveLoading
                      ? (
                        <>
                          <svg className="animate-spin mr-2 h-4 w-4 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>
                          {t('Saving...')}
                        </>
                      )
                      : t('Save Changes')
                    }
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AuthenticatedLayout>
  );
};

export default BetsConfigManager;
