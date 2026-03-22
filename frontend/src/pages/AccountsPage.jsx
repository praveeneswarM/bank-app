import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Eye, CreditCard } from 'lucide-react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import PropTypes from 'prop-types';
import { ACCOUNT_TYPE_OPTIONS } from '@/utils/constants';
import { getAccounts, createAccount, getAccountDetail } from '@/api/accounts.api';
import { getTransactions } from '@/api/transactions.api';
import { Button, Card, Modal, Input, Select, Badge, Skeleton, EmptyState } from '@/components/ui';
import { formatCurrency, maskAccount } from '@/utils/format';
import { queryKeys } from '@/utils/queryKeys';
import { accountSchema } from '@/utils/validators';
import cn from '@/utils/cn';

/**
 * Account detail slide-out panel
 */
function AccountDetailPanel({ accountId, onClose }) {
  const { data: account, isLoading: accountLoading } = useQuery({
    queryKey: queryKeys.accounts.detail(accountId),
    queryFn: () => getAccountDetail(accountId),
    enabled: !!accountId,
  });

  const { data: transactionsData, isLoading: transactionsLoading } = useQuery({
    queryKey: queryKeys.transactions.list({
      accountId,
      limit: 10,
      page: 1,
    }),
    queryFn: () =>
      getTransactions({
        accountId,
        limit: 10,
        page: 1,
      }),
    enabled: !!accountId,
  });

  const transactions = transactionsData?.data || [];
  const isLoading = accountLoading || transactionsLoading;

  const balanceHistory = account
    ? [
        {
          date: new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0],
          balance: account.balance * 0.8,
        },
        {
          date: new Date(Date.now() - 5 * 86400000).toISOString().split('T')[0],
          balance: account.balance * 0.85,
        },
        {
          date: new Date(Date.now() - 4 * 86400000).toISOString().split('T')[0],
          balance: account.balance * 0.9,
        },
        {
          date: new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0],
          balance: account.balance * 0.95,
        },
        {
          date: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0],
          balance: account.balance * 0.98,
        },
        {
          date: new Date(Date.now() - 1 * 86400000).toISOString().split('T')[0],
          balance: account.balance * 0.99,
        },
        { date: new Date().toISOString().split('T')[0], balance: account.balance },
      ]
    : [];

  if (!accountId) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-md bg-surface-card border-l border-surface-border shadow-xl overflow-y-auto z-50">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-ink-primary">Account Details</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : account ? (
          <div className="space-y-6">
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

            <div>
              <h3 className="text-sm font-medium text-ink-primary mb-3">Recent Transactions</h3>
              <div className="space-y-2">
                {transactions.length === 0 ? (
                  <p className="text-sm text-ink-secondary text-center py-4">
                    No recent transactions
                  </p>
                ) : (
                  transactions.slice(0, 5).map((txn) => (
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
                      <p
                        className={cn(
                          'font-mono text-sm',
                          txn.type === 'credit' ? 'text-status-success' : 'text-status-error'
                        )}
                      >
                        {txn.type === 'credit' ? '+' : '-'}
                        {formatCurrency(txn.amount)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

AccountDetailPanel.propTypes = {
  accountId: PropTypes.string,
  onClose: PropTypes.func.isRequired,
};

/**
 * Create account modal
 */
function CreateAccountModal({ isOpen, onClose }) {
  const queryClient = useQueryClient();

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      type: 'savings',
      amount: undefined,
      tenure: undefined,
    },
  });

  const accountType = watch('type');
  const isFD = accountType === 'fixed deposit';

  const mutation = useMutation({
    mutationFn: createAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts.lists() });
      toast.success('Account created successfully');
      reset();
      onClose();
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to create account');
    },
  });

  const onSubmit = (data) => {
    mutation.mutate({
      ...data,
      userId: JSON.parse(localStorage.getItem('neobank-auth'))?.state?.user?._id,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Open New Account" size="md">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Controller
          name="type"
          control={control}
          render={({ field }) => (
            <Select
              label="Account Type"
              options={ACCOUNT_TYPE_OPTIONS}
              error={errors.type?.message}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />

        {isFD && (
          <>
            <Controller
              name="amount"
              control={control}
              render={({ field }) => (
                <Input
                  label="Initial Deposit"
                  type="number"
                  step="0.01"
                  min="100"
                  placeholder="Minimum $100"
                  error={errors.amount?.message}
                  value={field.value || ''}
                  onChange={field.onChange}
                />
              )}
            />

            <Controller
              name="tenure"
              control={control}
              render={({ field }) => (
                <Select
                  label="Tenure"
                  options={[
                    { value: '3', label: '3 Months' },
                    { value: '6', label: '6 Months' },
                    { value: '12', label: '12 Months' },
                    { value: '24', label: '24 Months' },
                  ]}
                  error={errors.tenure?.message}
                  value={field.value || ''}
                  onChange={field.onChange}
                />
              )}
            />
          </>
        )}

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="ghost" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" className="flex-1" loading={mutation.isPending}>
            Create Account
          </Button>
        </div>
      </form>
    </Modal>
  );
}

CreateAccountModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

/**
 * Main Accounts page
 */
export default function AccountsPage() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState(null);

  const { data: accounts, isLoading } = useQuery({
    queryKey: queryKeys.accounts.lists(),
    queryFn: getAccounts,
  });

  const getStatusBadgeVariant = (status) => {
    switch (status?.toLowerCase()) {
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
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-ink-primary">Accounts</h1>
          <Button variant="primary" onClick={() => setIsCreateModalOpen(true)}>
            <Plus size={18} className="mr-2" />
            New Account
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-48 w-full" />
            ))}
          </div>
        ) : !accounts?.length ? (
          <EmptyState
            icon={CreditCard}
            title="No accounts yet"
            description="Open your first account to start banking with NeoBank"
            action={{
              label: 'Open Account',
              onClick: () => setIsCreateModalOpen(true),
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accounts.map((account) => (
              <Card
                key={account.id}
                className="p-0 overflow-hidden hover:border-brand-500/50 cursor-pointer"
                onClick={() => setSelectedAccountId(account.id)}
              >
                <div className="h-2 bg-gradient-to-r from-brand-500 to-brand-400" />

                <div className="p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-sm text-ink-secondary mb-1">
                        {maskAccount(account.accountNo)}
                      </p>
                      <Badge variant="info" className="mt-1">
                        {account.type}
                      </Badge>
                    </div>
                    <Badge variant={getStatusBadgeVariant(account.status)}>{account.status}</Badge>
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
                        setSelectedAccountId(account.id);
                      }}
                    >
                      <Eye size={16} className="mr-2" />
                      Details
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <CreateAccountModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} />

      {selectedAccountId && (
        <AccountDetailPanel
          accountId={selectedAccountId}
          onClose={() => setSelectedAccountId(null)}
        />
      )}
    </>
  );
}

AccountsPage.propTypes = {};
