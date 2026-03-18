import React from 'react';
import PropTypes from 'prop-types';
import { Eye, CreditCard } from 'lucide-react';
import { Card, Badge, Button } from '@/components/ui';
import { formatCurrency, maskAccount } from '@/utils/format';
import { ACCOUNT_TYPES } from '@/utils/constants';

/**
 * Account card component
 */
export function AccountCard({ account, onViewDetails }) {
  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case 'active':
        return 'success';
      case 'inactive':
        return 'warning';
      case 'closed':
        return 'error';
      default:
        return 'default';
    }
  };

  return (
    <Card
      className="p-0 overflow-hidden hover:border-brand-500/50 cursor-pointer"
      onClick={() => onViewDetails(account.id)}
    >
      {/* Gradient Header */}
      <div className="h-2 bg-gradient-to-r from-brand-700 to-brand-600" />
      
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-sm text-ink-secondary mb-1">
              {maskAccount(account.accountNo)}
            </p>
            <Badge variant="info" className="mt-1">
              {ACCOUNT_TYPES[account.type] || account.type}
            </Badge>
          </div>
          <Badge variant={getStatusBadgeVariant(account.status)}>
            {account.status}
          </Badge>
        </div>

        <div className="mb-4">
          <p className="text-xs text-ink-tertiary mb-1">Balance</p>
          <p className="text-2xl font-mono font-semibold text-ink-primary">
            {formatCurrency(account.balance)}
          </p>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-surface-border">
          <div>
            <p className="text-xs text-ink-tertiary">IFSC</p>
            <p className="font-mono text-sm text-ink-primary">{account.ifsc}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails(account.id);
            }}
          >
            <Eye size={16} className="mr-2" />
            Details
          </Button>
        </div>
      </div>
    </Card>
  );
}

AccountCard.propTypes = {
  account: PropTypes.shape({
    id: PropTypes.string.isRequired,
    accountNo: PropTypes.string.isRequired,
    type: PropTypes.string.isRequired,
    balance: PropTypes.number.isRequired,
    status: PropTypes.string.isRequired,
    ifsc: PropTypes.string.isRequired,
  }).isRequired,
  onViewDetails: PropTypes.func.isRequired,
};