// useToast.js (El helper/hook que usarás en tus componentes)
import { useToastContext } from './ToastContext'; // Importa el hook del contexto

export const useToast = () => {
    // Obtiene la función base para agregar un toast
    const { addToast } = useToastContext();

    // Objeto con los métodos helper
    const toastHelpers = {
        // Método base
        show: (message, typeToast) => {
            addToast({ message, typeToast });
        },

        // Métodos específicos para los tipos de toast:
      success: (message, { timer = 5000 } = {}, place = '') => {
            addToast({ message, typeToast: 'success', timer, place });
        },
        error: (message, { timer = 5000 } = {},  place = '') => {
            addToast({ message, typeToast: 'error', timer, place });
        },
        warning: (message, { timer = 5000 } = {}, place = '') => {
            addToast({ message, typeToast: 'warning', timer, place });
        },
        info: (message, { timer = 5000 } = {}, place = '') => {
            addToast({ message, typeToast: 'info', timer, place });
        },
    };

    return toastHelpers;
};
