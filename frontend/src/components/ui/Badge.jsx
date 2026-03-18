import React from 'react';
import PropTypes from 'prop-types';
import cn from '@/utils/cn';

/**
 * Badge component for status indicators
 * @param {Object} props
 * @param {React.ReactNode} props.children - Badge content
 * @param {string} props.variant - Badge variant
 * @param {string} props.className - Additional classes
 */
const Badge = ({
  children,
  variant = 'default',
  className = '',
  ...props
}) => {
  const variantClasses = {
    success: 'bg-status-success/10 text-status-success border-status-success/20',
    warning: 'bg-status-warning/10 text-status-warning border-status-warning/20',
    error: 'bg-status-error/10 text-status-error border-status-error/20',
    info: 'bg-status-info/10 text-status-info border-status-info/20',
    pending: 'bg-ink-tertiary/10 text-ink-secondary border-ink-tertiary/20',
    default: 'bg-surface-elevated text-ink-secondary border-surface-border',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full uppercase tracking-wide border',
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

Badge.propTypes = {
  children: PropTypes.node.isRequired,
  variant: PropTypes.oneOf(['success', 'warning', 'error', 'info', 'pending', 'default']),
  className: PropTypes.string,
};

export default Badge;