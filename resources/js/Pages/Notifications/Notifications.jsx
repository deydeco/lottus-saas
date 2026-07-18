import React, { useState, useEffect, useMemo } from 'react';
import PropTypes from 'prop-types';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, usePage } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../TranslationContext';
import { formatRelativeTime } from "@/Utils/Formats";
import axios from 'axios';

// Estilos e iconos por tipo de notificación, similar a Notification.jsx
const NOTIFICATION_STYLES = {
  success: { bg: 'bg-green-100', text: 'text-green-600', icon: 'check-circle' },
  error: { bg: 'bg-red-100', text: 'text-red-600', icon: 'time-circle' },
  deposit: { bg: 'bg-blue-100', text: 'text-blue-600', icon: 'bank' },
  withdrawal: { bg: 'bg-red-100', text: 'text-red-500', icon: 'wallet' },
  alert: { bg: 'bg-amber-100', text: 'text-amber-600', icon: 'warning' },
  default: { bg: 'bg-gray-100', text: 'text-gray-500', icon: 'info' },
};

function notificationKey(notif, idx) {
  if (notif.id !== undefined && notif.id !== null) {
    return `notif-${notif.id}`;
  }
  const parts = [];
  if (notif.created_at) parts.push(notif.created_at);
  if (notif.title) parts.push(notif.title);
  if (notif.type) parts.push(notif.type);
  parts.push(idx);
  return parts.join('-');
}

