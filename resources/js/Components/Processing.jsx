import React from 'react';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export default function Processing({
  show = false,
  context = '',
  classContext = '',
  className = '',
  children,
  ...props
}) {

  return show ? (
    <div
      {...props}
      className={`relative z-20 ${className}`}
    >
      <div className="absolute top-0 left-0 min-w-[100%] h-[160dvw] lg:min-h-[100dvh] bg-black/40 flex justify-center">
        <div className={`flex text-[12px] !max-w-[320px] h-fit px-4 py-4 mt-52 rounded-md items-center justify-center bg-white ${classContext}`}>
          <FontAwesomeIcon icon="spinner" className='animate-spin-slow' />
          {context ? context : children}
        </div>
      </div>
    </div>
  ) : null;
}

Processing.propTypes = {
  show: PropTypes.bool,
  className: PropTypes.string,
  classContext: PropTypes.string,
  context: PropTypes.string,
  children: PropTypes.node,
}
