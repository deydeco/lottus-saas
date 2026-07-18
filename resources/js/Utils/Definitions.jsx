import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export const defConcept = (value, t) => {
  const status = {
    0: t('Refund'),
    1: t('Deposit'),
    2: t('Transfer'),
    3: t('Withdrawal'),
    4: t('Credit'),
    5: t('Recharge'),
  };
  return status[value];
};

export const defStatus = (value, t) => {
  const status = {
    0: t('Pending'),
    1: t('Credited'),
    2: t('Debited'),
    3: t('Rejected'),
    4: t('Blocked'),
    5: t('Deferred'),
  };
  return status[value];
};

export const defColorStatus = (value, t) => {
  const colorClass = {
    0: 'text-orange-600',
    1: 'text-green-600',
    2: 'text-gray-500',
    3: 'text-red-600',
    4: 'text-blue-600',
    5: 'text-violet-500',
  }[value];

  const icon = {
    0: 'clock-rotate-left',
    1: 'plus-circle',
    2: 'minus-circle',
    3: 'times-circle',
    4: 'lock',
    5: 'exchange-alt',
  }[value];

  return (
    <span className={`${colorClass} min-w-[220px]`}>
      <FontAwesomeIcon icon={icon} /> {defStatus(value, t)}
    </span>
  );
};
