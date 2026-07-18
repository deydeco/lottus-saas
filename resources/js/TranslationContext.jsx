import React, { createContext, useState, useContext, useEffect } from 'react';
import translations from './translations.json';
import axios from 'axios';

const TranslationContext = createContext();

export const TranslationProvider = ({ children }) => {
  const [error, setError] = useState(null);
  const saveLanguage = async (lang) => {
    try {
      const apiUrl = `/change-language`;
      const response = await axios.post(apiUrl, { 'lang': lang });
    } catch (e) {
      console.error("Fallo al cargar los datos:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;

      setError(`Error al cargar. ${errorMessage}`);
    }
  };

  const fetchLanguage = async () => {
    try {
      const apiUrl = '/load-language';
      const response = await axios.get(apiUrl);
      const user = response.data.user;
      localStorage.setItem('lang', user.language);
    }
    catch (e) {
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar. ${errorMessage}`);
    }
  };

  useEffect(() => {
    fetchLanguage();
  });

  // 1. Inicializamos buscando en localStorage, si no existe, por defecto 'es'
  const [language, setLanguage] = useState(localStorage.getItem('lang') || 'es');

  // 2. Esta función cambia el estado Y lo guarda en el navegador
  const changeLanguage = (newLang) => {
    setLanguage(newLang);
    localStorage.setItem('lang', newLang);
    saveLanguage(newLang);
  };

  const t = (key) => {
    if (language === 'es') {
      return translations[key] || key;
    }
    return key;
  };

  return (
    // 3. Pasamos 'changeLanguage' en el value en lugar de 'setLanguage'
    <TranslationContext.Provider value={{ t, language, changeLanguage }}>
      {children}
    </TranslationContext.Provider>
  );
};

export const useTranslation = () => useContext(TranslationContext);
