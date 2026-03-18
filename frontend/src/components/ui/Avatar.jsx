import React from 'react';
import PropTypes from 'prop-types';
import { User } from 'lucide-react';
import cn from '@/utils/cn';

/**
 * Avatar component for user profile images
 * @param {Object} props
 * @param {string} props.name - User's full name (for initials)
 * @param {string} props.src - Image source URL
 * @param {string} props.size - Avatar size (sm|md|lg)
 * @param {string} props.className - Additional classes
 */
const Avatar = ({  // Remove 'export' from here
  name,
  src,
  size = 'md',
  className = '',
}) => {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
  };

  const getInitials = () => {
    if (!name) return null;
    return name
      .split(' ')
      .map(part => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Avatar'}
        className={cn(
          'rounded-full object-cover bg-surface-elevated',
          sizeClasses[size],
          className
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        'rounded-full bg-surface-elevated flex items-center justify-center text-ink-secondary font-medium',
        sizeClasses[size],
        className
      )}
    >
      {name ? getInitials() : <User size={size === 'sm' ? 16 : size === 'md' ? 20 : 24} strokeWidth={1.5} />}
    </div>
  );
};

Avatar.propTypes = {
  name: PropTypes.string,
  src: PropTypes.string,
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  className: PropTypes.string,
};

export default Avatar;  // Add default export at the end