import React from 'react';
import PropTypes from 'prop-types';
import { Snowflake, ThermometerSun, Settings, Eye, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui';

/**
 * Card actions component
 */
export function CardActions({ card, onFreeze, onSetLimit, onViewPIN, onReportLost }) {
  return (
    <div className="flex gap-2">
      <Button
        variant={card.frozen ? 'danger' : 'ghost'}
        size="sm"
        onClick={() => onFreeze(card.id, !card.frozen)}
        className="flex-1"
      >
        {card.frozen ? (
          <>
            <ThermometerSun size={16} className="mr-2" />
            Unfreeze
          </>
        ) : (
          <>
            <Snowflake size={16} className="mr-2" />
            Freeze
          </>
        )}
      </Button>
      
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onSetLimit(card.id)}
        className="flex-1"
      >
        <Settings size={16} className="mr-2" />
        Limits
      </Button>
      
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onViewPIN(card.id)}
        className="flex-1"
      >
        <Eye size={16} className="mr-2" />
        PIN
      </Button>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => onReportLost(card.id)}
        className="text-status-error hover:text-status-error flex-1"
      >
        <AlertTriangle size={16} className="mr-2" />
        Lost
      </Button>
    </div>
  );
}

CardActions.propTypes = {
  card: PropTypes.shape({
    id: PropTypes.string.isRequired,
    frozen: PropTypes.bool.isRequired,
  }).isRequired,
  onFreeze: PropTypes.func.isRequired,
  onSetLimit: PropTypes.func.isRequired,
  onViewPIN: PropTypes.func.isRequired,
  onReportLost: PropTypes.func.isRequired,
};