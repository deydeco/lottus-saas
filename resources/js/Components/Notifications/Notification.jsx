import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useTranslation } from '../../TranslationContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import NavLink from '@/Components/NavLink';
import { formatRelativeTime } from "@/Utils/Formats";
import axios from 'axios';

// Configuración de estilos e íconos por tipo de notificación
const NOTIFICATION_STYLES = {
  success: { bg: 'bg-green-100', text: 'text-green-600', icon: 'check-circle' },
  error: { bg: 'bg-red-100', text: 'text-red-600', icon: 'time-circle' },
  deposit: { bg: 'bg-blue-100', text: 'text-blue-600', icon: 'bank' },
  withdrawal: { bg: 'bg-red-100', text: 'text-red-500', icon: 'wallet' },
  alert: { bg: 'bg-amber-100', text: 'text-amber-600', icon: 'warning' },
  default: { bg: 'bg-gray-100', text: 'text-gray-500', icon: 'info' },
};

export default function HeaderNotifications() {
  const { t, language } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const dropdownRef = useRef(null);

  // Use window.route if available (from Ziggy/Laravel plugin)
  const getRoute = (...args) => {
    if (typeof window !== "undefined" && typeof window.route === "function") {
      return window.route(...args);
    }
    // fallback: just use a hash anchor or fallback URI
    if (args[0] === 'notifications') return '/notifications';
    return '#';
  };

  const splitChain = (value) => {
    if (!value) return t("No description");
    const [first, ...rest] = value.split("#");
    return [t(first), rest.length > 0 ? "#" + rest.join("#") : ""].join("");
  };

  // Evita duplicadas con un flag de control
  const notificationsRequestInProgress = useRef(false);

  const getNotifications = async () => {
    // Si ya existe una petición en curso, no dispares otra
    if (notificationsRequestInProgress.current) return;
    notificationsRequestInProgress.current = true;
    try {
      const apiUrl = '/notification';
      const response = await axios.get(apiUrl);
      setNotifications(response.data);
    } finally {
      notificationsRequestInProgress.current = false;
    }
  };

  useEffect(() => {
    getNotifications();
  }, []);

  const clearNotification = async (id) => {
    const apiUrl = `/clear-notification?id=${id}`;
    const response = await axios.patch(apiUrl);

    if (response?.data?.success) {
      setNotifications(response?.data?.[0]?.original);
    }
  }

  const clearNotificationsAll = async () => {
    const apiUrl = `/clear-notifications-all`;
    const response = await axios.patch(apiUrl);

    if (response?.data?.success) {
      setNotifications([]);
    }
  }

  const readNotificationsAll = async () => {
    const apiUrl = `/read-notifications-all`;
    const response = await axios.patch(apiUrl);
    if (response?.data?.success) {
      setNotifications(response?.data?.[0]?.original);
    }
  }

  const readNotifications = async (id) => {
    const apiUrl = `/read-notification/?id=${id}`;
    const response = await axios.patch(apiUrl);
    if (response?.data?.success) {
      setNotifications(response?.data?.[0]?.original);
      // Redireccionar si deseas:
      // window.location.href = getRoute('notifications');
    }
  }
  // 1. Obtener y limitar a las últimas 20 notificaciones
  const latestNotifications = useMemo(() => {
    if (!Array.isArray(notifications)) return [];
    // Clonamos y revertimos si quieres ver las más recientes primero (asumiendo que vienen ordenadas por ID)
    return [...notifications].slice(-20).reverse();
  }, [notifications]);

  // 2. Contador seguro de mensajes no leídos (sobre el total disponible)
  const unreadCount = useMemo(() => {
    if (!Array.isArray(notifications)) return 0;
    return notifications.filter(n => n && !n.read).length;
  }, [notifications]);

  // Cierre del dropdown al hacer clic afuera
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      getNotifications();
    }
    document.addEventListener('mousedown', handleClickOutside, true);
    return () => document.removeEventListener('mousedown', handleClickOutside, true);
  }, [isOpen]);


  // Acción para marcar todas como leídas
  const markAllAsRead = () => {
    readNotificationsAll();
  };

  // Acción para limpiar el listado
  const clearAll = () => {
    clearNotificationsAll();
  };

  return (
    <div className="relative inline-block text-left mt-2" ref={dropdownRef}>
      {/* Botón de la Campana */}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className={`relative text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 focus:outline-none transition-colors hover:opacity-50 dark:hover:bg-gray-800 ${isOpen ? 'opacity-100': ''}`}

        aria-label={t("Notifications")}
      >
        <FontAwesomeIcon icon="bell" className={`text-white text-2xl ml-4 ${isOpen ? '!text-blue-200': ''}`} />

        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white dark:ring-gray-900 animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Menú Desplegable (Dropdown) */}
      {isOpen && (
        <div className="fixed lg:absolute right-0 mt-2 w-80 sm:w-96 origin-top-right rounded-xl bg-white dark:bg-gray-900 shadow-2xl ring-1 ring-black ring-opacity-5 z-50 overflow-hidden border border-gray-100 dark:border-gray-800 transition-all">

          {/* Cabecera del Dropdown */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-gray-900 dark:text-white uppercase tracking-wider">{t("Notifications")}</span>
              {unreadCount > 0 && (
                <span className="bg-red-100 text-red-600 text-[11px] flex font-semibold px-2 py-0.5 rounded-full dark:bg-red-900/30 dark:text-red-400">
                  {unreadCount} <span className=" ms-1">{t("new")}{ unreadCount > 1 ? 's' : ''}</span>
                </span>
              )}
            </div>
            {notifications.length > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 font-medium hover:underline focus:outline-none"
                type="button"
              >
                {t("Mark all as read")}
              </button>
            )}
          </div>

          {/* Cuerpo - Contenedor con Scroll para las 20 notificaciones */}
          <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800 custom-scrollbar">
            {latestNotifications.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-400 dark:text-gray-500 flex flex-col items-center gap-2">
                <FontAwesomeIcon icon="bell-slash" className="material-icons-outlined text-4xl text-gray-300" />
                {t("No notifications")}
              </div>
            ) : (
              latestNotifications.map((notif) => {
                if (!notif || !notif.id) return null;
                const styles = NOTIFICATION_STYLES[notif.type] || NOTIFICATION_STYLES.default;

                return (
                  <div
                    key={notif.id}
                    className={`flex items-start gap-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors ${!notif.read ? 'bg-blue-50/30 dark:bg-blue-900/10' : ''}`}
                  >
                    {/* Círculo del Ícono adaptativo */}
                    <div className={`flex-shrink-0 w-9 h-9  rounded-full flex items-center justify-center ${styles.bg} ${styles.text}`}>
                      <FontAwesomeIcon className="material-icons text-xl" icon={styles.icon} />
                    </div>

                    {/* Detalles de la notificación */}

                      <div className="flex-1 min-w-0 cursor-pointer">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-sm text-gray-900 dark:text-gray-100 truncate ${!notif.read ? 'font-bold' : 'font-medium'}`}>
                            {t(notif.title) || t("Untitled")}
                          </p>
                          {!notif.read && (
                            <span className="me-auto w-2 h-2 mt-1.5 bg-blue-600 rounded-full" />
                          )}
                          <FontAwesomeIcon icon="times-circle" className='text-gray-200 hover:text-gray-500 float-end' onClick={ () => clearNotification(notif.id) } />
                        </div>
                        <NavLink
                          href={getRoute('notifications', { notifId: notif.id })}
                          active={
                            (typeof window !== "undefined" && typeof window.route === "function")
                              ? window.route().current('notifications')
                              : false
                          }
                          onClick={() => readNotifications(notif.id)}
                          className='contents'
                        >

                            <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 mt-0.5 leading-relaxed">
                              {t(splitChain(notif.description))}
                            </p>
                            <span className="text-[10px] text-gray-400 dark:text-gray-500 block mt-1.5 font-medium tracking-wide">
                              {formatRelativeTime(notif.created_at, language)}
                          </span>
                        </NavLink>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer del Dropdown */}
          {notifications.length > 0 && (
            <div className="border-t border-gray-100 dark:border-gray-800 p-2 bg-gray-50/30 dark:bg-gray-800/30 flex gap-2">
              <button
                onClick={clearAll}
                className="text-xs text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 font-medium w-full py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-center transition-colors"
                type="button"
              >
                {t("Clear all")}
              </button>
            </div>
          )}
          <NavLink
            href={getRoute('notifications')}
            active={
              (typeof window !== "undefined" && typeof window.route === "function")
                ? window.route().current('notifications')
                : false
            }
            onClick={()=> readNotifications(0) }
            className='ms-2 text-xs !text-blue-500 hover:!text-blue-800'
          >
            {t("See all notifications")}
          </NavLink>
        </div>
      )}
    </div>
  );
}
