import React from 'react';
import PropTypes from 'prop-types';
import cn from '@/utils/cn';

/**
 * Card component with hover effects
 * @param {Object} props
 * @param {React.ReactNode} props.children - Card content
 * @param {string} props.className - Additional classes
 * @param {boolean} props.hover - Enable hover effects
 * @param {Function} props.onClick - Click handler
 */
const Card = ({
  children,
  className = '',
  hover = false,
  onClick,
  ...props
}) => {
  return (
    <div
      className={cn(
        'bg-surface-card border border-surface-border rounded-lg p-5',
        hover && 'hover:bg-surface-elevated hover:border-brand-500/30 transition-colors duration-150',
        onClick && 'cursor-pointer',
        className
      )}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  );
};

Card.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  hover: PropTypes.bool,
  onClick: PropTypes.func,
};

export default Card;