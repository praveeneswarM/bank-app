import React from 'react';
import PropTypes from 'prop-types';
import { Inbox } from 'lucide-react';
import Button from './Button';

/**
 * Empty state component for lists and data
 * @param {Object} props
 * @param {React.ReactNode} props.icon - Icon component
 * @param {string} props.title - Title text
 * @param {string} props.description - Description text
 * @param {Object} props.action - Action button {label, onClick}
 */
const EmptyState = ({
  icon: Icon = Inbox,
  title = 'No data found',
  description,
  action,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="w-16 h-16 bg-surface-elevated rounded-full flex items-center justify-center mb-4">
        <Icon size={32} strokeWidth={1.5} className="text-ink-tertiary" />
      </div>
      <h3 className="text-lg font-medium text-ink-primary mb-2">{title}</h3>
      {description && (
        <p className="text-ink-secondary text-sm max-w-sm mb-6">{description}</p>
      )}
      {action && (
        <Button variant="secondary" size="sm" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
};

EmptyState.propTypes = {
  icon: PropTypes.elementType,
  title: PropTypes.string,
  description: PropTypes.string,
  action: PropTypes.shape({
    label: PropTypes.string.isRequired,
    onClick: PropTypes.func.isRequired,
  }),
};

export default EmptyState;