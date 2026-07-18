import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import PropTypes from 'prop-types';

export default function Notify({ message, className = '', typeToast = '', ...props }) {

    const typeMapping = [
        {
            key: 'success',
            label: 'Éxito',
            iconName: 'circle-check',
            color: 'text-green-200 text-[24px]',
            bgcolor: 'bg-green-800 text-[16px] !text-white text-sm',
        },
        {
            key: 'warning',
            label: 'Advertencia',
            iconName: 'triangle-exclamation',
            color: 'text-yellow-200 text-[24px]',
            bgcolor: 'bg-yellow-900 text-[16px] !text-white text-sm',
        },
        {
            key: 'error',
            label: 'Error',
            iconName: 'circle-xmark',
            color: 'text-red-800 text-[24px]',
            bgcolor: 'bg-red-300 text-[16px] !text-red-950 text-sm',
        },
        {
            key: 'info',
            label: 'Información',
            iconName: 'circle-info',
            color: 'text-blue-950 text-[24px]',
            bgcolor: 'bg-blue-300 text-[16px] !text-blue-950 text-sm',
        },
    ];

    const toast = 'text-[16px] px-4 py-3 rounded max-w-sm min-w-[220px] flex items-center ';
    const valueType = typeMapping.find(i => i.key === typeToast);
    const typeToastNotify = valueType ? valueType.bgcolor : 'bg-white text-[16px] !text-gray-600';
    const typeIcon = valueType ? valueType.iconName : '';
    const typeIconColor = valueType ? valueType.color : '';

    return message ? (
        <div className={`${toast} ${typeToastNotify}`}>
            <FontAwesomeIcon icon={typeIcon} className={`me-2 text-[24px] ${typeIconColor}`} />
            <span
                {...props}
                className={className}
            >
                {message}
            </span>
        </div>
    ) : null;
}

Notify.propTypes = {
    message: PropTypes.node,
    className: PropTypes.string,
    typeToast: PropTypes.string,
};
