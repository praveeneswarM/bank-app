import React from 'react';
import PropTypes from 'prop-types';
import cn from '@/utils/cn';
import Spinner from './Spinner';

/**
 * Button component with variants and sizes
 * @param {Object} props
 * @param {React.ReactNode} props.children - Button content
 * @param {string} props.variant - Button variant (primary|secondary|ghost|danger|success|warning)
 * @param {string} props.size - Button size (sm|md|lg)
 * @param {boolean} props.loading - Show loading spinner
 * @param {boolean} props.disabled - Disable button
 * @param {Function} props.onClick - Click handler
 * @param {string} props.className - Additional classes
 * @param {string} props.type - Button type
 * @param {React.ReactNode} props.leftIcon - Icon on left
 * @param {React.ReactNode} props.rightIcon - Icon on right
 */
const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  onClick,
  className = '',
  type = 'button',
  leftIcon,
  rightIcon,
  ...props
}) => {
  const baseClasses = 'inline-flex items-center justify-center font-medium rounded-md transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-surface disabled:opacity-50 disabled:cursor-not-allowed';
  
  const variantClasses = {
    primary: 'bg-brand-500 text-white hover:bg-brand-600 focus:ring-brand-500',
    secondary: 'bg-surface-elevated text-ink-primary border border-surface-border hover:bg-surface-border focus:ring-brand-500',
    ghost: 'bg-transparent text-ink-primary hover:bg-surface-elevated focus:ring-brand-500',
    danger: 'bg-status-error text-white hover:bg-status-error/80 focus:ring-status-error',
    success: 'bg-status-success text-white hover:bg-status-success/80 focus:ring-status-success',
    warning: 'bg-status-warning text-white hover:bg-status-warning/80 focus:ring-status-warning',
  };

  const sizeClasses = {
    sm: 'text-sm px-3 h-8 gap-1.5',
    md: 'text-sm px-4 h-11 gap-2',
    lg: 'text-base px-6 h-14 gap-3',
  };

  return (
    <button
      type={type}
      className={cn(
        baseClasses,
        variantClasses[variant] || variantClasses.primary,
        sizeClasses[size],
        loading && 'opacity-70 cursor-wait',
        className
      )}
      onClick={onClick}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <Spinner size="sm" color="currentColor" />
      )}
      {!loading && leftIcon && (
        <span className="inline-flex">{leftIcon}</span>
      )}
      {children && (
        <span>{children}</span>
      )}
      {!loading && rightIcon && (
        <span className="inline-flex">{rightIcon}</span>
      )}
    </button>
  );
};

Button.propTypes = {
  children: PropTypes.node,
  variant: PropTypes.oneOf(['primary', 'secondary', 'ghost', 'danger', 'success', 'warning']),
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  loading: PropTypes.bool,
  disabled: PropTypes.bool,
  onClick: PropTypes.func,
  className: PropTypes.string,
  type: PropTypes.string,
  leftIcon: PropTypes.node,
  rightIcon: PropTypes.node,
};

export default Button;