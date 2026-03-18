import React from 'react';
import PropTypes from 'prop-types';
import { CreditCard } from 'lucide-react';
import { Skeleton, EmptyState, Button } from '@/components/ui';
import { AccountCard } from './AccountCard';

/**
 * Account list component
 */
export function AccountList({ accounts, isLoading, onViewDetails, onCreateAccount }) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-48 w-full" />
        ))}
      </div>
    );
  }

  if (!accounts?.length) {
    return (
      <EmptyState
        icon={CreditCard}
        title="No accounts yet"
        description="Open your first account to start banking with NeoBank"
        action={
          <Button variant="primary" onClick={onCreateAccount}>
            Open Account
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {accounts.map((account) => (
        <AccountCard
          key={account.id}
          account={account}
          onViewDetails={onViewDetails}
        />
      ))}
    </div>
  );
}

AccountList.propTypes = {
  accounts: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      accountNo: PropTypes.string.isRequired,
      type: PropTypes.string.isRequired,
      balance: PropTypes.number.isRequired,
      status: PropTypes.string.isRequired,
      ifsc: PropTypes.string.isRequired,
    })
  ),
  isLoading: PropTypes.bool,
  onViewDetails: PropTypes.func.isRequired,
  onCreateAccount: PropTypes.func.isRequired,
};