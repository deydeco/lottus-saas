import Tooltip from '@/Components/Tooltip/Tooltip';
import "./Wallet.css";
import { useTranslation } from '../../TranslationContext';
import React from 'react';
import PropTypes from 'prop-types';

let wOpen;
let wClosed;

try {
  wOpen = new URL('../../../img/wallet-open.png', import.meta.url).href;
  wClosed = new URL('../../../img/wallet-closed.png', import.meta.url).href;
} catch {
  wOpen = '/img/wallet-open.png';
  wClosed = '/img/wallet-closed.png';
}

export default function WalletDinamic({
  value = '$ 0.00',
  className = '',
  classTooltip = 'place-bottom',
  ...props
}) {
  const { t } = useTranslation();

  return (
    <div
      {...props}
      className={`${className}`}
    >
      <div className="wallet-container">
        <div className="wallet-closed">
          <img src={wClosed} alt="wallet closed" className='w-6 h-6' />
        </div>
        <div className="wallet-open">
          <Tooltip content={`${t("Balance current")} ${value}`} className={classTooltip}>
            <img src={wOpen} alt="wallet open" className='w-6 h-6' />
          </Tooltip>
        </div>
      </div>
    </div>
  );
}

WalletDinamic.propTypes = {
  value: PropTypes.string,
  className: PropTypes.string,
  classTooltip: PropTypes.string,
};
