import React from 'react';
import PropTypes from 'prop-types';
import { format } from 'date-fns';
import { Card, Badge } from '@/components/ui';
import { formatCurrency, maskAccount } from '@/utils/format';
import cn from '@/utils/cn';

/**
 * Payment history table component
 */
export function PaymentHistoryTable({ payments = [], onSelect }) {
  const getStatusVariant = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'success':
        return 'success';
      case 'pending':
      case 'scheduled':
        return 'warning';
      case 'failed':
      case 'error':
        return 'error';
      default:
        return 'default';
    }
  };

  // Ensure payments is an array
  const paymentList = Array.isArray(payments) ? payments : [];

  if (paymentList.length === 0) {
    return (
      <Card className="p-8 text-center">
        <p className="text-ink-secondary">No payment history found</p>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-surface-elevated">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                Description
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                To
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-ink-secondary uppercase tracking-wider">
                Amount
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-ink-secondary uppercase tracking-wider">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {paymentList.map((payment) => (
              <tr
                key={payment.id}
                onClick={() => onSelect?.(payment.id)}
                className="hover:bg-surface-elevated/50 cursor-pointer transition-colors"
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <p className="text-ink-primary">{format(new Date(payment.createdAt), 'MMM d, yyyy')}</p>
                  <p className="text-xs text-ink-secondary">{format(new Date(payment.createdAt), 'h:mm a')}</p>
                </td>
                <td className="px-6 py-4">
                  <p className="text-ink-primary">
                    {payment.type === 'transfer' ? 'Fund Transfer' : 
                     payment.type === 'bill' ? 'Bill Payment' : 
                     payment.description || 'Payment'}
                  </p>
                  {payment.referenceNo && (
                    <p className="text-xs font-mono text-ink-secondary">Ref: {payment.referenceNo}</p>
                  )}
                </td>
                <td className="px-6 py-4">
                  {payment.type === 'transfer' ? (
                    <span className="font-mono text-sm text-ink-primary">
                      {maskAccount(payment.toAccount || payment.to)}
                    </span>
                  ) : (
                    <span className="text-ink-primary">{payment.biller || payment.recipient}</span>
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  <p className={cn(
                    'font-mono font-medium',
                    payment.type === 'credit' ? 'text-status-success' : 'text-status-error'
                  )}>
                    -{formatCurrency(payment.amount)}
                  </p>
                </td>
                <td className="px-6 py-4 text-center">
                  <Badge variant={getStatusVariant(payment.status)}>
                    {payment.status}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

PaymentHistoryTable.propTypes = {
  payments: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      type: PropTypes.string,
      amount: PropTypes.number.isRequired,
      status: PropTypes.string.isRequired,
      createdAt: PropTypes.string.isRequired,
      referenceNo: PropTypes.string,
      toAccount: PropTypes.string,
      to: PropTypes.string,
      biller: PropTypes.string,
      recipient: PropTypes.string,
      description: PropTypes.string,
    })
  ),
  onSelect: PropTypes.func,
};