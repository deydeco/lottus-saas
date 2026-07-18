import React from 'react';
import PropTypes from 'prop-types';

export default function Section({
  value,
  className = '',
  classTitle = '',
  classBody = '',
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
        <div className={`w-vw text-2xl font-semibold -inset-10 text-center bg-blue-950 text-white py-2 rounded-ss-md rounded-se-md shadow-md shadow-blue-200 ${classTitle}`}>
          {title}
        </div>
      )}
      <div className={`flex-auto bg-opacity-90 min-w-[280px] px-4 pb-4 pt-4 rounded-md ${title ? 'rounded-ss-none rounded-se-none' : ''} items-center ms:items-center justify-center shadow-blue-100 shadow-inner bg-white ${classBody}`}>
        {value ? value : children}
      </div>
    </div>
  );
}

Section.propTypes = {
  value: PropTypes.node,
  className: PropTypes.string,
  classTitle: PropTypes.string,
  classBody: PropTypes.string,
  title: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
  children: PropTypes.node,
};
