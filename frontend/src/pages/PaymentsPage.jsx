import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, FileText, History } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import PropTypes from 'prop-types';

import { getAccounts } from '@/api/accounts.api';
import { transfer, billPay, getPaymentHistory } from '@/api/payments.api';
import { Button, Skeleton, EmptyState } from '@/components/ui';
import { TransferForm } from '@/components/features/payments/TransferForm';
import { BillPayForm } from '@/components/features/payments/BillPayForm';
import { PaymentHistoryTable } from '@/components/features/payments/PaymentHistoryTable';
import { PaymentConfirmModal } from '@/components/features/payments/PaymentConfirmModal';
import { queryKeys } from '@/utils/queryKeys';
import cn from '@/utils/cn';

/**
 * Main Payments page
 */
export default function PaymentsPage() {
  const [activeTab, setActiveTab] = useState('transfer');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingPayment, setPendingPayment] = useState(null);
  const queryClient = useQueryClient();

  const { 
    data: accounts = [], 
    isLoading: accountsLoading, 
    error: accountsError 
  } = useQuery({
    queryKey: queryKeys.accounts.lists(),
    queryFn: getAccounts,
  });

  const { 
    data: paymentHistory = [], 
    isLoading: historyLoading,
    error: historyError 
  } = useQuery({
    queryKey: queryKeys.payments.history({}),
    queryFn: getPaymentHistory,
  });

  const transferMutation = useMutation({
    mutationFn: (data) => {
      const idempotencyKey = uuidv4();
      return transfer({
        ...data,
        idempotencyKey,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.payments.history({}) });
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts.summary() });
      
      toast.success('Transfer completed successfully!');
      
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6366f1', '#22c55e', '#e8eaf4'],
      });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Transfer failed');
    },
  });

  const billPayMutation = useMutation({
    mutationFn: (data) => {
      const idempotencyKey = uuidv4();
      return billPay({
        ...data,
        idempotencyKey,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.payments.history({}) });
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts.summary() });
      
      toast.success('Bill payment scheduled successfully!');
      
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6366f1', '#f59e0b', '#e8eaf4'],
      });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Payment failed');
    },
  });

  const handleTransferSubmit = (data) => {
    setPendingPayment({ ...data, type: 'transfer' });
    setShowConfirmModal(true);
  };

  const handleBillPaySubmit = (data) => {
    setPendingPayment({ ...data, type: 'bill' });
    setShowConfirmModal(true);
  };

  const handleConfirmPayment = () => {
    if (pendingPayment.type === 'transfer') {
      transferMutation.mutate(pendingPayment);
    } else {
      billPayMutation.mutate(pendingPayment);
    }
    setPendingPayment(null);
    setShowConfirmModal(false);
  };

  const tabs = [
    { id: 'transfer', label: 'Fund Transfer', icon: Send },
    { id: 'bill', label: 'Bill Pay', icon: FileText },
    { id: 'history', label: 'Payment History', icon: History },
  ];

  if (accountsError) {
    return (
      <EmptyState
        icon={Send}
        title="Failed to load accounts"
        description="Unable to load your accounts. Please try refreshing the page."
        action={
          <Button variant="primary" onClick={() => window.location.reload()}>
            Refresh Page
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-ink-primary">Payments</h1>

      <div className="border-b border-surface-border">
        <div className="flex space-x-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-2 px-1 py-3 text-sm font-medium border-b-2 transition-colors',
                  activeTab === tab.id
                    ? 'border-brand-500 text-brand-500'
                    : 'border-transparent text-ink-secondary hover:text-ink-primary'
                )}
              >
                <Icon size={18} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-6">
        {activeTab === 'transfer' && (
          <TransferForm
            accounts={accounts}
            isLoading={accountsLoading}
            onSubmit={handleTransferSubmit}
            isSubmitting={transferMutation.isPending}
          />
        )}

        {activeTab === 'bill' && (
          <BillPayForm
            accounts={accounts}
            isLoading={accountsLoading}
            onSubmit={handleBillPaySubmit}
            isSubmitting={billPayMutation.isPending}
          />
        )}

        {activeTab === 'history' && (
          <div>
            <h2 className="text-lg font-medium text-ink-primary mb-4">
              Recent Payments
            </h2>
            
            {historyLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : historyError ? (
              <EmptyState
                icon={History}
                title="Failed to load payment history"
                description="Unable to load your payment history. Please try again."
              />
            ) : paymentHistory.length === 0 ? (
              <EmptyState
                icon={History}
                title="No payment history"
                description="Your recent payments will appear here once you make your first transaction."
              />
            ) : (
              <PaymentHistoryTable payments={paymentHistory} />
            )}
          </div>
        )}
      </div>

      <PaymentConfirmModal
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setPendingPayment(null);
        }}
        onConfirm={handleConfirmPayment}
        paymentDetails={pendingPayment}
        type={pendingPayment?.type}
        isLoading={transferMutation.isPending || billPayMutation.isPending}
      />
    </div>
  );
}

PaymentsPage.propTypes = {};