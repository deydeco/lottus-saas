import React from 'react';
import PropTypes from 'prop-types';
import { Dialog, DialogPanel, DialogTitle, DialogDescription, Transition } from '@headlessui/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export default function ModalCustom({
  open = false,
  titleModal = '',
  iconTitle = '',
  children,
  footer = '',
  maxWidth = 'lg',
  maxHeight = '',
  closeable = true,
  className = '',
  classIcon = '',
  showBtnClose = false,
  dialogClassName = '',
  titleClassName = '',
  mainClassName = '',
  footerClassName = '',
  onClose = () => {},
}) {
  // Coerce showBtnClose to boolean to avoid invalid prop type warning
  const showButtonClose = !!showBtnClose;

  const close = () => {
    if (closeable && typeof onClose === 'function') {
      onClose();
    }
  };

  const maxWidthClass = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-md',
    lg: 'sm:max-w-lg',
    xl: 'sm:max-w-xl',
    '2xl': 'sm:max-w-2xl',
    '3xl': 'sm:max-w-3xl',
    '4xl': 'sm:max-w-4xl',
    '5xl': 'sm:max-w-5xl',
    '6xl': 'sm:max-w-6xl',
    '7xl': 'sm:max-w-7xl',
    full: 'sm:max-w-full',
  }[maxWidth];

  const maxHeightClass = {
    sm: 'sm:min-w-sm',
    md: 'sm:min-w-md',
    lg: 'sm:min-w-lg',
    xl: 'sm:min-w-xl',
    '2xl': 'sm:min-w-2xl',
    '3xl': 'sm:min-w-3xl',
    '4xl': 'sm:min-w-4xl',
    '5xl': 'sm:min-w-5xl',
    '6xl': 'sm:min-w-6xl',
    '7xl': 'sm:min-w-7xl',
    full: 'sm:min-w-full',
    'h100': 'sm:!min-h-[95dvh]',
  }[maxHeight];

  return (
    <>
      <Dialog open={open} onClose={close} className="relative z-50">
        <Transition
          show={open}
          enter="duration-300 ease-out"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="duration-200 ease-in"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/25" aria-hidden="true" />
        </Transition>
        <div className="fixed inset-0 overflow-y-auto">
          <div className={`flex min-h-full items-center justify-center p-4 text-center ${className}`}>
            <Transition
              show={open}
              enter="duration-300 ease-out"
              enterFrom="transform scale-95 opacity-0"
              enterTo="transform scale-100 opacity-100"
              leave="duration-200 ease-in"
              leaveFrom="transform scale-100 opacity-100"
              leaveTo="transform scale-95 opacity-0"
            >
              <DialogPanel className={`w-full max-w-md transform overflow-hidden rounded-md bg-white p-6 text-left align-middle shadow-xl transition-all ${maxWidthClass} ${maxHeightClass} ${dialogClassName}`}>
                <DialogTitle as="h3" className={`text-lg font-medium leading-6 text-gray-900 bg-white -mb-4 rounded-md p-2 ${titleClassName}`}>
                  <FontAwesomeIcon
                    icon="times-circle"
                    onClick={close}
                    className={`absolute right-0 top-2 px-2 text-ls font-medium text-gray-500 hover:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/75 cursor-pointer ${showButtonClose ? '' : 'hidden'}`}
                  />
                  {iconTitle &&
                    <FontAwesomeIcon
                      icon={iconTitle}
                      className={`me-2 text-sm text-gray-600 ${classIcon}`}
                    />
                  }
                  <>{titleModal}</>
                </DialogTitle>
                <DialogDescription as="div" className={`p-2 pt-6 bg-white ${maxWidthClass} ${mainClassName}`}>
                  {children}
                </DialogDescription>
                <div className={`p-2 pt-4 !-mt-2 bg-white ${footerClassName}`}>
                  <>{footer}</>
                </div>
              </DialogPanel>
            </Transition>
          </div>
        </div>
      </Dialog>
    </>
  );
}

ModalCustom.propTypes = {
  open: PropTypes.bool,
  titleModal: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
  iconTitle: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  children: PropTypes.node,
  footer: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
  maxWidth: PropTypes.oneOf([
    'sm',
    'md',
    'lg',
    'xl',
    '2xl',
    '3xl',
    '4xl',
    '5xl',
    '6xl',
    '7xl',
    'full',
  ]),
  closeable: PropTypes.bool,
  className: PropTypes.string,
  classIcon: PropTypes.string,
  showBtnClose: PropTypes.oneOfType([PropTypes.bool, PropTypes.string]), // Accept string OR bool
  dialogClassName: PropTypes.string,
  titleClassName: PropTypes.string,
  mainClassName: PropTypes.string,
  footerClassName: PropTypes.string,
  onClose: PropTypes.func,
};
