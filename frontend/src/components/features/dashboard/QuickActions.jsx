import React from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { Send, FileText, CreditCard } from 'lucide-react';
import { Card, Button } from '@/components/ui';

const actions = [
  { icon: Send, label: 'Send Money', to: '/payments', color: 'text-brand-500' },
  { icon: FileText, label: 'Pay Bills', to: '/payments?tab=bill', color: 'text-brand-500' },
  { icon: CreditCard, label: 'Apply for Loan', to: '/loans', color: 'text-brand-500' },
  { icon: CreditCard, label: 'View Cards', to: '/cards', color: 'text-brand-500' },
];

/**
 * Quick actions component
 */
export function QuickActions() {
  return (
    <Card className="p-5">
      <h3 className="text-lg font-semibold text-ink-primary mb-4">
        Quick Actions
      </h3>
      <div className="space-y-2">
        {actions.map(({ icon: Icon, label, to, color }) => (
          <Link key={label} to={to}>
            <Button variant="ghost" className="w-full justify-start gap-3">
              <Icon size={18} className={color} />
              <span>{label}</span>
            </Button>
          </Link>
        ))}
      </div>
    </Card>
  );
}

QuickActions.propTypes = {
  // No props required
};