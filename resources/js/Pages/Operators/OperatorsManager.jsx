import React, { useState, useEffect } from 'react';
import axios from 'axios';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../TranslationContext';

export default function OperatorsManager() {
  const [operators, setOperators] = useState([]);
  const [form, setForm] = useState({ name: '', username: '', password: '', status: 'active' });
  const [editingId, setEditingId] = useState(null);
  const [showPassword, setShowPassword] = useState(false); // Estado para mostrar/ocultar contraseña
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { t, language } = useTranslation();

  // Cargar operadores al montar el componente
  useEffect(() => {
    fetchOperators();
  }, []);

  const fetchOperators = async () => {
    try {
      const response = await axios.get('/operators');
      setOperators(response.data);
    } catch (err) {
      setError(t('Error loading operators.'));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editingId) {
        // Actualizar
        const response = await axios.put(`/operators/${editingId}`, form);
        setSuccess(response.data.message);
      } else {
        // Crear
        const response = await axios.post('/operators', form);
        setSuccess(response.data.message);
      }

      // Limpiar formulario y recargar lista
      setForm({ name: '', username: '', password: '', status: 'active' });
      setEditingId(null);
      setShowPassword(false);
      fetchOperators();
    } catch (err) {
      setError(err.response?.data?.message || t('An error occurred while saving.'));
    }
  };

  const handleEdit = (operator) => {
    setEditingId(operator.id);
    setForm({
      name: operator.name,
      username: operator.username,
      password: '', // La contraseña se deja vacía por seguridad al editar
      status: operator.status
    });
    setShowPassword(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('Are you sure you want to delete this operator?'))) return;

    try {
      const response = await axios.delete(`/operators/${id}`);
      setSuccess(response.data.message);
      fetchOperators();
    } catch (err) {
      setError(t('Could not delete the operator.'));
    }
  };

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800 flex items-center gap-2">
          <FontAwesomeIcon icon="user-shield" /> {t('Operators Management')}
        </h2>
      }
    >
      <Head title={t('Operators Management')} />

      <div className="py-12 max-w-7xl mx-auto sm:px-6 lg:px-8 space-y-6">

        {/* Mensajes de Alerta */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 text-red-700 rounded-md shadow-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-green-50 border-l-4 border-green-500 p-4 text-green-700 rounded-md shadow-sm">
            {success}
          </div>
        )}

        {/* Contenedor Principal Estilo Tarjeta */}
        <div className="bg-white overflow-hidden shadow-xl sm:rounded-2xl border border-gray-100">

          {/* Cabecera de la Tarjeta */}
          <div className="bg-[#0b1b3d] text-white px-6 py-5">
            <h3 className="text-lg font-bold">
              {editingId ? t('Edit Operator') : t('Operator Registration Process')}
            </h3>
            <p className="text-sm text-gray-300">
              {editingId ? t('Modify the data of the selected operator.') : t('Enter the data to create a new operator access.')}
            </p>
          </div>

          {/* Formulario */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('Name')}</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  placeholder={t('Ex. John Doe')}
                  className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm py-2.5 px-3 border"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('Username')}</label>
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  required
                  placeholder="operator_user"
                  className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm py-2.5 px-3 border"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('Password')} {editingId && <span className="text-xs text-gray-500 font-normal">({t('Optional')})</span>}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    {...(!editingId && { required: true })}
                    placeholder="••••••••"
                    className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm py-2.5 pl-3 pr-10 border"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                  >
                    <FontAwesomeIcon icon={showPassword ? 'eye-slash' : 'eye'} />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('Status')}</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: String(e.target.value) })}
                  className="w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm py-2.5 px-3 border bg-white"
                >
                  <option value='active'>{t('¡Active!')}</option>
                  <option value='inactive'>{t('Inactive')}</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
              {editingId && (
                <button
                  type="button"
                  onClick={() => { setEditingId(null); setForm({ name: '', username: '', password: '', status: 'active' }); setShowPassword(false); }}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg text-sm transition-colors"
                >
                  {t('Cancel')}
                </button>
              )}
              <button
                type="submit"
                className="px-5 py-2 bg-[#d32f2f] hover:bg-[#b71c1c] text-white font-medium rounded-lg text-sm shadow-sm transition-colors"
              >
                {editingId ? t('Update Operator') : t('Create Operator')}
              </button>
            </div>
          </form>
        </div>

        {/* Tabla de Listado Estilizada */}
        <div className="bg-white overflow-hidden shadow-xl sm:rounded-2xl border border-gray-100 p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">{t('Operators List')}</h3>

          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
              <thead className="bg-gray-100 text-gray-700 uppercase text-xs tracking-wider font-semibold">
                <tr>
                  <th className="px-6 py-3">{t('ID')}</th>
                  <th className="px-6 py-3">{t('Name')}</th>
                  <th className="px-6 py-3">{t('Username')}</th>
                  <th className="px-6 py-3">{t('Status')}</th>
                  <th className="px-6 py-3 text-center">{t('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white text-gray-600">
                {operators.length > 0 ? (
                  operators.map((op) => (
                    <tr key={op.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-medium text-gray-900">{op.id}</td>
                      <td className="px-6 py-4">{op.name}</td>
                      <td className="px-6 py-4 text-indigo-600 font-medium">{op.username}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          op.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {op.status === 'active' ? t('¡Active!') : t('Inactive')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center space-x-2">
                        <button
                          onClick={() => handleEdit(op)}
                          className="px-3 py-1.5 bg-amber-400 hover:bg-amber-500 text-white text-xs font-semibold rounded-md shadow-sm transition-colors"
                        >
                          {t('Edit')}
                        </button>
                        <button
                          onClick={() => handleDelete(op.id)}
                          className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-md shadow-sm transition-colors"
                        >
                          {t('Delete')}
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-gray-400">
                      {t('No operators registered.')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </AuthenticatedLayout>
  );
}
