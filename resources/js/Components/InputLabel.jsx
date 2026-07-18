import React from 'react';
import PropTypes from 'prop-types';

export default function InputLabel({
    value,
    className = '',
    children,
    ...props
}) {
    return (
        <label
            {...props}
            className={
                `block text-sm font-medium text-gray-700 ` +
                className
            }
        >
            {value ? value : children}
        </label>
    );
}

InputLabel.propTypes = {
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
    className: PropTypes.string,
    children: PropTypes.node,
};
