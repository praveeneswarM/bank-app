import React from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal, Button, Input, Select } from '@/components/ui';
import { accountSchema } from '@/utils/validators';
import { ACCOUNT_TYPES } from '@/utils/constants';

/**
 * Create account modal
 */
export function CreateAccountModal({ isOpen, onClose, onSubmit, isSubmitting }) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      type: 'savings',
    },
  });

  const accountType = watch('type');
  const isFD = accountType === 'fixed deposit';

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFormSubmit = (data) => {
    onSubmit(data, handleClose);
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Open New Account" size="md">
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
        <Select
          label="Account Type"
          options={ACCOUNT_TYPES.map(type => ({
            value: type.value,
            label: type.label,
          }))}
          error={errors.type?.message}
          {...register('type')}
        />

        {isFD && (
          <>
            <Input
              label="Initial Deposit"
              type="number"
              step="0.01"
              min="100"
              placeholder="Minimum $100"
              error={errors.amount?.message}
              {...register('amount', { valueAsNumber: true })}
            />

            <Select
              label="Tenure"
              options={[
                { value: '3', label: '3 Months' },
                { value: '6', label: '6 Months' },
                { value: '12', label: '12 Months' },
                { value: '24', label: '24 Months' },
              ]}
              error={errors.tenure?.message}
              {...register('tenure')}
            />
          </>
        )}

        <div className="flex gap-3 pt-4">
          <Button
            type="button"
            variant="ghost"
            className="flex-1"
            onClick={handleClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="flex-1"
            loading={isSubmitting}
          >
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
  onSubmit: PropTypes.func.isRequired,
  isSubmitting: PropTypes.bool,
};