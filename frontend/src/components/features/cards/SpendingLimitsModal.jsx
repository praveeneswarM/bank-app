import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal, Button, Input } from '@/components/ui';
import { formatCurrency } from '@/utils/format';
import cn from '@/utils/cn';  // ✅ ADD THIS IMPORT

const limitsSchema = z.object({
  dailyLimit: z.number().min(100).max(10000),
  monthlyLimit: z.number().min(500).max(50000),
});

/**
 * Spending limits modal
 */
export function SpendingLimitsModal({ isOpen, onClose, onSubmit, isSubmitting, card }) {
  const [dailyUsage, setDailyUsage] = useState(432); // Mock usage
  const [monthlyUsage, setMonthlyUsage] = useState(1250.50); // Mock usage

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(limitsSchema),
    defaultValues: {
      dailyLimit: card?.dailyLimit || 1000,
      monthlyLimit: card?.monthlyLimit || 5000,
    },
  });

  const dailyLimit = watch('dailyLimit');
  const monthlyLimit = watch('monthlyLimit');

  const dailyProgress = (dailyUsage / dailyLimit) * 100;
  const monthlyProgress = (monthlyUsage / monthlyLimit) * 100;

  const handleFormSubmit = (data) => {
    onSubmit({ ...data, cardId: card?.id }, onClose);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Spending Limits" size="md">
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
        {/* Daily Limit */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-ink-primary">Daily Limit</label>
            <span className="font-mono text-brand-500">{formatCurrency(dailyLimit)}</span>
          </div>
          
          <Input
            type="range"
            min="100"
            max="10000"
            step="100"
            {...register('dailyLimit', { valueAsNumber: true })}
            className="w-full accent-brand-500"
          />
          
          <div className="flex justify-between text-xs text-ink-tertiary">
            <span>$100</span>
            <span>$10,000</span>
          </div>

          <div className="bg-surface-elevated rounded-lg p-3">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-ink-secondary">Today's Usage</span>
              <span className="text-ink-primary">{formatCurrency(dailyUsage)}</span>
            </div>
            <div className="w-full h-2 bg-surface-border rounded-full overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-300',
                  dailyProgress > 90 ? 'bg-status-error' : 'bg-brand-500'
                )}
                style={{ width: `${Math.min(dailyProgress, 100)}%` }}
              />
            </div>
          </div>
          {errors.dailyLimit && (
            <p className="text-status-error text-xs">{errors.dailyLimit.message}</p>
          )}
        </div>

        {/* Monthly Limit */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-ink-primary">Monthly Limit</label>
            <span className="font-mono text-brand-500">{formatCurrency(monthlyLimit)}</span>
          </div>
          
          <Input
            type="range"
            min="500"
            max="50000"
            step="500"
            {...register('monthlyLimit', { valueAsNumber: true })}
            className="w-full accent-brand-500"
          />
          
          <div className="flex justify-between text-xs text-ink-tertiary">
            <span>$500</span>
            <span>$50,000</span>
          </div>

          <div className="bg-surface-elevated rounded-lg p-3">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-ink-secondary">This Month's Usage</span>
              <span className="text-ink-primary">{formatCurrency(monthlyUsage)}</span>
            </div>
            <div className="w-full h-2 bg-surface-border rounded-full overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-300',
                  monthlyProgress > 90 ? 'bg-status-error' : 'bg-brand-500'
                )}
                style={{ width: `${Math.min(monthlyProgress, 100)}%` }}
              />
            </div>
          </div>
          {errors.monthlyLimit && (
            <p className="text-status-error text-xs">{errors.monthlyLimit.message}</p>
          )}
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="ghost" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="flex-1"
            loading={isSubmitting}
          >
            Update Limits
          </Button>
        </div>
      </form>
    </Modal>
  );
}

SpendingLimitsModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  isSubmitting: PropTypes.bool,
  card: PropTypes.shape({
    id: PropTypes.string,
    dailyLimit: PropTypes.number,
    monthlyLimit: PropTypes.number,
  }),
};