import React from 'react';
import PropTypes from 'prop-types';
import { CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';
import { Card, Badge } from '@/components/ui';
import { formatDate } from '@/utils/format';
import { KYC_STATUS } from '@/utils/constants';
import cn from '@/utils/cn';

/**
 * KYC status display component
 */
export function KYCStatus({ status, submittedAt, verifiedAt, remarks }) {
  const getStatusIcon = () => {
    switch (status) {
      case 'verified':
        return <CheckCircle size={24} className="text-status-success" />;
      case 'rejected':
        return <XCircle size={24} className="text-status-error" />;
      case 'pending':
        return <Clock size={24} className="text-status-warning" />;
      default:
        return <AlertTriangle size={24} className="text-ink-tertiary" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'verified':
        return 'text-status-success';
      case 'rejected':
        return 'text-status-error';
      case 'pending':
        return 'text-status-warning';
      default:
        return 'text-ink-tertiary';
    }
  };

  const steps = [
    { key: 'not_started', label: 'Not Started', completed: status !== 'not_started' },
    { key: 'pending', label: 'Under Review', completed: status === 'verified' || status === 'rejected' },
    { key: 'verified', label: 'Completed', completed: status === 'verified' },
  ];

  return (
    <Card className="p-6">
      <div className="flex items-start gap-4 mb-6">
        <div className={cn('p-3 rounded-full', getStatusColor())}>
          {getStatusIcon()}
        </div>
        <div>
          <h3 className="text-lg font-semibold text-ink-primary mb-1">
            KYC Verification Status
          </h3>
          <Badge
            variant={
              status === 'verified'
                ? 'success'
                : status === 'pending'
                ? 'warning'
                : status === 'rejected'
                ? 'error'
                : 'default'
            }
            size="lg"
          >
            {KYC_STATUS[status] || 'Not Started'}
          </Badge>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => (
            <React.Fragment key={step.key}>
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium',
                    step.completed
                      ? 'bg-brand-500 text-white'
                      : 'bg-surface-elevated text-ink-tertiary'
                  )}
                >
                  {step.completed ? <CheckCircle size={16} /> : index + 1}
                </div>
                <span className="text-xs text-ink-secondary mt-1">{step.label}</span>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={cn(
                    'flex-1 h-0.5 mx-2',
                    steps[index + 1].completed ? 'bg-brand-500' : 'bg-surface-border'
                  )}
                />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Details */}
      <div className="space-y-3">
        {submittedAt && (
          <div className="flex justify-between py-2 border-b border-surface-border">
            <span className="text-ink-secondary">Submitted On</span>
            <span className="text-ink-primary">{formatDate(submittedAt)}</span>
          </div>
        )}
        
        {verifiedAt && (
          <div className="flex justify-between py-2 border-b border-surface-border">
            <span className="text-ink-secondary">Verified On</span>
            <span className="text-ink-primary">{formatDate(verifiedAt)}</span>
          </div>
        )}

        {status === 'rejected' && remarks && (
          <div className="bg-status-error/10 border border-status-error/20 rounded-lg p-3">
            <p className="text-sm font-medium text-ink-primary mb-1">Rejection Reason</p>
            <p className="text-sm text-ink-secondary">{remarks}</p>
          </div>
        )}

        {status === 'pending' && (
          <div className="bg-status-warning/10 border border-status-warning/20 rounded-lg p-3">
            <p className="text-sm text-ink-secondary">
              Your KYC application is being reviewed. This usually takes 1-2 business days.
              You'll be notified once the verification is complete.
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}

KYCStatus.propTypes = {
  status: PropTypes.oneOf(['verified', 'pending', 'rejected', 'not_started']).isRequired,
  submittedAt: PropTypes.string,
  verifiedAt: PropTypes.string,
  remarks: PropTypes.string,
};