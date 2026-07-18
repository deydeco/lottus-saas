import React from 'react';
import PropTypes from 'prop-types';
import { Link } from '@inertiajs/react';

export default function NavLink({
  active = false,
  className = '',
  children,
  ...props
}) {
  return (
    <Link
      {...props}
      className={
        'inline-flex items-center border-b-4 px-1 pt-1 text-sm font-medium leading-5 transition duration-150 ease-in-out focus:outline-none ' +
        (active
          ? 'border-white text-white focus:border-white '
          : 'border-transparent text-gray-400 hover:border-gray-100 hover:text-gray-100 focus:border-gray-900 focus:text-white ') +
        className
      }
    >
      {children}
    </Link>
  );
}

NavLink.propTypes = {
  active: PropTypes.bool,
  className: PropTypes.string,
  children: PropTypes.node,
};
