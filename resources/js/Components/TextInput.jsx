import React, { forwardRef, useLayoutEffect, useImperativeHandle, useRef } from 'react';
import PropTypes from 'prop-types';

const TextInput = forwardRef(function TextInput(
    { type = 'text', className = '', isFocused = false, ...props },
    ref,
) {
    const localRef = useRef(null);
    const shouldFocusRef = useRef(isFocused);

    useImperativeHandle(ref, () => ({
        focus: () => localRef.current?.focus(),
    }));

    useLayoutEffect(() => {
        if (shouldFocusRef.current) localRef.current?.focus();
    }, []);

    return (
        <input
            {...props}
            type={type}
            className={
                'rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 ' +
                className
            }
            ref={localRef}
        />
    );
});

TextInput.propTypes = {
    type: PropTypes.string,
    className: PropTypes.string,
    isFocused: PropTypes.bool,
};

export default TextInput;
