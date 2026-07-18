import React, { useState, useRef, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import './Tooltip.css';

const Tooltip = ({ content, children, className = 'place-top', classSize = '' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [overridePosition, setOverridePosition] = useState(null);
  const positionClass = overridePosition ?? className ?? 'place-top';
  const tooltipRef = useRef(null);
  const containerRef = useRef(null);

  // Remove unused viewportHeight (correction for no-unused-vars)
  const calculatePosition = useCallback(() => {
    if (!isVisible || !tooltipRef.current || !containerRef.current) {
      return;
    }

    const containerRect = containerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();

    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
    // Removed: const viewportHeight = window.innerHeight || document.documentElement.clientHeight;

    let newPosition = className || 'place-top';

    if (containerRect.top - tooltipRect.height < 0) {
      if (containerRect.right + tooltipRect.width < viewportWidth) {
        newPosition = 'place-right';
      } else if (containerRect.left - tooltipRect.width > 0) {
        newPosition = 'place-left';
      } else {
        newPosition = 'place-bottom';
      }
    }

    if (newPosition !== positionClass) {
      setOverridePosition(newPosition);
    }
  }, [isVisible, positionClass, className]);

  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        calculatePosition();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isVisible, calculatePosition]);

  useEffect(() => {
    window.addEventListener('resize', calculatePosition);
    return () => window.removeEventListener('resize', calculatePosition);
  }, [calculatePosition]);

  const handleMouseEnter = () => {
    setIsVisible(true);
  };

  const handleMouseLeave = () => {
    setIsVisible(false);
    setOverridePosition(null);
  };

  return (
    <div
      className="tooltip-container"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      ref={containerRef}
    >
      {children}
      {isVisible && (
        <div className={`${positionClass} ${classSize}`} ref={tooltipRef}>
          {content}
        </div>
      )}
    </div>
  );
};

Tooltip.propTypes = {
  content: PropTypes.node.isRequired,
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  classSize: PropTypes.string,
};

export default Tooltip;
