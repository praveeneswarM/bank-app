import React from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Send, Info } from 'lucide-react';
import { Card, Button, Input, Select } from '@/components/ui';
import { formatCurrency, maskAccount } from '@/utils/format';
import { transferSchema } from '@/utils/validators';

/**
 * Transfer form component
 */
export function TransferForm({ accounts, isLoading, onSubmit, isSubmitting }) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(transferSchema),
  });

  const fromAccountId = watch('fromAccount');
  const selectedAccount = accounts?.find(a => a.id === fromAccountId);
  const amount = watch('amount');

  // Check if amount exceeds balance
  const hasInsufficientBalance = selectedAccount && amount > selectedAccount.balance;

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold text-ink-primary mb-4 flex items-center gap-2">
        <Send size={20} className="text-brand-500" />
        Fund Transfer
      </h3>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Select
          label="From Account"
          placeholder="Select source account"
          options={accounts?.map(a => ({
            value: a.id,
            label: `${a.type} - ${maskAccount(a.accountNo)} (${formatCurrency(a.balance)})`,
          })) || []}
          error={errors.fromAccount?.message}
          {...register('fromAccount')}
          disabled={isLoading}
        />

        {selectedAccount && (
          <div className="bg-surface-elevated rounded-lg p-3 text-sm">
            <div className="flex justify-between mb-1">
              <span className="text-ink-secondary">Available Balance</span>
              <span className="font-mono text-ink-primary">{formatCurrency(selectedAccount.balance)}</span>
            </div>
            {hasInsufficientBalance && (
              <p className="text-status-error text-xs flex items-center gap-1 mt-1">
                <Info size={12} />
                Insufficient balance for this transfer
              </p>
            )}
          </div>
        )}

        <Input
          label="Beneficiary Account Number"
          placeholder="Enter 16-digit account number"
          maxLength={16}
          error={errors.toAccountNo?.message}
          {...register('toAccountNo')}
        />

        <Input
          label="IFSC Code"
          placeholder="Enter 11-digit IFSC code"
          maxLength={11}
          className="uppercase"
          error={errors.toIfsc?.message}
          {...register('toIfsc')}
        />

        <Input
          label="Amount"
          type="number"
          step="0.01"
          min="0.01"
          placeholder="0.00"
          error={errors.amount?.message || (hasInsufficientBalance ? 'Insufficient balance' : undefined)}
          {...register('amount', { valueAsNumber: true })}
        />

        <Input
          label="Remarks (Optional)"
          placeholder="Add a note"
          error={errors.remarks?.message}
          {...register('remarks')}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          loading={isSubmitting}
          disabled={isSubmitting || hasInsufficientBalance}
        >
          Continue to Review
        </Button>
      </form>
    </Card>
  );
}

TransferForm.propTypes = {
  accounts: PropTypes.array,
  isLoading: PropTypes.bool,
  onSubmit: PropTypes.func.isRequired,
  isSubmitting: PropTypes.bool,
};