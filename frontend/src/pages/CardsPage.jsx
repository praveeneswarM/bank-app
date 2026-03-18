import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CreditCard,
  Snowflake,
  ThermometerSun,
  Eye,
  EyeOff,
  AlertTriangle,
  Settings,
  History,
  Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CARD_TYPE_OPTIONS } from '@/utils/constants';
import { getCards, issueCard, freezeCard, setLimit, getCardTransactions, reportLost } from '@/api/cards.api';
import { getAccounts } from '@/api/accounts.api';
import { Button, Card, Modal, Input, Select, Badge, Skeleton } from '@/components/ui';
import { VirtualCard } from '@/components/features/cards/VirtualCard';
import { SpendingLimitsModal } from '@/components/features/cards/SpendingLimitsModal';
import { maskCard, maskAccount, formatCurrency, formatDate } from '@/utils/format';
import { queryKeys } from '@/utils/queryKeys';
import { cardSchema } from '@/utils/validators';
import { CARD_TYPES } from '@/utils/constants';
import cn from '@/utils/cn';

function IssueCardModal({ isOpen, onClose }) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(cardSchema),
    defaultValues: {
      type: 'debit',
    },
  });

  const { data: accounts } = useQuery({
    queryKey: queryKeys.accounts.lists(),
    queryFn: getAccounts,
  });

  const cardType = watch('type');
  const isCredit = cardType === 'credit';

  const mutation = useMutation({
    mutationFn: issueCard,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cards.all });
      toast.success('Card issued successfully');
      reset();
      onClose();
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to issue card');
    },
  });

  const onSubmit = (data) => {
    mutation.mutate(data);
  };

  const cardTypeOptions = [
    { value: 'debit', label: 'Debit Card' },
    { value: 'credit', label: 'Credit Card' },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Issue New Card" size="md">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Select
          label="Card Type"
          options={cardTypeOptions}
          error={errors.type?.message}
          {...register('type')}
        />

        <Select
          label="Linked Account"
          options={accounts?.map((a) => ({
            value: a.id,
            label: `${a.type} (${maskAccount(a.accountNo)}) - ${formatCurrency(a.balance)}`,
          })) || []}
          error={errors.accountId?.message}
          {...register('accountId')}
        />

        {isCredit && (
          <Input
            label="Credit Limit"
            type="number"
            step="0.01"
            min="500"
            placeholder="Enter credit limit"
            error={errors.creditLimit?.message}
            {...register('creditLimit', { valueAsNumber: true })}
          />
        )}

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
            Issue Card
          </Button>
        </div>
      </form>
    </Modal>
  );
}

IssueCardModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

/**
 * Card PIN modal
 */
function ViewPINModal({ isOpen, onClose, cardId }) {
  const [showPIN, setShowPIN] = useState(false);

  const pin = '1234';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="View Card PIN" size="sm">
      <div className="text-center py-4">
        <div className="bg-surface-elevated rounded-lg p-6 mb-4">
          <p className="text-sm text-ink-secondary mb-2">Your card PIN is:</p>
          <p className="font-mono text-3xl font-bold text-ink-primary tracking-wider">
            {showPIN ? pin : '••••'}
          </p>
        </div>

        <Button
          variant="ghost"
          onClick={() => setShowPIN(!showPIN)}
          className="mb-4"
        >
          {showPIN ? (
            <>
              <EyeOff size={18} className="mr-2" />
              Hide PIN
            </>
          ) : (
            <>
              <Eye size={18} className="mr-2" />
              Show PIN
            </>
          )}
        </Button>

        <p className="text-xs text-status-warning flex items-center justify-center gap-1">
          <AlertTriangle size={12} />
          Never share your PIN with anyone
        </p>
      </div>
    </Modal>
  );
}

ViewPINModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  cardId: PropTypes.string.isRequired,
};

/**
 * Main Cards page
 */
