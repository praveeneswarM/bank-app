import React from 'react';
import PropTypes from 'prop-types';
import { format } from 'date-fns';
import { X, CreditCard } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { Button, Card, Badge, Skeleton } from '@/components/ui';
import { formatCurrency, maskAccount } from '@/utils/format';
import cn from '@/utils/cn';

/**
 * Account detail slide-out panel
 */
export function AccountDetail({ account, transactions, isLoading, onClose }) {
  if (!account) return null;

  // Mock balance history
  const balanceHistory = [
    { date: '2024-01-01', balance: account?.balance * 0.8 },
    { date: '2024-01-08', balance: account?.balance * 0.85 },
    { date: '2024-01-15', balance: account?.balance * 0.9 },
    { date: '2024-01-22', balance: account?.balance * 0.95 },
    { date: '2024-01-29', balance: account?.balance * 1.0 },
  ];

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-md bg-surface-card border-l border-surface-border shadow-xl overflow-y-auto z-50">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-ink-primary">Account Details</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X size={18} />
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Account Header */}
            <div className="bg-surface-elevated rounded-lg p-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-sm text-ink-secondary mb-1">Account Type</p>
                  <Badge variant="info">{account.type}</Badge>
                </div>
                <CreditCard size={24} className="text-brand-500" />
              </div>
              
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-ink-tertiary mb-1">Account Number</p>
                  <p className="font-mono text-lg text-ink-primary">
                    {maskAccount(account.accountNo)}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-ink-tertiary mb-1">IFSC Code</p>
                    <p className="font-mono text-ink-primary">{account.ifsc}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-tertiary mb-1">Sort Code</p>
                    <p className="font-mono text-ink-primary">{account.sortCode}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Balance Chart */}
            <div>
              <h3 className="text-sm font-medium text-ink-primary mb-3">Balance Trend (7 days)</h3>
              <div className="h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={balanceHistory}>
                    <defs>
                      <linearGradient id="balanceGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="balance"
                      stroke="#6366f1"
                      fill="url(#balanceGrad)"
                      strokeWidth={2}
                    />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(date) => format(new Date(date), 'dd MMM')}
                      stroke="#4a5169"
                      tick={{ fill: '#8b93aa', fontSize: 10 }}
                    />
                    <Tooltip
                      formatter={(value) => formatCurrency(value)}
                      labelFormatter={(label) => format(new Date(label), 'MMMM d, yyyy')}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Transactions */}
            <div>
              <h3 className="text-sm font-medium text-ink-primary mb-3">Recent Transactions</h3>
              <div className="space-y-2">
                {transactions?.slice(0, 5).map((txn) => (
                  <div
                    key={txn.id}
                    className="flex items-center justify-between p-3 bg-surface-elevated rounded-lg"
                  >
                    <div>
                      <p className="text-sm text-ink-primary">{txn.description}</p>
                      <p className="text-xs text-ink-secondary">
                        {format(new Date(txn.createdAt), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <p className={cn(
                      'font-mono text-sm',
                      txn.type === 'credit' ? 'text-status-success' : 'text-status-error'
                    )}>
                      {txn.type === 'credit' ? '+' : '-'}{formatCurrency(txn.amount)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

AccountDetail.propTypes = {
  account: PropTypes.shape({
    id: PropTypes.string,
    accountNo: PropTypes.string,
    type: PropTypes.string,
    balance: PropTypes.number,
    ifsc: PropTypes.string,
    sortCode: PropTypes.string,
  }),
  transactions: PropTypes.array,
  isLoading: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
};