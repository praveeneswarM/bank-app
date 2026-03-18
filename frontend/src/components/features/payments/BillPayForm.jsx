import React from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileText, Info } from 'lucide-react';
import { Card, Button, Input, Select } from '@/components/ui';
import { formatCurrency, maskAccount } from '@/utils/format';
import { billPaySchema } from '@/utils/validators';

const BILLERS = [
  { value: 'electricity', label: 'Electricity Board' },
  { value: 'water', label: 'Water Authority' },
  { value: 'internet', label: 'Internet Service Provider' },
  { value: 'insurance', label: 'Insurance Company' },
  { value: 'rent', label: 'Rent Payment' },
  { value: 'creditCard', label: 'Credit Card Bill' },
];

/**
 * Bill pay form component
 */
export function BillPayForm({ accounts, isLoading, onSubmit, isSubmitting }) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(billPaySchema),
  });

  const fromAccountId = watch('fromAccount');
  const selectedAccount = accounts?.find(a => a.id === fromAccountId);
  const amount = watch('amount');

  // Check if amount exceeds balance
  const hasInsufficientBalance = selectedAccount && amount > selectedAccount.balance;

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold text-ink-primary mb-4 flex items-center gap-2">
        <FileText size={20} className="text-brand-500" />
        Bill Payment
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
                Insufficient balance for this payment
              </p>
            )}
          </div>
        )}

        <Select
          label="Biller"
          placeholder="Select biller"
          options={BILLERS}
          error={errors.biller?.message}
          {...register('biller')}
        />

        <Input
          label="Consumer Number / Account ID"
          placeholder="Enter your consumer number"
          error={errors.consumerNumber?.message}
          {...register('consumerNumber')}
        />

        <Input
          label="Amount"
          type="number"
          step="0.01"
          min="0.01"
          placeholder="0.00"
          // ✅ Fix: Ensure error is always a string or undefined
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

BillPayForm.propTypes = {
  accounts: PropTypes.array,
  isLoading: PropTypes.bool,
  onSubmit: PropTypes.func.isRequired,
  isSubmitting: PropTypes.bool,
};