export default function CardsPage() {
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [isLimitsModalOpen, setIsLimitsModalOpen] = useState(false);
  const [isPINModalOpen, setIsPINModalOpen] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState(null);
  const queryClient = useQueryClient();

  const { data: cards, isLoading } = useQuery({
    queryKey: queryKeys.cards.all,
    queryFn: getCards,
  });

  const { data: cardTransactions } = useQuery({
    queryKey: queryKeys.cards.transactions(selectedCardId),
    queryFn: () => getCardTransactions(selectedCardId),
    enabled: !!selectedCardId,
  });

  const freezeMutation = useMutation({
    mutationFn: ({ id, freeze }) => freezeCard(id, freeze),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cards.all });
      toast.success('Card status updated');
    },
  });

  const reportLostMutation = useMutation({
    mutationFn: reportLost,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cards.all });
      toast.success('Card reported as lost. A replacement will be sent.');
    },
  });

  // ✅ ADDED: Update limits mutation
  const updateLimitsMutation = useMutation({
    mutationFn: ({ cardId, dailyLimit, monthlyLimit }) => 
      setLimit(cardId, { dailyLimit, monthlyLimit }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cards.all });
      toast.success('Card limits updated successfully');
      setIsLimitsModalOpen(false);
      setSelectedCardId(null);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to update limits');
    },
  });

  const handleFreezeToggle = (cardId, currentStatus) => {
    freezeMutation.mutate({ id: cardId, freeze: !currentStatus });
  };

  const handleReportLost = (cardId) => {
    if (window.confirm('Are you sure you want to report this card as lost? This will permanently block the card.')) {
      reportLostMutation.mutate(cardId);
    }
  };

  // ✅ ADDED: Handle update limits
  const handleUpdateLimits = (data) => {
    updateLimitsMutation.mutate(data);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-ink-primary">Cards</h1>
        <Button variant="primary" onClick={() => setIsIssueModalOpen(true)}>
          <Plus size={18} className="mr-2" />
          Issue New Card
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : !cards?.length ? (
        <Card className="p-12 text-center">
          <CreditCard size={48} className="mx-auto text-ink-tertiary mb-4" />
          <h3 className="text-lg font-medium text-ink-primary mb-2">
            No cards yet
          </h3>
          <p className="text-ink-secondary mb-4">
            Issue your first virtual card with NeoBank
          </p>
          <Button variant="primary" onClick={() => setIsIssueModalOpen(true)}>
            Issue Card
          </Button>
        </Card>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {cards.map((card) => (
              <div key={card.id} className="space-y-4">
                <VirtualCard
                  card={card}
                  onFreezeToggle={() => handleFreezeToggle(card.id, card.frozen)}
                  onSetLimit={() => {
                    setSelectedCardId(card.id);
                    setIsLimitsModalOpen(true);
                  }}
                  onViewPIN={() => {
                    setSelectedCardId(card.id);
                    setIsPINModalOpen(true);
                  }}
                  onReportLost={() => handleReportLost(card.id)}
                />

                <div className="flex gap-2">
                  <Button
                    variant={card.frozen ? 'danger' : 'ghost'}
                    size="sm"
                    onClick={() => handleFreezeToggle(card.id, card.frozen)}
                    loading={freezeMutation.isPending}
                    className="flex-1"
                  >
                    {card.frozen ? (
                      <>
                        <ThermometerSun size={16} className="mr-2" />
                        Unfreeze
                      </>
                    ) : (
                      <>
                        <Snowflake size={16} className="mr-2" />
                        Freeze
                      </>
                    )}
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedCardId(card.id);
                      setIsLimitsModalOpen(true);
                    }}
                    className="flex-1"
                  >
                    <Settings size={16} className="mr-2" />
                    Limits
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedCardId(card.id);
                      setIsPINModalOpen(true);
                    }}
                    className="flex-1"
                  >
                    <Eye size={16} className="mr-2" />
                    PIN
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {selectedCardId && cardTransactions && (
            <Card className="p-5">
              <h3 className="text-lg font-semibold text-ink-primary mb-4 flex items-center gap-2">
                <History size={20} className="text-brand-500" />
                Recent Card Transactions
              </h3>
              
              <div className="space-y-3">
                {cardTransactions.map((txn) => (
                  <div
                    key={txn.id}
                    className="flex items-center justify-between p-3 bg-surface-elevated rounded-lg"
                  >
                    <div>
                      <p className="text-ink-primary font-medium">{txn.merchant}</p>
                      <p className="text-xs text-ink-secondary">{formatDate(txn.date)}</p>
                    </div>
                    <p className={cn(
                      'font-mono',
                      txn.type === 'credit' ? 'text-status-success' : 'text-status-error'
                    )}>
                      {txn.type === 'credit' ? '+' : '-'}{formatCurrency(txn.amount)}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      <IssueCardModal
        isOpen={isIssueModalOpen}
        onClose={() => setIsIssueModalOpen(false)}
      />

      {selectedCardId && (
        <>
          <SpendingLimitsModal
            isOpen={isLimitsModalOpen}
            onClose={() => {
              setIsLimitsModalOpen(false);
              setSelectedCardId(null);
            }}
            // ✅ FIXED: Pass card object and onSubmit
            card={cards?.find(c => c.id === selectedCardId)}
            onSubmit={handleUpdateLimits}
            isSubmitting={updateLimitsMutation.isPending}
          />

          <ViewPINModal
            isOpen={isPINModalOpen}
            onClose={() => {
              setIsPINModalOpen(false);
              setSelectedCardId(null);
            }}
            cardId={selectedCardId}
          />
        </>
      )}
    </div>
  );
}

CardsPage.propTypes = {};