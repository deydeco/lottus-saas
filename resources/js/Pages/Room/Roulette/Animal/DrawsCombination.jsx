import React from 'react';
import PropTypes from 'prop-types';
import Section from "@/Components/Section";
import { useTranslation } from '../../../../TranslationContext';
// import Tooltip from '@/Components/Tooltip/Tooltip';
import { formatAmount } from "@/Utils/Formats";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

function DrawsCombination({
  lottery,
  draws,
  finalSelectionCombination,
  handleCheckradioChange,
  classColumn = '',
  classBox = '',
  betsTemp,
  factor,
  baseBet,
  totalAmount,
  accountPlays,
  accumulatedPrize,
  betsAmountMin = 0
}) {

  const { t, language } = useTranslation();
  let baseUrl;
  try {
    baseUrl = new URL(`../../../../../img/`, import.meta.url).href;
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
            <div className="bg-gray-100 shadow-xl sm:rounded-b-lg p-6 mt-0">

              <div className={`overflow-x-hidden overflow-y-auto max-h-[100vh] ${classBox}`}>
                <div className={`grid grid-cols-1 gap-2 min-h-[100%] lg:px-2 px-auto content-start ${classColumn}`}>

                  {Array.isArray(drawsToShow) && drawsToShow.length > 0 ? (
                    drawsToShow.map((draw) => (
                      <div
                        key={draw.id}
                        onClick={
                          !closeBet && draw.active === 1 /*&& !(
                            Array.isArray(betsTemp) && betsTemp.some(
                              (bet) => bet.lotto_id === draw.lotto_id && bet.draw_id === draw.id
                            )
                          )*/ ? () => handleCheckradioChange(draw.id) : null
                        }
                        role="button"
                        tabIndex={draw.active === 1 ? 0 : undefined}
                        onKeyDown={draw.active === 1 ? (e) => { if (e.key === 'Enter') handleCheckradioChange(draw.id); } : undefined}
                        className={`flex justify-between px-4 items-center cursor-pointer pointer w-[100%] h-[47px] bg-white rounded-lg shadow-sm transition duration-300 hover:shadow-lg transform hover:scale-[1.03] text-center ${
                            Array.isArray(finalSelectionCombination) && finalSelectionCombination.includes(draw.id) ? ' !bg-gradient-to-tr !bg-green-50 border-2 border-green-400' : ''
                          }`}
                      >

                        {
                          Array.isArray(betsTemp) && betsTemp.some(
                            (bet) => bet.lotto_id === draw.lotto_id && bet.draw_id === draw.id
                          ) ? (
                            <span className='text-green-700 font-bold text-[11px] bg-green-100 px-2 py-1 rounded-full italic shadow-sm'>
                              <div className='grid grid-flow-col justify-center items-center'>
                                <span className='hidden'>{t('Added')}</span>
                                <span><FontAwesomeIcon icon="check" /></span>
                                <div className='rounded-full bg-white w-[24px] h-[24px] flex justify-center items-center'>{accountPlays[`${draw.lotto_id}-${draw.id}`]}</div>
                              </div>
                            </span>
                          ) : draw.active === 1 ? (
                              <span className="flex items-center">
                                {drawsToShow[0]?.active === 0 ? (
                                  <FontAwesomeIcon icon="lock" className={`text-red-200`} />
                                ) : ('')}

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

                              </span>


                          ) : draw.winner !== 'Waiting' ? (
                            // <Tooltip content={`${draw.name_winner} (${draw.winner})`} className="place-right !text-blue-900 font-bold">
                            //   <img src={`${baseUrl}/${draw.folder}/${draw.winner}.png`} className='w-8 rounded-full bg-white transform hover:scale-[1.4] hover:z-20' alt={draw.winner} />
                                // </Tooltip>
                          <FontAwesomeIcon icon="lock" className="text-red-200" />
                          ) : (
                            <span className="flex items-center">
                              <FontAwesomeIcon icon="lock" className="text-red-200" />
                              <span className='badge badge-secondary'>{t('Waiting')}</span>
                            </span>
                          )
                        }
                        <img src={`${baseUrl}/${draw.folder}/${draw.winner}.png`} className={`${draw.winner !== 'Waiting' ? '' : '!hidden'} w-8 rounded-full bg-white transform hover:scale-[1.5] hover:z-20`} alt={draw.winner} />
                        <span
                          className={`ps-1 truncate w-[60%] sm:text-[12px] text-[12px] text-gray-400 `}
                        >
                          {
                            draw.winner !== 'Waiting'
                              ? (
                                <div className='text-green-700 font-bold text-[10px] italic shadow-sm grid justify-center'>
                                  <div className='bg-green-100 px-3 py-1 rounded-full'>
                                    {draw.name_winner} ({draw.winner})
                                  </div>
                                  <div className={`truncate text-gray-500 ${Array.isArray(finalSelectionCombination) && finalSelectionCombination.includes(draw.id) ? ' !text-green-900 font-semibold' : ''}`}>{lottery}</div>
                                </div>
                              )
                              : <div className={`truncate text-gray-500 ${Array.isArray(finalSelectionCombination) && finalSelectionCombination.includes(draw.id) ? ' !text-green-900 font-semibold' : ''}`}>{lottery}</div>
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
                  <Section title={t('Details of the play')} classTitle='!bg-blue-100 text-lg !text-blue-800'>
                    <div className="rounded-lg py-2 bg-white xl:text-[14px]">
                      <div className="my-1 flex justify-between">
                        <span>{t('Combinations')}:</span>
                        <span className="text-green-900 text-[16px]">{formatAmount(factor, language, 2)}</span>
                      </div>
                      <div className="my-1 flex justify-between">
                        <span className="w-[90%] text-gray-500">{t('Base value')} ({t('Multiplier')}):</span>
                        <span className="text-green-900 text-[16px] w-[50%] text-right">{formatAmount(baseBet, language)}</span>
                      </div>
                      <div className="my-1 flex justify-between">
                        <span className="!text-wrap pr-2 w-[70%]">{t('Minimum bet amount')}:</span>
                        <span className="text-right w-[10%]">
                          <FontAwesomeIcon
                            icon={totalAmount >= betsAmountMin ? 'check-circle' : (totalAmount === baseBet) ? 'arrow-alt-circle-right' : 'times-circle'}
                            className={totalAmount >= betsAmountMin ? ' text-green-600' : (totalAmount === baseBet) ? 'text-blue-600' : 'text-red-600'}
                          />
                        </span>
                        <span className="text-green-900 text-[16px] w-[50%] text-right">
                          {formatAmount(betsAmountMin, language)}
                        </span>

                      </div>
                      <div className=" my-1 flex justify-between">
                        <span className="text-gray-500">{t('Amount')}:</span>
                        <span className="text-green-700 font-bold text-[16px]">{formatAmount(totalAmount, language)}</span>
                      </div>
                      <div className="bg-green-50 rounded-full mt-4 p-2 border-green-100 border-[4px] text-center text-green-700 text-lg font-bold my-1 flex-wrap">
                        <span>{t('Accumulated prize')}:</span><br />
                        <span className="text-violet-800 text-[24px]">
                          {draws && draws[0]?.lotto_id && accumulatedPrize?.[draws[0]?.lotto_id] !== undefined
                            ? formatAmount(accumulatedPrize[draws[0]?.lotto_id], language)
                            : formatAmount(0, language)}
                        </span>

                      </div>
                    </div>
                  </Section>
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
  factor: PropTypes.number,
  baseBet: PropTypes.number,
  betsAmountMin: PropTypes.number,
  totalAmount: PropTypes.number,
  accumulatedPrize: PropTypes.object,
  accountPlays: PropTypes.oneOfType([
    PropTypes.array,
    PropTypes.object,
  ]),
};

export default DrawsCombination;
