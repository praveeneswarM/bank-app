import { useQuery } from '@tanstack/react-query';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Wallet,
  TrendingUp,
  CreditCard,
  Clock,
  Send,
  FileText,
  CreditCard as CardIcon,
  Bell,
} from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';

import { getAccountSummary } from '@/api/accounts.api';
import { getTransactions } from '@/api/transactions.api';
import { getRates } from '@/api/fx.api';
import { getUnreadCount } from '@/api/notifications.api';
import useAuthStore from '@/store/auth.store';
import { Card, Skeleton, Badge, Button } from '@/components/ui';
import { KYCStatusBanner } from '@/components/features/kyc/KYCStatusBanner';
import { formatCurrency, formatRelative } from '@/utils/format';
import { queryKeys } from '@/utils/queryKeys';
import cn from '@/utils/cn';

/**
 * Summary stat card component
 */
function StatCard({ icon: Icon, label, value, change, loading }) {
  if (loading) {
    return (
      <Card className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-7 w-32" />
          </div>
          <Skeleton className="h-10 w-10 rounded-lg" />
        </div>
      </Card>
    );
  }

  const isPositive = change && change > 0;

  return (
    <Card className="p-5 hover:bg-surface-elevated transition-colors">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-ink-secondary mb-1">{label}</p>
          <p className="text-2xl font-mono font-semibold text-ink-primary">
            {value}
          </p>
          {change !== undefined && (
            <p className={cn(
              'text-xs mt-1',
              isPositive ? 'text-status-success' : 'text-status-error'
            )}>
              {isPositive ? '↑' : '↓'} {Math.abs(change)}% from last month
            </p>
          )}
        </div>
        <div className="p-2.5 bg-brand-500/10 rounded-lg">
          <Icon size={24} className="text-brand-500" />
        </div>
      </div>
    </Card>
  );
}

StatCard.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.string,
  change: PropTypes.number,
  loading: PropTypes.bool,
};

/**
 * Quick action button component
 */
function QuickAction({ icon: Icon, label, to }) {
  return (
    <Link to={to}>
      <Button variant="ghost" className="w-full justify-start gap-3">
        <Icon size={18} className="text-brand-500" />
        <span>{label}</span>
      </Button>
    </Link>
  );
}

QuickAction.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  to: PropTypes.string.isRequired,
};

/**
 * Main dashboard page
 */
export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);

  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: queryKeys.accounts.summary(), 
    queryFn: getAccountSummary,
  });

  const { data: recentTxns, isLoading: txnsLoading } = useQuery({
    queryKey: queryKeys.transactions.list({ limit: 5 }),
    queryFn: () => getTransactions({ limit: 5 }),
  });

  const { data: fxRates, isLoading: fxLoading } = useQuery({
    queryKey: queryKeys.fx.rates('USD'),
    queryFn: () => getRates({ base: 'USD' }),
    refetchInterval: 30000,
  });

  const { data: unreadCount } = useQuery({
    queryKey: queryKeys.notifications.unreadCount(),
    queryFn: getUnreadCount,
    refetchInterval: 30000,
  });

  const balanceHistory = [
    { date: '2024-01-01', balance: 12500 },
    { date: '2024-01-08', balance: 13200 },
    { date: '2024-01-15', balance: 12800 },
    { date: '2024-01-22', balance: 14100 },
    { date: '2024-01-29', balance: 13800 },
    { date: '2024-02-05', balance: 15200 },
  ];

  return (
    <div className="space-y-6">
      {user?.kycStatus !== 'verified' && <KYCStatusBanner status={user?.kycStatus} />}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Wallet}
          label="Total Balance"
          value={formatCurrency(summary?.totalBalance || 0)}
          change={5.2}
          loading={summaryLoading}
        />
        <StatCard
          icon={TrendingUp}
          label="Monthly Spend"
          value={formatCurrency(summary?.monthlySpend || 0)}
          change={-2.1}
          loading={summaryLoading}
        />
        <StatCard
          icon={CreditCard}
          label="Active Accounts"
          value={summary?.activeAccounts?.toString() || '0'}
          loading={summaryLoading}
        />
        <StatCard
          icon={Clock}
          label="Pending Payments"
          value={summary?.pendingPayments?.toString() || '0'}
          loading={summaryLoading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-5">
            <h3 className="text-lg font-semibold text-ink-primary mb-4">
              Balance Overview
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={balanceHistory}>
                  <defs>
                    <linearGradient id="balanceGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="date"
                    tickFormatter={(date) => format(new Date(date), 'MMM d')}
                    stroke="#4a5169"
                    tick={{ fill: '#8b93aa', fontSize: 12 }}
                  />
                  <YAxis
                    tickFormatter={(value) => formatCurrency(value)}
                    stroke="#4a5169"
                    tick={{ fill: '#8b93aa', fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#161b27',
                      border: '1px solid #252c3f',
                      borderRadius: '0.5rem',
                    }}
                    labelStyle={{ color: '#e8eaf4' }}
                    formatter={(value) => formatCurrency(value)}
                    labelFormatter={(label) => format(new Date(label), 'MMMM d, yyyy')}
                  />
                  <Area
                    type="monotone"
                    dataKey="balance"
                    stroke="#6366f1"
                    fill="url(#balanceGrad)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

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

            {txnsLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : !recentTxns?.length ? (
              <div className="text-center py-8">
                <p className="text-ink-secondary">No recent transactions</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentTxns.map((txn) => (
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
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="text-lg font-semibold text-ink-primary mb-4">
              Quick Actions
            </h3>
            <div className="space-y-2">
              <QuickAction icon={Send} label="Send Money" to="/payments" />
              <QuickAction icon={FileText} label="Pay Bills" to="/payments?tab=bill" />
              <QuickAction icon={CardIcon} label="Apply for Loan" to="/loans" />
              <QuickAction icon={CreditCard} label="View Cards" to="/cards" />
            </div>
          </Card>

        <Card className="p-5">
        <h3 className="text-lg font-semibold text-ink-primary mb-4">
            Exchange Rates
        </h3>
        {fxLoading ? (
            <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
            ))}
            </div>
        ) : (
            <div className="space-y-3">
            {Object.entries(fxRates?.rates || {}).slice(0, 4).map(([currency, rate]) => (
                <div
                key={currency}
                className="flex items-center justify-between py-2 border-b border-surface-border last:border-0"
                >
                <span className="text-ink-secondary">USD/{currency}</span>
                <span className="font-mono text-ink-primary">{Number(rate).toFixed(4)}</span>
                </div>
            ))}
            </div>
        )}
        </Card>

          {unreadCount > 0 && (
            <div className="bg-surface-card border border-surface-border rounded-lg p-4">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Bell size={20} className="text-brand-500" />
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-status-error rounded-full text-[10px] flex items-center justify-center text-white">
                    {unreadCount}
                  </span>
                </div>
                <p className="text-sm text-ink-primary">
                  You have {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

DashboardPage.propTypes = {};