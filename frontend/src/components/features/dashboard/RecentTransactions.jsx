import React from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { TrendingUp } from 'lucide-react';
import { Card, Skeleton } from '@/components/ui';
import { formatCurrency, formatRelative } from '@/utils/format';
import cn from '@/utils/cn';

/**
 * Recent transactions component for dashboard
 */
export function RecentTransactions({ transactions, isLoading }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-ink-primary">
          Recent Transactions
        </h3>
        <Link
          to="/transactions"
          className="text-sm text-brand-500 hover:text-brand-400 transition-colors"
        >
          View All
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : !transactions?.length ? (
        <div className="text-center py-8">
          <p className="text-ink-secondary">No recent transactions</p>
        </div>
      ) : (
        <div className="space-y-3">
          {transactions.map((txn) => (
            <Link
              key={txn.id}
              to={`/transactions/${txn.id}`}
              className="flex items-center justify-between p-3 rounded-lg hover:bg-surface-elevated transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  'p-2 rounded-lg',
                  txn.type === 'credit' ? 'bg-status-success/10' : 'bg-status-error/10'
                )}>
                  {txn.type === 'credit' ? (
                    <TrendingUp size={18} className="text-status-success" />
                  ) : (
                    <TrendingUp size={18} className="text-status-error rotate-180" />
                  )}
                </div>
                <div>
                  <p className="font-medium text-ink-primary">{txn.description}</p>
                  <p className="text-xs text-ink-secondary">
                    {formatRelative(txn.createdAt)}
                  </p>
                </div>
              </div>
              <p className={cn(
                'font-mono font-medium',
                txn.type === 'credit' ? 'text-status-success' : 'text-status-error'
              )}>
                {txn.type === 'credit' ? '+' : '-'}{formatCurrency(txn.amount)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </Card>
  );
}

RecentTransactions.propTypes = {
  transactions: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      description: PropTypes.string.isRequired,
      amount: PropTypes.number.isRequired,
      type: PropTypes.oneOf(['credit', 'debit']).isRequired,
      createdAt: PropTypes.string.isRequired,
    })
  ),
  isLoading: PropTypes.bool,
};