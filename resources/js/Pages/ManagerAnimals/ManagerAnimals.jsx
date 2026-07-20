import React, { useState, useEffect } from 'react';
import { Layers, Lock, Unlock, ShieldAlert, CheckCircle, RefreshCw } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../TranslationContext';
import axios from 'axios';

export default function ManagerAnimals() {
  const { t } = useTranslation();

  const [loterias, setLoterias] = useState([]);
  const [selectedLoteria, setSelectedLoteria] = useState(null);
  const [animalitos, setAnimalitos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [loadingLoterias, setLoadingLoterias] = useState(true);

  // Cargar listado dinámico de loterías
  const fetchLoterias = async () => {
    setLoadingLoterias(true);
    try {
      const response = await axios.get('/manager-animals/list');
      let data = response.data;

      // Nueva lógica para manejar el objeto error del servidor
      if (data && typeof data === "object" && data.error === "Server error" && data.message) {
        setMensaje({
          tipo: 'error',
          texto: data.message
        });
        setLoterias([]);
      }
      // Verificación de respuesta malformada (HTML)
      else if (
        typeof data === 'string' &&
        (
          data.trim().startsWith('<!DOCTYPE html') || data.trim().startsWith('<html')
        )
      ) {
        setMensaje({
          tipo: 'error',
          texto: 'Error: No se pudo obtener las loterías. Intente nuevamente.'
        });
        setLoterias([]);
      } else if (!Array.isArray(data)) {
        setMensaje({
          tipo: 'error',
          texto: 'El servidor no devolvió una lista válida de loterías.'
        });
        setLoterias([]);
      } else {
        setLoterias(data);
        // Si no hay ninguna seleccionada aún, seleccionar la primera
        if (data.length > 0 && !selectedLoteria) {
          setSelectedLoteria(data[0].id);
        }
      }
    } catch (error) {
      // Manejar errores HTTP que traen respuesta en response.data como: {error, message}
      if (error.response && error.response.data && typeof error.response.data === 'object' && error.response.data.error && error.response.data.message) {
        setMensaje({
          tipo: 'error',
          texto: error.response.data.message
        });
      } else {
        setMensaje({
          tipo: 'error',
          texto: 'Ocurrió un error al cargar las loterías. Verifique su conexión.'
        });
      }
      setLoterias([]);
    } finally {
      setLoadingLoterias(false);
    }
  };

  // Pedir loterías al cargar el componente
  useEffect(() => {
    fetchLoterias();
    // eslint-disable-next-line
  }, []);

  // Cargar animalitos según lotería seleccionada
  const fetchAnimalitos = async () => {
    if (!selectedLoteria) return;
    setLoading(true);
    try {
      const response = await axios.get('/manager-animals', {
        params: { lotto_id: selectedLoteria }
      });
      let animalData = response.data;

      // Detectar respuesta HTML
      if (
        typeof animalData === 'string' &&
        (
          animalData.trim().startsWith('<!DOCTYPE html') ||
          animalData.trim().startsWith('<html')
        )
      ) {
        setMensaje({
          tipo: 'error',
          texto: 'Error de datos: La respuesta del servidor no es válida. Por favor intente nuevamente o reporte el problema.'
        });
        setAnimalitos([]);
      } else if (!Array.isArray(animalData)) {
        setMensaje({
          tipo: 'error',
          texto: 'No se pudo obtener la lista de animalitos. Intente nuevamente.'
        });
        setAnimalitos([]);
      } else {
        setAnimalitos(animalData);
      }
    } catch (error) {
      setMensaje({
        tipo: 'error',
        texto: 'Ocurrió un error al cargar los animalitos. Por favor, verifique su conexión e intente nuevamente.'
      });
      setAnimalitos([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedLoteria !== null) {
      fetchAnimalitos();
    }
    // eslint-disable-next-line
  }, [selectedLoteria]);

  // Alternar bloqueo/desbloqueo
  const handleToggleBloqueo = async (animalito) => {
    setActionLoadingId(animalito.id);
    const nuevoEstado = !animalito.isBlocked;
    try {
      const response = await axios.put('/manager-animals/toggle', {
        lotto_id: selectedLoteria,
        number: animalito.number,
        is_blocked: nuevoEstado
      });

      if (response.data && response.data.success) {
        setAnimalitos(prev =>
          Array.isArray(prev)
            ? prev.map(item => item.id === animalito.id ? { ...item, isBlocked: nuevoEstado } : item)
            : []
        );
        setMensaje({
          tipo: 'success',
          texto: `El animalito ${animalito.number} - ${animalito.name} ha sido ${nuevoEstado ? 'BLOQUEADO' : 'DESBLOQUEADO'} correctamente.`
        });
        setTimeout(() => setMensaje(null), 3000);
      } else if (
        response.data &&
        (typeof response.data === 'string') &&
        (
          response.data.trim().startsWith('<!DOCTYPE html') ||
          response.data.trim().startsWith('<html')
        )
      ) {
        setMensaje({
          tipo: 'error',
          texto: 'Error inesperado del servidor. Por favor recargue la página o reporte el problema.'
        });
      }
    } catch (error) {
      setMensaje({
        tipo: 'error',
        texto: 'Ocurrió un error al procesar la solicitud.'
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
        </h2>
      }
    >
      <Head title={t("Manager Animals")} />
      <div>
        <div className="p-6 bg-gray-50 min-h-screen font-sans text-slate-800">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 pb-4 border-b border-gray-200 gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0f2447] flex items-center gap-2">
                <Layers className="w-5 h-5" /> Matriz de Control de Admisión
              </h2>
              <p className="text-xs text-gray-500">Bloquea o desbloquea números en tiempo real para impedir nuevas apuestas.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-500 uppercase">Lotería:</span>
              {loadingLoterias ? (
                <span className="text-xs text-gray-400 flex items-center gap-1"><RefreshCw className="w-3 h-3 animate-spin" />Cargando...</span>
              ) : (
                <select
                  value={selectedLoteria || ''}
                  onChange={(e) => setSelectedLoteria(Number(e.target.value))}
                  className="border border-gray-200 rounded-lg p-2 text-xs font-semibold bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0f2447]"
                  disabled={loterias.length === 0}
                >
                  <option value="" disabled>Seleccione una lotería</option>
                  {loterias.map((loteria) => (
                    <option key={loteria.id} value={loteria.id}>
                      {loteria.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          {/* Notificaciones de Feedback rápido */}
          {mensaje && (
            <div className={`p-3 mb-4 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              mensaje.tipo === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-red-50 border border-red-200 text-red-800'
            }`}>
              {mensaje.tipo === 'success' ? <CheckCircle className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
              {mensaje.texto}
            </div>
          )}
          {/* Estado de carga principal */}
          {loading ? (
            <div className="flex flex-col items-center justify-center p-20 bg-white rounded-xl border border-gray-100 shadow-sm">
              <RefreshCw className="w-8 h-8 text-[#0f2447] animate-spin mb-2" />
              <span className="text-sm text-gray-500 font-medium">Cargando tablero de control...</span>
            </div>
          ) : (
            Array.isArray(animalitos) && animalitos.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-9 gap-4">
                {animalitos.map((animal) => {
                  const isBlocked = animal.isBlocked;
                  const isProcessing = actionLoadingId === animal.id;
                  return (
                    <div
                      key={animal.id}
                      className={`relative bg-white rounded-xl border p-3 flex flex-col items-center justify-between transition-all shadow-sm ${
                        isBlocked
                          ? 'border-red-200 bg-red-50/40 opacity-75 shadow-none'
                          : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                      }`}
                    >
                      {/* Badge superior con el Nombre */}
                      <span className={`text-[11px] font-bold uppercase tracking-wide truncate w-full text-center mb-1 ${
                        isBlocked ? 'text-red-700' : 'text-slate-700'
                      }`}>
                        {animal.name}
                      </span>
                      {/* Contenedor de Imagen de Animalito */}
                      <div className="w-14 h-14 my-2 relative flex items-center justify-center bg-gray-50 rounded-full border border-gray-100 overflow-hidden">
                        <img
                          src={animal.image ? `/storage/${animal.image}` : '/images/placeholder.jpg'}
                          alt={animal.name}
                          className={`w-12 h-12 object-contain transition-transform ${isBlocked ? 'grayscale scale-90' : 'hover:scale-110'}`}
                        />
                        {isBlocked && (
                          <div className="absolute inset-0 bg-red-600/10 flex items-center justify-center rounded-full">
                            <Lock className="w-5 h-5 text-red-600 drop-shadow-sm" />
                          </div>
                        )}
                      </div>
                      {/* Número Inferior de Identificación */}
                      <div className="font-mono font-black text-sm px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-800 shadow-inner mb-3">
                        {animal.number}
                      </div>
                      {/* Botón de Acción de Bloqueo/Desbloqueo */}
                      <button
                        onClick={() => handleToggleBloqueo(animal)}
                        disabled={isProcessing}
                        className={`w-full py-1 px-2 rounded-lg text-[10px] font-bold uppercase transition-all flex items-center justify-center gap-1.5 border select-none ${
                          isProcessing
                            ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                            : isBlocked
                            ? 'bg-white text-emerald-600 border-emerald-200 hover:bg-emerald-50'
                            : 'bg-white text-red-600 border-red-200 hover:bg-red-50'
                        }`}
                      >
                        {isProcessing ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : isBlocked ? (
                          <>
                            <Unlock className="w-3 h-3" /> Habilitar
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" /> Bloquear
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-10 text-gray-400 text-sm">
                {Array.isArray(animalitos) && animalitos.length === 0
                  ? "No hay animalitos para mostrar."
                  : "Ha ocurrido un error con la lista de animalitos."}
              </div>
            )
          )}
        </div>
      </div>
    </AuthenticatedLayout>
  );
}
