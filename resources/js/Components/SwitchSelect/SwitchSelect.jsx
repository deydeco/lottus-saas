import React from 'react';
import PropTypes from 'prop-types';
import './SwitchSelect.css'; // Estilos para parecer un toggle

const SwitchSelect = ({
  value,
  onChange,
  onLabel = 'Manual',
  offLabel = 'Select',
  id = 'modality',
  name = 'modality',
  className = ''
}) => {
  const handleToggle = () => {
    onChange(!value);
  };

  // Versión que usa select pero parece un toggle
  const handleSelectChange = (e) => {
    onChange(e.target.value === 'on');
  };

  return (
    <div className={`switch-wrapper ${className}`}>
      {/* Opción 1: Select estilizado como toggle */}
      <div className="custom-switch-select">
        <select
          id={id}
          name={name}
          value={value ? 'on' : 'off'}
          onChange={handleSelectChange}
          className="styled-select hidden"
        >
          <option value="on">{onLabel}</option>
          <option value="off">{offLabel}</option>
        </select>
        <span className="select-arrow">▼</span>
      </div>

      {/* Opción 2: Toggle visual real (recomendado) */}
      <div className="toggle-switch-container">
        <button
          type="button"
          className={`toggle-switch ${value ? 'on' : 'off'}`}
          onClick={handleToggle}
          aria-pressed={value}
        >
          <span className="toggle-slider"></span>
          <span className="toggle-label-on">{onLabel}</span>
          <span className="toggle-label-off">{offLabel}</span>
        </button>
      </div>
    </div>
  );
};

SwitchSelect.propTypes = {
  value: PropTypes.bool.isRequired,
  onChange: PropTypes.func.isRequired,
  onLabel: PropTypes.string,
  offLabel: PropTypes.string,
  id: PropTypes.string,
  name: PropTypes.string,
  className: PropTypes.string,
};

export default SwitchSelect;
