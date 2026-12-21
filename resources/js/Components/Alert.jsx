import React from 'react';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export default function Alert({
  value,
  className = '',
  title = '',
  widthTitleBody = '',
  typeTitle = null,
  children,
  ...props
}) {
  const typeMapping = [
    {
      key: 'success',
      label: 'Éxito',
      iconName: 'circle-check',
      color: 'text-green-200 text-[24px]',
      bgcolor: 'bg-green-800 text-[16px] !text-white',
    },
    {
      key: 'warning',
      label: 'Advertencia',
      iconName: 'triangle-exclamation',
      color: 'text-yellow-200 text-[24px]',
      bgcolor: 'bg-yellow-900 text-[16px] !text-white',
    },
    {
      key: 'error',
      label: 'Error',
      iconName: 'circle-xmark',
      color: 'text-red-200 text-[24px]',
      bgcolor: 'bg-red-900 text-[16px] !text-white',
    },
    {
      key: 'info',
      label: 'Información',
      iconName: 'circle-info',
      color: 'text-blue-200 text-[24px]',
      bgcolor: 'bg-blue-900 text-[16px] !text-white',
    },
  ];
  const valueType = typeMapping.find(i => i.key === typeTitle);
  const typeBarTitle = valueType ? valueType.bgcolor : 'bg-gray-200 text-[16px] !text-gray-600 font-bold';
  const typeIcon = valueType ? valueType.iconName : '';
  const typeIconColor = valueType ? valueType.color : '';

  return (
    <div
      {...props}
      className={className}
    >
      {title && (
        <div className={`max-w-[360px] text-[13px] font-semibold -inset-10 text-center flex items-center justify-items-stretch ${typeBarTitle} text-blue-950 py-2 rounded-ss-md rounded-se-md shadow-md shadow-blue-200 ${widthTitleBody}`}>
          {typeBarTitle && (
            <span className="inline-block ml-2 -mb-1">
              <FontAwesomeIcon icon={typeIcon} className={typeIconColor} />
            </span>
          )}
          <div className="flex-grow mx-4">
            {title}
          </div>
        </div>
      )}

      <div className={`flex-auto text-[12px] max-w-[360px] px-4 py-4 rounded-md ${title ? 'rounded-ss-none rounded-se-none' : ''} items-center ms:items-center justify-center bg-white ${widthTitleBody}`}>
        <>{value ? value : children}</>
      </div>
    </div>
  );
}

Alert.propTypes = {
  value: PropTypes.node,
  className: PropTypes.string,
  title: PropTypes.string,
  typeTitle: PropTypes.oneOf(['success', 'warning', 'error', 'info', null]),
  children: PropTypes.node,
};
