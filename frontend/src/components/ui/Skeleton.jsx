import React from 'react';
import PropTypes from 'prop-types';
import cn from '@/utils/cn';

/**
 * Skeleton loading placeholder
 * @param {Object} props
 * @param {string} props.width - Width (e.g., '100%', '200px')
 * @param {string} props.height - Height (e.g., '20px')
 * @param {string} props.className - Additional classes
 * @param {string} props.variant - Variant (text|circular|rectangular)
 */
const Skeleton = ({
  width,
  height,
  className = '',
  variant = 'text',
}) => {
  const baseClasses = 'bg-surface-elevated animate-pulse rounded';
  
  const variantClasses = {
    text: 'h-4 rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
  };

  return (
    <div
      className={cn(baseClasses, variantClasses[variant], className)}
      style={{
        width: width || '100%',
        height: height || (variant === 'text' ? '1rem' : undefined),
      }}
    />
  );
};

Skeleton.propTypes = {
  width: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  height: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  className: PropTypes.string,
  variant: PropTypes.oneOf(['text', 'circular', 'rectangular']),
};

export default Skeleton;