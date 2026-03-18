import React from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal, Button, Input, Select } from '@/components/ui';
import { formatCurrency, maskAccount } from '@/utils/format';
import { cardSchema } from '@/utils/validators';
import { CARD_TYPES } from '@/utils/constants';

/**
 * Issue new card modal
 */
export function IssueCardModal({ isOpen, onClose, onSubmit, isSubmitting, accounts }) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(cardSchema),
    defaultValues: {
      type: 'debit',
    },
  });

  const cardType = watch('type');
  const isCredit = cardType === 'credit';

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFormSubmit = (data) => {
    onSubmit(data, handleClose);
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Issue New Card" size="md">
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
        <Select
          label="Card Type"
          options={CARD_TYPES.map(type => ({
            value: type.value,
            label: type.label,
          }))}
          error={errors.type?.message}
          {...register('type')}
        />

        <Select
          label="Linked Account"
          options={accounts?.map((a) => ({
            value: a.id,
            label: `${a.type} - ${maskAccount(a.accountNo)} (${formatCurrency(a.balance)})`,
          })) || []}
          error={errors.accountId?.message}
          {...register('accountId')}
        />

        {isCredit && (
          <Input
            label="Credit Limit"
            type="number"
            step="0.01"
            min="500"
            placeholder="Enter credit limit"
            error={errors.creditLimit?.message}
            {...register('creditLimit', { valueAsNumber: true })}
          />
        )}

        <div className="bg-status-info/10 border border-status-info/20 rounded-lg p-3">
          <p className="text-xs text-ink-secondary">
            Your new card will be instantly available for online transactions. 
            Physical card will be delivered within 5-7 business days.
          </p>
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="ghost" className="flex-1" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="flex-1"
            loading={isSubmitting}
          >
            Issue Card
          </Button>
        </div>
      </form>
    </Modal>
  );
}

IssueCardModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  isSubmitting: PropTypes.bool,
  accounts: PropTypes.array,
};