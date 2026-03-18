import React from 'react';
import PropTypes from 'prop-types';
import { Wallet, TrendingUp, CreditCard, Clock } from 'lucide-react';
import { Card } from '@/components/ui';
import { Skeleton } from '@/components/ui';
import { formatCurrency } from '@/utils/format';
import cn from '@/utils/cn';

/**
 * Stat card component for balance summary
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
 * Balance summary component with multiple stat cards
 */
export function BalanceSummary({ summary, isLoading }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        icon={Wallet}
        label="Total Balance"
        value={formatCurrency(summary?.totalBalance || 0)}
        change={5.2}
        loading={isLoading}
      />
      <StatCard
        icon={TrendingUp}
        label="Monthly Spend"
        value={formatCurrency(summary?.monthlySpend || 0)}
        change={-2.1}
        loading={isLoading}
      />
      <StatCard
        icon={CreditCard}
        label="Active Accounts"
        value={summary?.activeAccounts?.toString() || '0'}
        loading={isLoading}
      />
      <StatCard
        icon={Clock}
        label="Pending Payments"
        value={summary?.pendingPayments?.toString() || '0'}
        loading={isLoading}
      />
    </div>
  );
}

BalanceSummary.propTypes = {
  summary: PropTypes.shape({
    totalBalance: PropTypes.number,
    monthlySpend: PropTypes.number,
    activeAccounts: PropTypes.number,
    pendingPayments: PropTypes.number,
  }),
  isLoading: PropTypes.bool,
};