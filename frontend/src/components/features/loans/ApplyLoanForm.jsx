import React from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileText, AlertTriangle } from 'lucide-react';
import { Modal, Button, Input, Select } from '@/components/ui';
import { formatCurrency, maskAccount } from '@/utils/format';
import { loanSchema } from '@/utils/validators';

const LOAN_TYPES = [
  { value: 'personal', label: 'Personal Loan' },
  { value: 'home', label: 'Home Loan' },
  { value: 'auto', label: 'Auto Loan' },
  { value: 'education', label: 'Education Loan' },
  { value: 'business', label: 'Business Loan' },
];

/**
 * Apply for loan form modal
 */
export function ApplyLoanForm({ isOpen, onClose, onSubmit, isSubmitting, accounts, isKYCVerified }) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(loanSchema),
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFormSubmit = (data) => {
    onSubmit(data, handleClose);
  };

  if (!isKYCVerified) {
    return (
      <Modal isOpen={isOpen} onClose={handleClose} title="Apply for Loan" size="md">
        <div className="text-center py-8">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-status-warning/10 rounded-full">
              <AlertTriangle size={48} className="text-status-warning" />
            </div>
          </div>
          <h3 className="text-lg font-semibold text-ink-primary mb-2">KYC Verification Required</h3>
          <p className="text-ink-secondary mb-6">
            Please complete your KYC verification before applying for a loan.
          </p>
          <Button variant="primary" onClick={() => window.location.href = '/profile?tab=kyc'}>
            Complete KYC
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Apply for Loan" size="md">
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
        <Select
          label="Loan Type"
          options={LOAN_TYPES}
          error={errors.type?.message}
          {...register('type')}
        />

        <Input
          label="Loan Amount"
          type="number"
          step="0.01"
          min="1000"
          placeholder="Enter amount"
          error={errors.amount?.message}
          {...register('amount', { valueAsNumber: true })}
        />

        <Select
          label="Tenure (Months)"
          options={[
            { value: '12', label: '12 Months' },
            { value: '24', label: '24 Months' },
            { value: '36', label: '36 Months' },
            { value: '48', label: '48 Months' },
            { value: '60', label: '60 Months' },
          ]}
          error={errors.tenureMonths?.message}
          {...register('tenureMonths')}
        />

        <Input
          label="Purpose"
          as="textarea"
          rows={3}
          placeholder="Brief description of loan purpose"
          error={errors.purpose?.message}
          {...register('purpose')}
        />

        <Select
          label="Disbursement Account"
          options={accounts?.map((a) => ({
            value: a.id,
            label: `${a.type} - ${maskAccount(a.accountNo)} (${formatCurrency(a.balance)})`,
          })) || []}
          error={errors.accountId?.message}
          {...register('accountId')}
        />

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
            Submit Application
          </Button>
        </div>
      </form>
    </Modal>
  );
}

ApplyLoanForm.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  isSubmitting: PropTypes.bool,
  accounts: PropTypes.array,
  isKYCVerified: PropTypes.bool,
};