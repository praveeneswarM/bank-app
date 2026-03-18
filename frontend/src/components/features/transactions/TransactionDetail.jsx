import React from 'react';
import PropTypes from 'prop-types';
import { format } from 'date-fns';
import { X, Download, FileText } from 'lucide-react';
import { Button, Card, Badge, Skeleton } from '@/components/ui';
import { formatCurrency } from '@/utils/format';
import cn from '@/utils/cn';

/**
 * Transaction detail modal
 */
export function TransactionDetail({ transaction, isLoading, onClose, onDownload }) {
  if (!transaction && !isLoading) return null;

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
    <div className="fixed inset-y-0 right-0 w-full max-w-md bg-surface-card border-l border-surface-border shadow-xl overflow-y-auto z-50">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-ink-primary">Transaction Details</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X size={18} />
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-60 w-full" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Amount and Status */}
            <Card className="p-6 text-center">
              <p className="text-sm text-ink-secondary mb-2">Amount</p>
              <p className={cn(
                'text-4xl font-mono font-bold mb-3',
                transaction.type === 'credit' ? 'text-status-success' : 'text-status-error'
              )}>
                {transaction.type === 'credit' ? '+' : '-'}{formatCurrency(transaction.amount)}
              </p>
              <Badge variant={getStatusVariant(transaction.status)} size="lg">
                {transaction.status.toUpperCase()}
              </Badge>
            </Card>

            {/* Transaction Details */}
            <Card className="p-5 space-y-4">
              <div className="flex justify-between pb-3 border-b border-surface-border">
                <span className="text-ink-secondary">Description</span>
                <span className="text-ink-primary font-medium">{transaction.description}</span>
              </div>
              
              <div className="flex justify-between pb-3 border-b border-surface-border">
                <span className="text-ink-secondary">Date & Time</span>
                <span className="text-ink-primary">
                  {format(new Date(transaction.createdAt), 'MMM d, yyyy h:mm a')}
                </span>
              </div>
              
              <div className="flex justify-between pb-3 border-b border-surface-border">
                <span className="text-ink-secondary">Reference No.</span>
                <span className="font-mono text-ink-primary">{transaction.referenceNo}</span>
              </div>
              
              <div className="flex justify-between pb-3 border-b border-surface-border">
                <span className="text-ink-secondary">Type</span>
                <Badge variant="info">{transaction.category || 'Transfer'}</Badge>
              </div>
              
              {transaction.fromAccount && (
                <div className="flex justify-between pb-3 border-b border-surface-border">
                  <span className="text-ink-secondary">From Account</span>
                  <span className="font-mono text-ink-primary">••••{transaction.fromAccount.slice(-4)}</span>
                </div>
              )}
              
              {transaction.toAccount && (
                <div className="flex justify-between pb-3 border-b border-surface-border">
                  <span className="text-ink-secondary">To Account</span>
                  <span className="font-mono text-ink-primary">••••{transaction.toAccount.slice(-4)}</span>
                </div>
              )}
            </Card>

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => onDownload?.(transaction.id)}
              >
                <Download size={18} className="mr-2" />
                Download Receipt
              </Button>
              <Button variant="ghost" className="flex-1">
                <FileText size={18} className="mr-2" />
                View Statement
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

TransactionDetail.propTypes = {
  transaction: PropTypes.shape({
    id: PropTypes.string,
    description: PropTypes.string,
    amount: PropTypes.number,
    type: PropTypes.string,
    status: PropTypes.string,
    createdAt: PropTypes.string,
    referenceNo: PropTypes.string,
    category: PropTypes.string,
    fromAccount: PropTypes.string,
    toAccount: PropTypes.string,
  }),
  isLoading: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
  onDownload: PropTypes.func,
};