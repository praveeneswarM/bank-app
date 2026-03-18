import React from 'react';
import PropTypes from 'prop-types';
import { Calendar, Eye } from 'lucide-react';
import { Card, Badge, Button } from '@/components/ui';
import { formatCurrency, formatDate } from '@/utils/format';
import { LOAN_STATUS } from '@/utils/constants';

/**
 * Loan card component
 */
export function LoanCard({ loan, onViewSchedule, onMakePayment }) {
  const getStatusVariant = (status) => {
    switch (status) {
      case 'active':
        return 'success';
      case 'pending':
        return 'warning';
      case 'approved':
        return 'info';
      case 'rejected':
        return 'error';
      case 'closed':
        return 'default';
      default:
        return 'default';
    }
  };

  const getProgressPercentage = () => {
    if (loan.status !== 'active' || !loan.paidAmount || !loan.amount) return 0;
    return (loan.paidAmount / loan.amount) * 100;
  };

  return (
    <Card className="p-5 hover:border-brand-500/50 transition-colors">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="info">{loan.type} Loan</Badge>
            <Badge variant={getStatusVariant(loan.status)}>
              {LOAN_STATUS[loan.status] || loan.status}
            </Badge>
          </div>
          <p className="text-2xl font-mono font-semibold text-ink-primary">
            {formatCurrency(loan.amount)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-ink-secondary">Interest Rate</p>
          <p className="font-mono text-ink-primary">{loan.interestRate}%</p>
        </div>
      </div>

      {loan.status === 'active' && (
        <div className="mb-4">
          <div className="flex justify-between text-sm mb-1">
            <span className="text-ink-secondary">Repayment Progress</span>
            <span className="text-ink-primary">{getProgressPercentage().toFixed(1)}%</span>
          </div>
          <div className="w-full h-2 bg-surface-border rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-500 rounded-full transition-all duration-300"
              style={{ width: `${getProgressPercentage()}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-ink-secondary mt-2">
            <span>Paid: {formatCurrency(loan.paidAmount || 0)}</span>
            <span>Remaining: {formatCurrency((loan.amount - (loan.paidAmount || 0)))}</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-xs text-ink-tertiary mb-1">Tenure</p>
          <p className="text-ink-primary">{loan.tenureMonths} months</p>
        </div>
        {loan.nextEmiDate && (
          <div>
            <p className="text-xs text-ink-tertiary mb-1">Next EMI</p>
            <p className="text-ink-primary">{formatDate(loan.nextEmiDate)}</p>
            {loan.nextEmiAmount && (
              <p className="text-xs font-mono text-ink-secondary">{formatCurrency(loan.nextEmiAmount)}</p>
            )}
          </div>
        )}
      </div>

      <div className="flex gap-2 pt-4 border-t border-surface-border">
        <Button
          variant="ghost"
          size="sm"
          className="flex-1"
          onClick={() => onViewSchedule(loan.id)}
        >
          <Calendar size={16} className="mr-2" />
          View Schedule
        </Button>
        {loan.status === 'active' && (
          <Button
            variant="primary"
            size="sm"
            className="flex-1"
            onClick={() => onMakePayment(loan.id)}
          >
            <Eye size={16} className="mr-2" />
            Make Payment
          </Button>
        )}
      </div>
    </Card>
  );
}

LoanCard.propTypes = {
  loan: PropTypes.shape({
    id: PropTypes.string.isRequired,
    type: PropTypes.string.isRequired,
    amount: PropTypes.number.isRequired,
    interestRate: PropTypes.number.isRequired,
    tenureMonths: PropTypes.number.isRequired,
    status: PropTypes.string.isRequired,
    paidAmount: PropTypes.number,
    nextEmiDate: PropTypes.string,
    nextEmiAmount: PropTypes.number,
  }).isRequired,
  onViewSchedule: PropTypes.func.isRequired,
  onMakePayment: PropTypes.func,
};