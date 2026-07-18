import React, { useState } from 'react';
import PropTypes from 'prop-types';

const LanguageDropdown = ({
  language,
  changeLanguage,
  className = '',
  classNameBtn = '',
  classNameBtnMain = '',
  classNameImg = '',
  position = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const options = [
    { code: 'es', label: 'Es' },
    { code: 'en', label: 'En' }
  ];

  let logo_lang;
  let logo_lang_select;
  try {
    logo_lang = new URL(`../../img/lang/${language}-min.webp`, import.meta.url).href;
    logo_lang_select = new URL(`../../img/lang/`, import.meta.url).href;
  } catch {
    logo_lang = `/img/lang/${language}-min.webp`;
    logo_lang_select = `/img/lang/`;
  }
  return (
    <div className={className}>
      {/* Botón Activo */}
      <button
        className={`text-black rounded py-1 px-2 flex items-center gap-2 w-[80px] ${classNameBtnMain}`}
        onClick={() => setIsOpen(!isOpen)}
        type="button"
      >
        <img src={logo_lang} className={`w-[32px] h-[32px] ${classNameImg}`} alt="Language" />
        <span className="uppercase">{language}</span>
      </button>

      {/* Opciones (Dropdown) */}
      {isOpen && (
        <div className={`mt-1 flex flex-col gap-1 ${position}`}>
          {options
            .filter(opt => opt.code !== language) // Filtra para mostrar solo la opción NO elegida
            .map(opt => (
              <button
                key={opt.code}
                className={`py-1 px-2 flex items-center gap-2 text-black rounded bg-slate-200 w-[80px] text-center text-sm hover:bg-slate-300 ${classNameBtn}`}
                onClick={() => {
                  changeLanguage(opt.code);
                  setIsOpen(false);
                }}
                type="button"
              >
                <img src={`${logo_lang_select}/${opt.code}-min.webp`} className={`w-[32px] h-[32px] ${classNameImg}`} alt="Language" />
                <span className='uppercase'>
                  {opt.label}
                </span>
              </button>
            ))
          }
        </div>
      )}
    </div>
  );
};

LanguageDropdown.propTypes = {
  language: PropTypes.string.isRequired,
  changeLanguage: PropTypes.func.isRequired,
  className: PropTypes.string,
  classNameBtn: PropTypes.string,
  classNameBtnMain: PropTypes.string,
  classNameImg: PropTypes.string,
  position: PropTypes.string,
};

export default LanguageDropdown;
