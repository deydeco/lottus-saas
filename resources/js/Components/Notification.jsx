

import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export default function Notification({ notify = ''}) {
  return (
    <div className='relative'>
      {notify !== '' ? (
        <span className='badge badge-success mx-1 !px-2 absolute -right-3 -top-3'>{notify}</span>
      ): ''}
      <FontAwesomeIcon icon="bell" className="text-white text-2xl ml-4" />
    </div>
  );
}
