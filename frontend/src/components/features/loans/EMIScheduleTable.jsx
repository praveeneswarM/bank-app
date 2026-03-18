import React from 'react';
import PropTypes from 'prop-types';
import { format } from 'date-fns';
import { Download } from 'lucide-react';
import { Card, Badge, Button, Skeleton } from '@/components/ui';
import { formatCurrency } from '@/utils/format';
import cn from '@/utils/cn';

/**
 * EMI schedule table component
 */
export function EMIScheduleTable({ schedule, isLoading, loanId, onExport }) {
  if (isLoading) {
    return (
      <Card className="p-5">
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-ink-primary">EMI Schedule</h3>
        <Button variant="ghost" size="sm" onClick={() => onExport?.(loanId)}>
          <Download size={16} className="mr-2" />
          Export PDF
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface-elevated">
              <th className="px-4 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">#</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">Due Date</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-ink-secondary uppercase tracking-wider">EMI Amount</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-ink-secondary uppercase tracking-wider">Principal</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-ink-secondary uppercase tracking-wider">Interest</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-ink-secondary uppercase tracking-wider">Balance</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-ink-secondary uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {schedule?.map((emi) => {
              const isOverdue = emi.status === 'due' && new Date(emi.dueDate) < new Date();
              return (
                <tr
                  key={emi.id}
                  className={cn(
                    'hover:bg-surface-elevated/50 transition-colors',
                    isOverdue && 'bg-status-error/5'
                  )}
                >
                  <td className="px-4 py-3 text-ink-secondary">{emi.installmentNo}</td>
                  <td className="px-4 py-3">
                    <span className={cn(
                      'font-mono',
                      isOverdue && 'text-status-error font-medium'
                    )}>
                      {format(new Date(emi.dueDate), 'dd MMM yyyy')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-ink-primary">
                    {formatCurrency(emi.emiAmount)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-ink-primary">
                    {formatCurrency(emi.principal)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-ink-primary">
                    {formatCurrency(emi.interest)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-ink-primary">
                    {formatCurrency(emi.balance)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge
                      variant={
                        emi.status === 'paid' ? 'success' :
                        emi.status === 'due' ? (isOverdue ? 'error' : 'warning') :
                        'default'
                      }
                      size="sm"
                    >
                      {emi.status === 'paid' ? 'Paid' : isOverdue ? 'Overdue' : 'Upcoming'}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="bg-surface-elevated font-medium">
            <tr>
              <td colSpan="2" className="px-4 py-3 text-ink-primary">Total</td>
              <td className="px-4 py-3 text-right font-mono text-ink-primary">
                {formatCurrency(schedule?.reduce((sum, e) => sum + e.emiAmount, 0) || 0)}
              </td>
              <td className="px-4 py-3 text-right font-mono text-ink-primary">
                {formatCurrency(schedule?.reduce((sum, e) => sum + e.principal, 0) || 0)}
              </td>
              <td className="px-4 py-3 text-right font-mono text-ink-primary">
                {formatCurrency(schedule?.reduce((sum, e) => sum + e.interest, 0) || 0)}
              </td>
              <td colSpan="2"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}

EMIScheduleTable.propTypes = {
  schedule: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      installmentNo: PropTypes.number.isRequired,
      dueDate: PropTypes.string.isRequired,
      emiAmount: PropTypes.number.isRequired,
      principal: PropTypes.number.isRequired,
      interest: PropTypes.number.isRequired,
      balance: PropTypes.number.isRequired,
      status: PropTypes.string.isRequired,
    })
  ),
  isLoading: PropTypes.bool,
  loanId: PropTypes.string,
  onExport: PropTypes.func,
};