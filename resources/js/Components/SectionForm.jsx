import React from 'react';
import PropTypes from 'prop-types';

export default function SectionForm({
  value,
  className = '',
  title = '',
  children,
  ...props
}) {
  return (
    <div
      {...props}
      className={className}
    >
      {title && (
        <div className="w-vw text-2xl font-semibold -inset-10 text-center bg-blue-950 text-white py-2 rounded-ss-md rounded-se-md shadow-md shadow-blue-200">
          {title}
        </div>
      )}
      <div className={`flex-auto bg-opacity-90 min-w-[280px] px-8 pb-16 pt-8 rounded-md ${title ? 'rounded-ss-none rounded-se-none' : ''} items-center ms:items-center justify-center shadow-blue-100 shadow-inner bg-white`}>
        {value ? value : children}
      </div>
    </div>
  );
}

SectionForm.propTypes = {
  value: PropTypes.node,
  className: PropTypes.string,
  title: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
  children: PropTypes.node,
};
