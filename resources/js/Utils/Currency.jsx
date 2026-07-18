import React, { createContext, useState, useContext } from 'react';

// 1. Crear el contexto independiente
const CurrencyContext = createContext();

// 2. Crear el proveedor del contexto (Provider)
export const CurrencyProvider = ({ children }) => {
  // Estado global: por defecto usaremos 'Bs.' (Bolívares)
  const [currency, setCurrency] = useState('Bs.');

  // Función global para cambiar la moneda (ej. de Bs. a USD o EUR)
  const changeCurrency = (newCurrency) => {
    setCurrency(newCurrency);
  };

  return (
    <CurrencyContext.Provider value={{ currency, changeCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
};

// 3. Crear un Hook personalizado para consumir este contexto fácilmente
export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency debe ser usado dentro de un CurrencyProvider');
  }
  return context;
};
