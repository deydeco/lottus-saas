// ToastContext.jsx
import React, { createContext, useContext, useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import Notify from './Notify'; // Importa tu componente

// 1. Contexto y Hook
const ToastContext = createContext();
export const useToastContext = () => useContext(ToastContext); // Lo usaremos internamente

let toastId = 0;

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const [position, setPosition] = useState('topRight');

    const removeToast = useCallback((id) => {
        setToasts((prevToasts) => prevToasts.filter(toast => toast.id !== id));
    }, []);

    // Mappings for positions
    const positionMap = {
        topRight: 'top-4 right-4',
        topLeft: 'top-4 left-4',
        bottomRight: 'bottom-4 right-4',
        bottomLeft: 'bottom-4 left-4',
    };

    // Función central para agregar un toast
    const addToast = useCallback(({ message, typeToast = 'info', timer = 5000, place = 'topRight' }) => {
        const id = ++toastId;
        // Cambia la posición global del contenedor cuando se activa este toast
        setPosition(place);
        const newToast = { id, message, typeToast };
        setToasts((prevToasts) => [...prevToasts, newToast]);

        // Auto-cierre después de timer milisegundos
        setTimeout(() => removeToast(id), timer);

        return id; // Retorna el ID por si se quiere cerrar manualmente
    }, [removeToast]);

    const toastContainerClasses = `fixed ${positionMap[position] || positionMap.topRight} z-[9999] flex flex-col gap-2`;

    return (
        <ToastContext.Provider value={{ addToast }}>
            {children}
            {/* Contenedor de la pila */}
            <div className={toastContainerClasses}>
                {toasts.map((toast) => (
                    <Notify
                        key={toast.id}
                        message={toast.message}
                        typeToast={toast.typeToast}
                        onClose={() => removeToast(toast.id)}
                    />
                ))}
            </div>
        </ToastContext.Provider>
    );
};

ToastProvider.propTypes = {
    children: PropTypes.node.isRequired,
};
