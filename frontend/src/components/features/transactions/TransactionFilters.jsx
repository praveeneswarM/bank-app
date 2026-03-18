import React from 'react';
import PropTypes from 'prop-types';
import { Filter, X, DollarSign } from 'lucide-react';
import { format } from 'date-fns';
import { Card, Button, Input, Select } from '@/components/ui';
import cn from '@/utils/cn';
import { TRANSACTION_TYPES } from '@/utils/constants';

/**
 * Filter tag component
 */
function FilterTag({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1.5 bg-surface-elevated text-ink-secondary px-3 py-1 rounded-full text-sm">
      {label}
      <button
        onClick={onRemove}
        className="hover:text-ink-primary transition-colors"
        aria-label={`Remove ${label} filter`}
      >
        <X size={14} />
      </button>
    </span>
  );
}

FilterTag.propTypes = {
  label: PropTypes.string.isRequired,
  onRemove: PropTypes.func.isRequired,
};

/**
 * Transaction filters component
 */
export function TransactionFilters({
  filters,
  accounts = [],
  onFilterChange,
  onClearFilters,
  activeFilterCount,
  isOpen,
  onToggle,
}) {
  const handleChange = (key, value) => {
    onFilterChange({ ...filters, [key]: value });
  };

  return (
    <div className="space-y-4">
      {/* Filter Toggle Button */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={onToggle}
          className={cn(
            'relative',
            activeFilterCount > 0 && 'text-brand-500'
          )}
        >
          <Filter size={18} className="mr-2" />
          Filters
          {activeFilterCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-brand-500 rounded-full text-[10px] flex items-center justify-center text-white">
              {activeFilterCount}
            </span>
          )}
        </Button>
      </div>

      {/* Filter Panel */}
      {isOpen && (
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-ink-primary">Filter Transactions</h3>
            <Button variant="ghost" size="sm" onClick={onClearFilters}>
              Clear all
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Select
              label="Account"
              options={[
                { value: '', label: 'All Accounts' },
                ...(accounts?.map((a) => ({
                  value: a.id,
                  label: `${a.type} (${a.accountNo.slice(-4)})`,
                })) || []),
              ]}
              value={filters.accountId || ''}
              onChange={(e) => handleChange('accountId', e.target.value)}
            />

            <Input
              label="From Date"
              type="date"
              value={filters.fromDate || ''}
              onChange={(e) => handleChange('fromDate', e.target.value)}
              max={filters.toDate || undefined}
            />

            <Input
              label="To Date"
              type="date"
              value={filters.toDate || ''}
              onChange={(e) => handleChange('toDate', e.target.value)}
              min={filters.fromDate || undefined}
              max={format(new Date(), 'yyyy-MM-dd')}
            />

            <Select
              label="Type"
              options={[
                { value: '', label: 'All Types' },
                ...TRANSACTION_TYPES,
              ]}
              value={filters.type || ''}
              onChange={(e) => handleChange('type', e.target.value)}
            />

            <Input
              label="Min Amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="$0.00"
              value={filters.minAmount || ''}
              onChange={(e) => handleChange('minAmount', e.target.value)}
              prefixIcon={<DollarSign size={16} className="text-ink-tertiary" />}
            />

            <Input
              label="Max Amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="$9999.99"
              value={filters.maxAmount || ''}
              onChange={(e) => handleChange('maxAmount', e.target.value)}
              prefixIcon={<DollarSign size={16} className="text-ink-tertiary" />}
            />
          </div>
        </Card>
      )}

      {/* Active Filters Tags */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.accountId && (
            <FilterTag
              label={`Account: ${accounts?.find((a) => a.id === filters.accountId)?.type}`}
              onRemove={() => handleChange('accountId', '')}
            />
          )}
          {filters.fromDate && (
            <FilterTag
              label={`From: ${format(new Date(filters.fromDate), 'MMM d, yyyy')}`}
              onRemove={() => handleChange('fromDate', '')}
            />
          )}
          {filters.toDate && (
            <FilterTag
              label={`To: ${format(new Date(filters.toDate), 'MMM d, yyyy')}`}
              onRemove={() => handleChange('toDate', '')}
            />
          )}
          {filters.type && (
            <FilterTag
              label={`Type: ${filters.type}`}
              onRemove={() => handleChange('type', '')}
            />
          )}
          {(filters.minAmount || filters.maxAmount) && (
            <FilterTag
              label={`Amount: $${filters.minAmount || '0'} - $${filters.maxAmount || '∞'}`}
              onRemove={() => {
                handleChange('minAmount', '');
                handleChange('maxAmount', '');
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

TransactionFilters.propTypes = {
  filters: PropTypes.object.isRequired,
  accounts: PropTypes.array,
  onFilterChange: PropTypes.func.isRequired,
  onClearFilters: PropTypes.func.isRequired,
  activeFilterCount: PropTypes.number.isRequired,
  isOpen: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
};