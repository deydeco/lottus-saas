import React from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from '../../../../TranslationContext';
import Tooltip from '@/Components/Tooltip/Tooltip';

function DrawsCombination({
  lottery,
  draws,
  finalSelectionCombination,
  handleCheckradioChange,
  classColumn = '',
  classBox = '',
  betsTemp,
}) {

  const { t } = useTranslation();
  let baseUrl;
  try {
    baseUrl = new URL('../../../../../img', import.meta.url).href;
  } catch {
    baseUrl = '/img/lottoactivo';
  }

  // Mostrar solo los últimos 6 registros de draws
  const drawsToShow = Array.isArray(draws) ? draws.slice(-6) : [];
  const closeBet = drawsToShow.some((draw) => draw.active === 0);

  return (
    <div className="p-2">
      <div className="mx-auto max-w-full">
        <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
          <div className="text-gray-900">
            <div className="bg-violet-100 shadow-xl sm:rounded-b-lg p-6 mt-0">

              <div className={`overflow-x-hidden overflow-y-auto h-[65vh] ${classBox}`}>
                <div className={`grid grid-cols-1 gap-2 min-h-[100%] lg:px-2 px-auto content-start ${classColumn}`}>

                  {Array.isArray(drawsToShow) && drawsToShow.length > 0 ? (
                    drawsToShow.map((draw) => (
                      <div
                        key={draw.id}
                        onClick={
                          !closeBet && draw.active === 1 && !(
                            Array.isArray(betsTemp) && betsTemp.some(
                              (bet) => bet.lotto_id === draw.lotto_id && bet.draw_id === draw.id
                            )
                          ) ? () => handleCheckradioChange(draw.id) : null
                        }
                        role="button"
                        tabIndex={draw.active === 1 ? 0 : undefined}
                        onKeyDown={draw.active === 1 ? (e) => { if (e.key === 'Enter') handleCheckradioChange(draw.id); } : undefined}
                        className="flex justify-between px-4 items-center cursor-pointer pointer w-[100%] h-[47px] bg-white rounded-lg shadow-sm transition duration-300 hover:shadow-lg transform hover:scale-[1.03] text-center"
                      >

                        {
                          Array.isArray(betsTemp) && betsTemp.some(
                            (bet) => bet.lotto_id === draw.lotto_id && bet.draw_id === draw.id
                          ) ? (
                            <span className='text-green-700 font-bold text-[11px] bg-green-100 px-3 py-1 rounded-full italic shadow-sm'>
                              {t('Added')}
                            </span>
                          ) : draw.active === 1 ? (
                            <input
                              type="checkbox"
                              className="border-none rounded-full bg-transparent text-green-400"
                              checked={
                                Array.isArray(finalSelectionCombination) && finalSelectionCombination.includes(draw.id)
                              }
                              onChange={(e) => {
                                e.stopPropagation();
                                handleCheckradioChange(draw.id);
                              }}
                            />

                          ) : draw.winner !== 'Waiting' ? (
                            <Tooltip content={`${draw.name_winner} (${draw.winner})`} className="place-right !text-blue-900 font-bold">
                              <img src={`${baseUrl}/${draw.folder}/${draw.winner}.png`} className='w-8 rounded-full bg-white transform hover:scale-[1.4] hover:z-20' alt={draw.winner} />
                            </Tooltip>
                          ) : (
                            <span className='badge badge-secondary'>{t('Waiting')}</span>
                          )
                        }
                        <span
                          className={`ps-1 truncate w-[60%] sm:text-[14px] text-[12px] text-gray-400 ${
                            Array.isArray(finalSelectionCombination) && finalSelectionCombination.includes(draw.id) ? 'text-gray-900' : ''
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

DrawsCombination.propTypes = {
  lottery: PropTypes.any,
  draws: PropTypes.array,
  allChecked: PropTypes.bool,
  allCheckedCombination: PropTypes.bool,
  checkedDraws: PropTypes.array,
  finalSelectionCombination: PropTypes.array,
  handleCheckAll: PropTypes.func,
  handleCheckAllCombination: PropTypes.func,
  handleCheckradioChange: PropTypes.func,
  classColumn: PropTypes.string,
  classBox: PropTypes.string,
  betsTemp: PropTypes.array,
};

export default DrawsCombination;
