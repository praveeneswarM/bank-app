import React from 'react';
import PropTypes from 'prop-types';
import { Card, Skeleton } from '@/components/ui';

/**
 * FX rate ticker component
 */
export function FXTicker({ rates, isLoading, base = 'USD' }) {
  return (
    <Card className="p-5">
      <h3 className="text-lg font-semibold text-ink-primary mb-4">
        Exchange Rates
      </h3>
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {Object.entries(rates || {}).slice(0, 4).map(([currency, rate]) => (
            <div
              key={currency}
              className="flex items-center justify-between py-2 border-b border-surface-border last:border-0"
            >
              <span className="text-ink-secondary">{base}/{currency}</span>
              <span className="font-mono text-ink-primary">{rate.toFixed(4)}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

FXTicker.propTypes = {
  rates: PropTypes.objectOf(PropTypes.number),
  isLoading: PropTypes.bool,
  base: PropTypes.string,
};