// Componente NotificationItem para usar PropTypes para validar las props
function NotificationItem({ notif, idx, isSelected, rea, clearNotification, t, readNotification, language, splitChain }) {
  const styles = NOTIFICATION_STYLES[notif.type] || NOTIFICATION_STYLES.default;

  return (
    <div
      key={notificationKey(notif, idx)}
      onClick={() => rea(notif.id)}
      className={`flex gap-4 p-4 border-b cursor-pointer transition-colors relative items-start ${
        isSelected ? 'bg-blue-50/70 border-r-4 border-r-blue-500' : 'hover:bg-gray-50'
      }`}
    >
      {/* Botón de eliminar */}
      <button
        type="button"
        onClick={e => {
          e.stopPropagation();
          clearNotification(notif.id);
        }}
        className="absolute top-4 right-2 text-gray-300 hover:text-gray-500 transition-colors"
        title={t('Delete')}
      >
        <FontAwesomeIcon icon="times-circle" size="md" />
      </button>
      {/* Icon adaptativo */}
      <div className={`flex-shrink-0 mt-1 w-9 h-9 rounded-full flex items-center justify-center ${styles.bg} ${styles.text}`}>
        <FontAwesomeIcon className="material-icons text-xl" icon={styles.icon} />
      </div>
      {/* Detalles */}
      <div
        className="flex-1 min-w-0"
        onClick={e => {
          e.stopPropagation();
          if (!isSelected) {
            rea(notif.id);
            readNotification(notif.id);
          }
        }}
      >
        <div className="flex justify-between items-baseline mb-1">
          <h3 className={`text-sm truncate pr-4 ${!notif.read ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
            {t(notif.title)}
            {/* Indicador de no leído */}
            {!notif.read && (
              <div className="inline-block ml-2 w-2 h-2 bg-blue-500 rounded-full"></div>
            )}
          </h3>
        </div>
        <p className="text-xs text-slate-500 line-clamp-2 mb-1">{t(splitChain(notif.description)) || t("No description")}</p>
        <span className="text-[10px] text-slate-400">{formatRelativeTime(notif.created_at, language)}</span>
      </div>
    </div>
  );
}

// Validación con propTypes para notificación individual
NotificationItem.propTypes = {
  notif: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    type: PropTypes.string,
    title: PropTypes.string,
    description: PropTypes.string,
    details: PropTypes.string,
    read: PropTypes.bool,
    time_label: PropTypes.string,
    date: PropTypes.string,
    created_at: PropTypes.string,
  }).isRequired,
  idx: PropTypes.number.isRequired,
  isSelected: PropTypes.bool.isRequired,
  rea: PropTypes.func.isRequired,
  clearNotification: PropTypes.func.isRequired,
  readNotification: PropTypes.func.isRequired,
  t: PropTypes.func.isRequired,
  language: PropTypes.string,
  splitChain: PropTypes.func.isRequired,
};

export default function Notifications() {
  const { t, language } = useTranslation();
  const [notifications, setNotifications] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [filter] = useState('todas');
  const [loading, setLoading] = useState(true);

  // --- NUEVO: obtener el parámetro notifId desde la querystring ---
  // O desde props por Inertia si lo mandas así.
  // Si lo envías por querystring (ejemplo: /notifications?notifId=123)
  function getNotifIdFromQuery() {
    if (typeof window === 'undefined') return 0;
    const params = new URLSearchParams(window.location.search);
    const notifIdParam = params.get('notifId');
    if (!notifIdParam) return 0;
    const num = Number(notifIdParam);
    return Number.isNaN(num) ? notifIdParam : num;
  }

  // Por si lo recibes por props (Inertia responde con props)
  const inertiaPage = usePage();
  const notifIdFromProps =
    inertiaPage?.props?.notifId !== undefined && inertiaPage?.props?.notifId !== null
      ? inertiaPage.props.notifId
      : undefined;

  // Preferencia: primero props (si existe), después query, después 0
  const notifId = notifIdFromProps !== undefined ? notifIdFromProps : getNotifIdFromQuery();

  const splitChain = (value) => {
    if (!value) return t("No description");
    const [first, ...rest] = value.split("#");
    return [t(first), rest.length > 0 ? "#" + rest.join("#") : ""].join("");
  };

  // Fetch notifications from API on mount (como HeaderNotifications)
  const getNotifications = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/notification');
      setNotifications(res.data);
      // Selecciona la primera por defecto
      let firstWithId = null;
      if (Array.isArray(res.data)) {
        firstWithId = res.data.find(n => n && n.id !== undefined && n.id !== null);
      }
      setSelectedId(firstWithId?.id ?? null);
    } catch (error) {
      console.error(error);
      setNotifications([]);
      setSelectedId(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    (async () => {
      await getNotifications();
      if (notifId !== 0 && notifId !== null && notifId !== undefined) {
        setSelectedId(notifId);
        readNotification(notifId);
      }
    })();
  }, [notifId]);

  // Actions from API (adaptados de Notification.jsx)
  const clearNotification = async id => {
    try {
      const response = await axios.patch(`/clear-notification?id=${id}`);
      if (response?.data?.success) {
        setNotifications(response?.data?.[0]?.original ?? []);
        // Si la notificación actual era la seleccionada y ya no existe, limpiamos el detalle
        const clearedNotifs = Array.isArray(response?.data?.[0]?.original)
          ? response?.data?.[0]?.original
          : [];
        if (!clearedNotifs.some(n => n.id === selectedId)) {
          setSelectedId(null);
        }
      }
    } catch (error) {
      console.error(error);
    }
  };

  const clearNotificationsAll = async () => {
    try {
      const response = await axios.patch('/clear-notifications-all');
      if (response?.data?.success) {
        setNotifications([]);
        setSelectedId(null);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const readNotificationsAll = async () => {
    try {
      const response = await axios.patch('/read-notifications-all');
      if (response?.data?.success) {
        setNotifications(response?.data?.[0]?.original ?? []);
      }
    } catch (error) {
      console.error(error);
    }
  };

  // Usando la validación de PropTypes se mantiene igual el método
  const readNotification = async id => {
    try {
      const response = await axios.patch(`/read-notification/?id=${id}`);
      if (response?.data?.success) {
        setNotifications(response?.data?.[0]?.original ?? []);
        // If the notification being marked as read is currently selected and now appears as read, keep selection.
        if (
          Array.isArray(response?.data?.[0]?.original) &&
          selectedId === id
        ) {
          const selected = response.data[0].original.find(n => n.id === id);
          if (selected && selected.read !== true) {
            setSelectedId(null);
          }
        }
      }
    } catch (error) {
      console.error(error);
    }
  };

  // Filtro computado (máximo 20 últimas)
  const filteredNotifications = useMemo(() => {
    const notifs = Array.isArray(notifications) ? notifications : [];
    if (filter === 'todas') return [...notifs].slice(-20).reverse();
    return notifs.filter(n => n.type === filter).slice(-20).reverse();
  }, [notifications, filter]);

  // Contador de no leídas
  const unreadCount = useMemo(
    () =>
      (Array.isArray(notifications) ? notifications : []).filter(n => n && !n.read).length,
    [notifications]
  ) || 0;

  // Actualiza la notificación seleccionada si el listado cambia
  useEffect(() => {
    if (!selectedId && Array.isArray(notifications) && notifications.length > 0) {
      const firstWithId = notifications.find(n => n.id !== undefined && n.id !== null);
      setSelectedId(firstWithId?.id ?? null);
    }
  }, [notifications, selectedId]);

  const activeNotification = useMemo(() => {
    if (!selectedId) return null;
    return (Array.isArray(notifications) ? notifications : []).find(n => n.id === selectedId) || null;
  }, [notifications, selectedId]);

  // Acciones para UI
  const handleMarkAllAsRead = () => readNotificationsAll();

  const handleClearAll = () => clearNotificationsAll();

  const handleToggleReadStatus = async notif => {
    if (!notif || !notif.id) return;
    // Si ya está leída, márcala como no leída NO SOPORTADO en API, solo marca como leída
    if (!notif.read) await readNotification(notif.id);
  };

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          <FontAwesomeIcon icon="comment" /> {t('My notifications')}
        </h2>
      }
    >
      <Head title={t('My notifications')} />

      <div className="w-full max-w-7xl mx-auto p-6 bg-white mt-6 rounded-lg text-slate-800">
        {/* Encabezado */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b pb-4 mb-6">
          <div className="flex gap-2 mt-4 md:mt-0">
            <button
              type="button"
              onClick={handleMarkAllAsRead}
              disabled={notifications.length === 0}
              className="px-4 py-1 text-xs lg:text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors disabled:opacity-50"
            >
              {t('Mark all as read')}
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              disabled={notifications.length === 0}
              className="px-4 py-1 text-xs lg:text-sm font-medium text-white bg-red-500 hover:bg-red-600 rounded-lg transition-colors disabled:opacity-50"
            >
              {t('Clear all')}
            </button>
          </div>
        </div>

        {/* Panel principal (dividido) */}
        <div className="text-sm text-gray-500 flex justify-between">
          <div className="ms-2">
            {t('Notifications')}: <span className="text-blue-700">{notifications.length}</span>
          </div>
          <div className={`me-2 ${unreadCount > 0 ? '' : 'hidden'}`}>
            {t('Unread')}: <span className="text-blue-700">{unreadCount}</span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 h-[600px]">
          {/* Panel Izquierdo: Lista de Notificaciones */}
          <div className="md:col-span-5 bg-white border rounded-xl shadow-sm overflow-y-auto flex flex-col relative">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 p-4">
                <FontAwesomeIcon icon="spinner" className="animate-pulse text-2xl animate-spin-slow" />
                <p className="mt-2 text-sm">{t('Loading...')}</p>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 p-4">
                <FontAwesomeIcon icon="bell-slash" className="text-3xl mb-2" />
                <p className="mt-2 text-sm">{t('No notifications')}</p>
              </div>
            ) : (
              filteredNotifications.map((notif, idx) => {
                if (!notif || !notif.id) return null;
                return (
                  <NotificationItem
                    key={notificationKey(notif, idx)}
                    notif={notif}
                    idx={idx}
                    isSelected={selectedId === notif.id}
                    rea={setSelectedId}
                    clearNotification={clearNotification}
                    readNotification={readNotification}
                    language={language}
                    t={t}
                    splitChain={splitChain}
                  />
                );
              })
            )}
          </div>

          {/* Panel Derecho: Vista Detalle */}
          <div className="md:col-span-7 bg-white border rounded-xl shadow-sm p-6 flex flex-col justify-between">
            {activeNotification ? (
              <div className="h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        (NOTIFICATION_STYLES[activeNotification.type] || NOTIFICATION_STYLES.default).bg
                      } ${(NOTIFICATION_STYLES[activeNotification.type] || NOTIFICATION_STYLES.default).text}`}
                    >
                      <FontAwesomeIcon
                        className="text-2xl"
                        icon={
                          (NOTIFICATION_STYLES[activeNotification.type] || NOTIFICATION_STYLES.default).icon
                        }
                      />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">{t(activeNotification.title)}</h2>
                      <p className="text-xs text-slate-400">
                        {formatRelativeTime(activeNotification.created_at, language)}
                      </p>
                    </div>
                  </div>
                  <hr className="my-4 border-gray-100" />
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{t('Summary')}</h4>
                      <p className="text-sm font-medium text-slate-700 mt-1">{t(splitChain(activeNotification.description))}</p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{t('Additional details')}</h4>
                      <p className="text-sm text-slate-600 bg-slate-50 p-4 rounded-lg mt-1 border leading-relaxed">
                        {activeNotification.details}
                      </p>
                    </div>
                  </div>
                </div>
                {/* Botones de acción contextuales */}
                <div className="flex gap-2 border-t pt-4 mt-6">
                  {/* Marcar como leída solo si es posible desde API */}
                  {!activeNotification.read && (
                    <button
                      type="button"
                      onClick={() => handleToggleReadStatus(activeNotification)}
                      className="px-4 py-2 border rounded-lg text-sm font-medium hover:bg-gray-50"
                    >
                      {t('Mark as read')}
                    </button>
                  )}

                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <FontAwesomeIcon icon="comment" className="text-4xl" />
                <p className="mt-2 text-sm">{t('Select a notification to see details')}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AuthenticatedLayout>
  );
}
