import React, { useEffect } from 'react';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../../../TranslationContext';

function Draws({
  lottery,
  draws,
  allChecked,
  checkedDraws,
  finalSelection,
  handleCheckAll,
  handleCheckboxChange,
  classColumn = '',
  classBox = '',
}) {
  const { t } = useTranslation();
  let baseUrl;
  try {
    baseUrl = new URL('../../../../../img', import.meta.url).href;
  } catch {
    baseUrl = '/img/lottoactivo';
  }

  return (
    <div className="p-2">
      <div className="mx-auto max-w-full">
        <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
          <div className="text-gray-900">
            <div className="bg-violet-100 shadow-xl sm:rounded-b-lg p-6 mt-0">
              <div className="sm:text-sm text-md font-bold mb-4 border-b pb-2 text-violet-600 flex justify-between items-center">
                <div>
                  {t("Hours of draws")}{' '}
                  <span className="badge badge-active flex justify-start">
                    {Array.isArray(draws) ? draws.length : 0}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={
                      Array.isArray(draws) && draws.length > 0
                        ? handleCheckAll
                        : undefined
                    }
                    className={`${
                      Array.isArray(draws) && draws.length > 0 ? '' : 'hidden'
                    } text-xs text-violet-600 font-bold rounded-lg hover:text-violet-800 transition duration-300`}
                  >
                    {!allChecked ? (
                      <>
                        <FontAwesomeIcon
                          icon="circle-check"
                          className="!bg-transparent text-green-400"
                        />
                        {' '}{t('Check all')}
                      </>
                    ) : (
                      <>
                        <FontAwesomeIcon
                          icon="circle"
                          className="!bg-transparent text-white"
                        />
                        {' '}{t('Uncheck all')}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => selectFirstDraw(draws, handleCheckboxChange)}
                    className={`${
                      Array.isArray(draws) && draws.length > 0 ? '' : 'hidden'
                    } text-xs text-blue-500 font-bold rounded-lg hover:text-blue-700 transition duration-300`}
                    title={t('Select first draw')}
                  >
                    <FontAwesomeIcon icon="arrow-down-1-9" className="mr-1" />
                    {t('First')}
                  </button>
                </div>
              </div>
              <div className={`overflow-x-hidden overflow-y-auto h-[75vh] ${classBox}`}>
                <div className={`grid grid-cols-1 gap-2 min-h-[100%] lg:px-2 px-auto content-start ${classColumn}`}>
                  {Array.isArray(draws) && draws.length > 0 ? (
                    draws.map((draw) => (
                      <div
                        key={draw.id}
                        onClick={draw.active === 1 ? () => handleCheckboxChange(draw.id) : null}
                        role="button"
                        tabIndex={draw.active === 1 ? 0 : undefined}
                        onKeyDown={draw.active === 1 ? (e) => { if (e.key === 'Enter') handleCheckboxChange(draw.id); } : undefined}
                        className={`${draw.is_blocked === 1 ? 'hidden':'flex'} justify-between px-4 items-center cursor-pointer pointer w-[100%] h-[47px] bg-white rounded-lg shadow-sm transition duration-300 hover:shadow-lg transform hover:scale-[1.03] text-center ${
                          Array.isArray(finalSelection) && finalSelection.includes(draw.id) ? ' !bg-gradient-to-tr !bg-green-50 border-2 border-green-400' : ''
                        }`}
                      >
                        {
                          draw.active === 1 ? (
                            <input
                              type="checkbox"
                              className={`border-none rounded-full bg-transparent text-green-400`}
                              checked={
                                allChecked ||
                                (Array.isArray(checkedDraws) && checkedDraws.includes(draw.id))
                              }
                              onChange={(e) => {
                                e.stopPropagation();
                                handleCheckboxChange(draw.id);
                              }}
                            />
                          ) : (
                              draw.winner !== 'Waiting' ? (
                                // <Tooltip content={`${draw.name_winner} (${draw.winner})`} className="place-right !text-blue-900 font-bold">
                                //   <img src={`${baseUrl}/${draw.folder}/${draw.winner}.png`} className='w-8 rounded-full bg-whte transform hover:scale-[1.4] hover:z-20' alt={draw.winner} />
                                // </Tooltip>
                                <FontAwesomeIcon icon="lock" className="text-red-200" />
                              ) : (
                                  <span className="flex items-center">
                                    <FontAwesomeIcon icon="lock" className="text-red-200" />
                                    <span className='badge badge-secondary'>{t('Waiting')}</span>
                                  </span>
                            )
                          )
                        }
                        <img src={`${baseUrl}/${draw.folder}/${draw.winner}.png`} className={`${draw.winner !== 'Waiting' ? '' : '!hidden'} w-8 rounded-full bg-white transform hover:scale-[1.5] hover:z-20`} alt={draw.winner} />
                        <span
                          className={`ps-1 truncate w-[60%] sm:text-[14px] text-[12px] text-gray-400 ${
                            Array.isArray(finalSelection) && finalSelection.includes(draw.id) ? 'text-green-900' : ''
                          }`}
                        >
                          {
                            draw.winner !== 'Waiting'
                              ? (
                                <span className='text-green-700 font-bold text-[15px] bg-green-100 px-3 py-1 rounded-full italic shadow-sm'>
                                  {draw.name_winner} ({draw.winner})
                                </span>
                              )
                              : lottery
                          }
                        </span>
                        <div className="badge badge-info min-w-fit">{draw.description}</div>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center justify-center h-full py-12">
                      <p className="text-gray-500 text-center text-lg">
                        {t('There are no draws available for this agency')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

Draws.propTypes = {
  lottery: PropTypes.any,
  draws: PropTypes.array,
  allChecked: PropTypes.bool,
  checkedDraws: PropTypes.array,
  finalSelection: PropTypes.array,
  handleCheckAll: PropTypes.func,
  handleCheckboxChange: PropTypes.func,
  classColumn: PropTypes.string,
  classBox: PropTypes.string,
};

export default Draws;
