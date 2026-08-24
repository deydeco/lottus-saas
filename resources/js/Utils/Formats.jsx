/**
 * Formatea una fecha según el idioma proporcionado.
 * @param {Date | string} dateStr - La fecha a formatear.
 * @param {string} language - Código del idioma ('es', 'en', etc.)
 * @returns {string} Fecha formateada.
 */
export const formatDate = (dateStr, language = 'es') => {
  if (!dateStr) return '';

  let parsedDateStr = dateStr;
  // Detecta si tiene formato YYYY-MM-DD (sin T ni timezone)
  const isoNoTimeRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (isoNoTimeRegex.test(dateStr)) {
    // Mantiene la zona local haciendo "T00:00" y no "T00:00Z"
    parsedDateStr = dateStr + 'T00:00';
  }

  const date = new Date(parsedDateStr);

  // Verifica si la fecha es válida
  if (isNaN(date.getTime())) return dateStr;

  if (language === 'es') {

    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'America/Caracas', // Fuerza timezone
    }).format(date);
  }

  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'America/Caracas', // Fuerza timezone
  }).format(date);
};

/**
 * Formatea una fecha y hora según el idioma proporcionado.
 * @param {Date | string} dateStr - La fecha a formatear (puede ser string o Date).
 * @param {string} language - Código del idioma ('es', 'en', etc.)
 * @returns {string} Fecha y hora formateada.
 */
export const formatDateTime = (dateStr, language = 'es') => {
  if (!dateStr) return '';

  let parsedDateStr = dateStr;
  // Detecta si tiene formato YYYY-MM-DD (sin T ni timezone)
  const isoNoTimeRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (isoNoTimeRegex.test(dateStr)) {
    parsedDateStr = dateStr + 'T00:00';
  }

  const date = new Date(parsedDateStr);

  if (isNaN(date.getTime())) return dateStr;

  if (language === 'es') {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: 'America/Caracas',
    }).format(date);
  }

  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'America/Caracas',
  }).format(date);
};


export const fixNumber = (value) => {

  if (typeof value === 'string' && value.length === 2) {
    return value;
  } else if (value !== '00' && parseInt(value) > 0 && parseInt(value) <= 9) {
    return '0' + value;
  }
  return value;
};


/**
 * Formatea una cifra numérica según el idioma proporcionado.
 * @param {number|string} amount - La cifra a formatear.
 * @param {string} language - Código de idioma ('es', 'en', etc.)
 * @param {Object} [options] - Opciones para Internationalization API.
 * @returns {string} Cifra formateada.
 */
export const formatAmount = (amount, language = 'es', currency = 0) => {

  const coins = [
    { symbol: ' Bs. ', code: 'VES', locale: 'es-VE', position: 'after' }, // Bolivar
    { symbol: ' $ ', code: 'USD', locale: 'en-US', position: 'before' },   // Dollar
    { symbol: '', code: '', locale: '', position: 'after' } // Bolivar
  ];
  // Take coin data or fallback to first
  const coin = coins[currency] || coins[0];

  if (amount === '') {
    return coin.symbol;
  }

  let num = Number(amount);
  if (isNaN(num)) return amount;


  const opts = {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  };

  // Set locale strictly according to language and currency for correct separators
  const locale = language.startsWith('es')
    ? 'es-VE' // Always use 'es-VE' for Spanish (28.384,14)
    : 'en-US'; // Always use 'en-US' for English (28,384.14)

  // Format number
  const formatted = num.toLocaleString(locale, (currency != 2 ? opts: ''));

  // Custom currency position
  if (coin.position === 'before') {
    return coin.symbol + formatted;
  } else {
    return formatted + coin.symbol;
  }
};

// Devuelve la diferencia de tiempo en formato relativo (español o inglés), usando created_at (string ISO)
export const formatRelativeTime = (dateString, language = 'es') => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();

  const seconds = Math.floor((now - date) / 1000);
  if (isNaN(seconds)) return '';

  const isEs = (language || '').toLowerCase().startsWith('es');

  if (seconds < 60) {
    return isEs ? 'Ahora mismo' : 'Just now';
  }
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    if (isEs) {
      return `${minutes} minuto${minutes !== 1 ? 's' : ''} atrás`;
    } else {
      return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
    }
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    if (isEs) {
      return `${hours} hora${hours !== 1 ? 's' : ''} atrás`;
    } else {
      return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    }
  }
  const days = Math.floor(hours / 24);
  if (days < 30) {
    if (isEs) {
      return `${days} día${days !== 1 ? 's' : ''} atrás`;
    } else {
      return `${days} day${days !== 1 ? 's' : ''} ago`;
    }
  }
  const months = Math.floor(days / 30);
  if (months < 12) {
    if (isEs) {
      return `${months} mes${months !== 1 ? 'es' : ''} atrás`;
    } else {
      return `${months} month${months !== 1 ? 's' : ''} ago`;
    }
  }
  const years = Math.floor(months / 12);
  if (isEs) {
    return `${years} año${years !== 1 ? 's' : ''} atrás`;
  } else {
    return `${years} year${years !== 1 ? 's' : ''} ago`;
  }
};


  /**
   * Recibe un string JSON y retorna el valor como objeto (array o dict).
   * Si el valor es inválido o no es parseable, retorna null.
   * @param {string} value - Un string que representa un JSON válido.
   * @returns {any} El JSON parseado (array u objeto), o null si hay error.
   */

export const parseJsonString = (value) => {
  try {
    return JSON.parse(value);
  } catch (e) {
    return null;
  }
};
