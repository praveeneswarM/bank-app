import React from 'react';
import PropTypes from 'prop-types';
import { format } from 'date-fns';
import { Badge } from '@/components/ui';
import { formatCurrency } from '@/utils/format';
import cn from '@/utils/cn';

/**
 * Transaction row component for tables
 */
export function TransactionRow({ transaction, onClick }) {
  const getStatusVariant = (status) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'pending':
        return 'warning';
      case 'failed':
        return 'error';
      case 'reversed':
        return 'info';
      default:
        return 'default';
    }
  };

  return (
    <tr
      onClick={() => onClick?.(transaction.id)}
      className="hover:bg-surface-elevated/50 cursor-pointer transition-colors"
    >
      <td className="px-6 py-4 whitespace-nowrap">
        <div>
          <p className="text-ink-primary">{format(new Date(transaction.createdAt), 'MMM d, yyyy')}</p>
          <p className="text-xs text-ink-secondary">{format(new Date(transaction.createdAt), 'h:mm a')}</p>
        </div>
      </td>
      <td className="px-6 py-4">
        <p className="text-ink-primary">{transaction.description}</p>
        {transaction.referenceNo && (
          <p className="text-xs font-mono text-ink-secondary">Ref: {transaction.referenceNo}</p>
        )}
      </td>
      <td className="px-6 py-4">
        <span className="font-mono text-xs text-ink-secondary">{transaction.referenceNo}</span>
      </td>
      <td className="px-6 py-4">
        <Badge variant="info">{transaction.category || 'Transfer'}</Badge>
      </td>
      <td className="px-6 py-4 text-right">
        <p className={cn(
          'font-mono font-medium',
          transaction.type === 'credit' ? 'text-status-success' : 'text-status-error'
        )}>
          {transaction.type === 'credit' ? '+' : '-'}{formatCurrency(transaction.amount)}
        </p>
      </td>
      <td className="px-6 py-4 text-center">
        <Badge variant={getStatusVariant(transaction.status)}>
          {transaction.status}
        </Badge>
      </td>
    </tr>
  );
}

TransactionRow.propTypes = {
  transaction: PropTypes.shape({
    id: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    amount: PropTypes.number.isRequired,
    type: PropTypes.oneOf(['credit', 'debit']).isRequired,
    status: PropTypes.string.isRequired,
    createdAt: PropTypes.string.isRequired,
    referenceNo: PropTypes.string,
    category: PropTypes.string,
  }).isRequired,
  onClick: PropTypes.func,
};