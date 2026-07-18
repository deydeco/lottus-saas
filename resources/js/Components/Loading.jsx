import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import React from 'react';

export default function Loading({ w = 'w-5', h = 'h-5', color = 'text-gray-400'}) {
  return (
    <div>
      <div className="relative flex">
        <FontAwesomeIcon icon="spinner" className={`${w} ${h} ${color} rounded-full border-2 border-transparent animate-spin`} />
      </div>
    </div>
  );
}
