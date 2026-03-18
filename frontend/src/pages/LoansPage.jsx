import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Calculator,
  FileText,
  TrendingUp,
  Calendar,
  DollarSign,
  Percent,
  Clock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PropTypes from 'prop-types';

import { getLoans, applyLoan, getSchedule } from '@/api/loans.api';
import { getAccounts } from '@/api/accounts.api';
import useAuthStore from '@/store/auth.store';
import { Button, Card, Input, Select, Modal, Badge, Skeleton } from '@/components/ui';
import { LoanCard } from '@/components/features/loans/LoanCard';
import { EMIScheduleTable } from '@/components/features/loans/EMIScheduleTable';
import { KYCStatusBanner } from '@/components/features/kyc/KYCStatusBanner';
import { formatCurrency, maskAccount } from '@/utils/format';
import { queryKeys } from '@/utils/queryKeys';
import { loanSchema } from '@/utils/validators';
import { LOAN_STATUS } from '@/utils/constants';
import cn from '@/utils/cn';

/**
 * EMI Calculator component
 */
function EMICalculator() {
  const [principal, setPrincipal] = useState(10000);
  const [rate, setRate] = useState(10.5);
  const [tenure, setTenure] = useState(12);

  const calculateEMI = useMemo(() => {
    const monthlyRate = rate / 12 / 100;
    const emi =
      (principal * monthlyRate * Math.pow(1 + monthlyRate, tenure)) /
      (Math.pow(1 + monthlyRate, tenure) - 1);
    
    const totalPayment = emi * tenure;
    const totalInterest = totalPayment - principal;

    return {
      emi: isNaN(emi) ? 0 : emi,
      totalInterest: isNaN(totalInterest) ? 0 : totalInterest,
      totalPayment: isNaN(totalPayment) ? 0 : totalPayment,
    };
  }, [principal, rate, tenure]);

  return (
    <Card className="p-5">
      <h3 className="text-lg font-semibold text-ink-primary mb-4 flex items-center gap-2">
        <Calculator size={20} className="text-brand-500" />
        EMI Calculator
      </h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm text-ink-secondary mb-2">
            Loan Amount: {formatCurrency(principal)}
          </label>
          <input
            type="range"
            min="1000"
            max="50000"
            step="1000"
            value={principal}
            onChange={(e) => setPrincipal(Number(e.target.value))}
            className="w-full accent-brand-500"
          />
          <div className="flex justify-between text-xs text-ink-tertiary mt-1">
            <span>$1k</span>
            <span>$50k</span>
          </div>
        </div>

        <div>
          <label className="block text-sm text-ink-secondary mb-2">
            Interest Rate: {rate}%
          </label>
          <input
            type="range"
            min="5"
            max="24"
            step="0.5"
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="w-full accent-brand-500"
          />
          <div className="flex justify-between text-xs text-ink-tertiary mt-1">
            <span>5%</span>
            <span>24%</span>
          </div>
        </div>

        <div>
          <label className="block text-sm text-ink-secondary mb-2">
            Tenure: {tenure} months
          </label>
          <input
            type="range"
            min="6"
            max="60"
            step="6"
            value={tenure}
            onChange={(e) => setTenure(Number(e.target.value))}
            className="w-full accent-brand-500"
          />
          <div className="flex justify-between text-xs text-ink-tertiary mt-1">
            <span>6m</span>
            <span>60m</span>
          </div>
        </div>

        <div className="mt-6 p-4 bg-surface-elevated rounded-lg space-y-3">
          <div className="flex justify-between">
            <span className="text-ink-secondary">Monthly EMI</span>
            <span className="font-mono text-xl font-semibold text-ink-primary">
              {formatCurrency(calculateEMI.emi)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-secondary">Total Interest</span>
            <span className="font-mono text-ink-primary">
              {formatCurrency(calculateEMI.totalInterest)}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-surface-border">
            <span className="text-ink-secondary">Total Payment</span>
            <span className="font-mono font-semibold text-ink-primary">
              {formatCurrency(calculateEMI.totalPayment)}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}

/**
 * Apply for loan modal
 */
function ApplyLoanModal({ isOpen, onClose }) {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const isKYCVerified = user?.kycStatus === 'verified';

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(loanSchema),
  });

  const { data: accounts } = useQuery({
    queryKey: queryKeys.accounts.lists(),
    queryFn: getAccounts,
  });

  const mutation = useMutation({
    mutationFn: applyLoan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.loans.all });
      toast.success('Loan application submitted successfully');
      reset();
      onClose();
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Application failed');
    },
  });

  const onSubmit = (data) => {
    mutation.mutate(data);
  };

  if (!isKYCVerified) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Apply for Loan" size="md">
        <div className="text-center py-8">
          <p className="text-ink-secondary mb-4">
            Complete KYC verification to apply for loans
          </p>
          <Button variant="primary" onClick={() => window.location.href = '/profile?tab=kyc'}>
            Complete KYC
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Apply for Loan" size="md">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Select
          label="Loan Type"
          options={[
            { value: 'personal', label: 'Personal Loan' },
            { value: 'home', label: 'Home Loan' },
            { value: 'auto', label: 'Auto Loan' },
            { value: 'education', label: 'Education Loan' },
          ]}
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
            label: `${a.type} (${maskAccount(a.accountNo)}) - ${formatCurrency(a.balance)}`,
          })) || []}
          error={errors.accountId?.message}
          {...register('accountId')}
        />

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="ghost" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="flex-1"
            loading={mutation.isPending}
          >
            Submit Application
          </Button>
        </div>
      </form>
    </Modal>
  );
}

ApplyLoanModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

/**
 * Main Loans page
 */
export default function LoansPage() {
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [selectedLoanId, setSelectedLoanId] = useState(null);

  const { data: loans, isLoading } = useQuery({
    queryKey: queryKeys.loans.lists(),
    queryFn: getLoans,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-ink-primary">Loans</h1>
        <Button variant="primary" onClick={() => setIsApplyModalOpen(true)}>
          Apply for Loan
        </Button>
      </div>

      <KYCStatusBanner action="apply for loans" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {isLoading ? (
            [...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-40 w-full" />
            ))
          ) : !loans?.length ? (
            <Card className="p-8 text-center">
              <FileText size={48} className="mx-auto text-ink-tertiary mb-4" />
              <h3 className="text-lg font-medium text-ink-primary mb-2">
                No loans yet
              </h3>
              <p className="text-ink-secondary mb-4">
                Apply for your first loan with NeoBank
              </p>
              <Button variant="primary" onClick={() => setIsApplyModalOpen(true)}>
                Apply Now
              </Button>
            </Card>
          ) : (
            loans.map((loan) => (
              <LoanCard
                key={loan.id}
                loan={loan}
                onViewSchedule={() => setSelectedLoanId(loan.id)}
                onMakePayment={() => {}}
              />
            ))
          )}
        </div>

        <div className="lg:col-span-1">
          <EMICalculator />
        </div>
      </div>

      <ApplyLoanModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
      />

      {selectedLoanId && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedLoanId(null)}
          title="EMI Schedule"
          size="lg"
        >
          <EMIScheduleTable loanId={selectedLoanId} />
        </Modal>
      )}
    </div>
  );
}

LoansPage.propTypes = {};