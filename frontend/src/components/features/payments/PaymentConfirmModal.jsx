import React from 'react';
import PropTypes from 'prop-types';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import { Modal, Button } from '@/components/ui';
import { formatCurrency, maskAccount } from '@/utils/format';

/**
 * Payment confirmation modal
 */
export function PaymentConfirmModal({ isOpen, onClose, onConfirm, paymentDetails, type, isSubmitting }) {
  if (!paymentDetails) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Confirm Payment" size="sm">
      <div className="space-y-4">
        <div className="bg-surface-elevated rounded-lg p-4 text-center">
          <p className="text-sm text-ink-secondary mb-2">You are about to send</p>
          <p className="text-3xl font-mono font-bold text-ink-primary">
            {formatCurrency(paymentDetails.amount)}
          </p>
          <p className="text-sm text-ink-secondary mt-2">
            {type === 'transfer' 
              ? `to account ${maskAccount(paymentDetails.toAccountNo)}`
              : `to ${BILLERS.find(b => b.value === paymentDetails.biller)?.label || paymentDetails.biller}`
            }
          </p>
        </div>

        <div className="bg-status-warning/10 border border-status-warning/20 rounded-lg p-3 flex gap-2">
          <AlertTriangle size={18} className="text-status-warning flex-shrink-0 mt-0.5" />
          <p className="text-xs text-ink-secondary">
            This action cannot be undone. Please verify the details before confirming.
          </p>
        </div>

        <div className="flex gap-3 pt-4">
          <Button
            variant="ghost"
            className="flex-1"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={onConfirm}
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            <CheckCircle size={18} className="mr-2" />
            Confirm Payment
          </Button>
        </div>
      </div>
    </Modal>
  );
}

PaymentConfirmModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
  paymentDetails: PropTypes.object,
  type: PropTypes.oneOf(['transfer', 'bill']),
  isSubmitting: PropTypes.bool,
};

const BILLERS = [
  { value: 'electricity', label: 'Electricity Board' },
  { value: 'water', label: 'Water Authority' },
  { value: 'internet', label: 'Internet Service Provider' },
  { value: 'insurance', label: 'Insurance Company' },
  { value: 'rent', label: 'Rent Payment' },
  { value: 'creditCard', label: 'Credit Card Bill' },
];