/**
 * Formatea una fecha según el idioma proporcionado.
 * @param {Date | string} dateStr - La fecha a formatear.
 * @param {string} language - Código del idioma ('es', 'en', etc.)
 * @returns {string} Fecha formateada.
 */
export const formatDate = (dateStr, language = 'es') => {
  if (!dateStr) return '';
  console.log(language);
  const date = new Date(dateStr);

  // Verifica si la fecha es válida
  if (isNaN(date.getTime())) return dateStr;

  if (language === 'es') {
    // Formato Español: DD/MM/YYYY
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(date);
  }

  // Formato Inglés (Standard ISO): YYYY-MM-DD
  // Usamos 'en-CA' porque da el formato YYYY-MM-DD directamente
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
};

export const fixNumber = (value) => {
  if (value !== '00' && parseInt(value) > 0 && parseInt(value) <= 9) {
    return '0' + value;
  }
  return value;
};
