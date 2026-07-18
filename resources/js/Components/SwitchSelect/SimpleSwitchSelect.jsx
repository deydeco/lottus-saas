import React from 'react';
import PropTypes from 'prop-types';

const SimpleSwitchSelect = ({
  value,
  onChange,
  onText = "ON",
  offText = "OFF"
}) => {
  const isOn = value === true || value === 'on';

  return (
    <div className="relative inline-block w-24">
      <select
        value={isOn ? 'on' : 'off'}
        onChange={(e) => onChange(e.target.value === 'on')}
        className="
          w-full
          px-4
          py-2
          text-sm
          font-semibold
          text-gray-700
          bg-gradient-to-r
          from-gray-100
          to-blue-50
          border-2
          border-gray-300
          rounded-full
          appearance-none
          text-center
          cursor-pointer
          transition-all
          duration-200
          hover:border-blue-400
          focus:outline-none
          focus:border-blue-500
          focus:ring-2
          focus:ring-blue-200
        "
        style={{
          background: isOn
            ? 'linear-gradient(to right, #3b82f6, #60a5fa)'
            : 'linear-gradient(to right, #e5e7eb, #d1d5db)',
          color: isOn ? 'white' : '#4b5563'
        }}
      >
        <option value="on" className="text-center">
          {onText}
        </option>
        <option value="off" className="text-center">
          {offText}
        </option>
      </select>

      {/* Flecha personalizada */}
      <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
        <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
};

SimpleSwitchSelect.propTypes = {
  value: PropTypes.oneOfType([PropTypes.bool, PropTypes.string]),
  onChange: PropTypes.func.isRequired,
  onText: PropTypes.string,
  offText: PropTypes.string,
};

export default SimpleSwitchSelect;
