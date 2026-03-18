import React from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui';
import cn from '@/utils/cn';
import { KYC_STATUS } from '@/utils/constants';

/**
 * KYC status banner component
 */
export function KYCStatusBanner({ status, action = 'access all features' }) {
  const getBannerConfig = () => {
    switch (status) {
      case 'verified':
        return {
          icon: CheckCircle,
          message: 'Your KYC is verified. Thank you!',
          bgColor: 'bg-status-success/10',
          borderColor: 'border-status-success/20',
          textColor: 'text-status-success',
          action: null,
        };
      case 'pending':
        return {
          icon: Clock,
          message: 'Your KYC verification is in progress. This usually takes 1-2 business days.',
          bgColor: 'bg-status-warning/10',
          borderColor: 'border-status-warning/20',
          textColor: 'text-status-warning',
          action: null,
        };
      case 'rejected':
        return {
          icon: AlertTriangle,
          message: 'Your KYC was rejected. Please resubmit with correct documents.',
          bgColor: 'bg-status-error/10',
          borderColor: 'border-status-error/20',
          textColor: 'text-status-error',
          action: {
            label: 'Resubmit KYC',
            link: '/profile?tab=kyc',
          },
        };
      default:
        return {
          icon: AlertTriangle,
          message: `Complete your KYC verification to ${action}.`,
          bgColor: 'bg-status-warning/10',
          borderColor: 'border-status-warning/20',
          textColor: 'text-status-warning',
          action: {
            label: 'Complete KYC',
            link: '/profile?tab=kyc',
          },
        };
    }
  };

  const config = getBannerConfig();
  const Icon = config.icon;

  if (status === 'verified') return null;

  return (
    <div
      className={cn(
        'flex items-center justify-between p-4 rounded-lg border',
        config.bgColor,
        config.borderColor
      )}
    >
      <div className="flex items-center gap-3">
        <Icon size={20} className={config.textColor} />
        <p className="text-sm text-ink-primary">{config.message}</p>
      </div>
      
      {config.action && (
        <Link to={config.action.link}>
          <Button variant="ghost" size="sm" className={config.textColor}>
            {config.action.label}
          </Button>
        </Link>
      )}
    </div>
  );
}

KYCStatusBanner.propTypes = {
  status: PropTypes.oneOf(['verified', 'pending', 'rejected', 'not_started']),
  action: PropTypes.string,
};