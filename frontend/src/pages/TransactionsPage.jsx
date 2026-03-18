import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Download,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Tag,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import PropTypes from 'prop-types';

import { getAccounts } from '@/api/accounts.api';
import { getTransactions, getStatement } from '@/api/transactions.api';
import { Button, Select, Input, Badge, Card, Skeleton, EmptyState } from '@/components/ui';
import { TransactionRow } from '@/components/features/transactions/TransactionRow';
import { formatCurrency, maskAccount } from '@/utils/format';
import useDebounce from '@/hooks/useDebounce';
import { queryKeys } from '@/utils/queryKeys';
import { TRANSACTION_TYPES } from '@/utils/constants';
import cn from '@/utils/cn';

/**
 * Filter tag component
 */
function FilterTag({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1.5 bg-surface-elevated text-ink-secondary px-3 py-1 rounded-full text-sm">
      {label}
      <button
        onClick={onRemove}
        className="hover:text-ink-primary transition-colors"
        aria-label={`Remove ${label} filter`}
      >
        <X size={14} />
      </button>
    </span>
  );
}

FilterTag.propTypes = {
  label: PropTypes.string.isRequired,
  onRemove: PropTypes.func.isRequired,
};

/**
 * Pagination component
 */
function Pagination({ currentPage, totalPages, onPageChange }) {
  return (
    <div className="flex items-center justify-between mt-4">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
      >
        <ChevronLeft size={16} className="mr-1" />
        Previous
      </Button>
      
      <span className="text-sm text-ink-secondary">
        Page {currentPage} of {totalPages}
      </span>
      
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
      >
        Next
        <ChevronRight size={16} className="ml-1" />
      </Button>
    </div>
  );
}

Pagination.propTypes = {
  currentPage: PropTypes.number.isRequired,
  totalPages: PropTypes.number.isRequired,
  onPageChange: PropTypes.func.isRequired,
};

/**
 * Main Transactions page
 */
export default function TransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  
  const [filters, setFilters] = useState({
    accountId: searchParams.get('accountId') || '',
    fromDate: searchParams.get('from') || '',
    toDate: searchParams.get('to') || '',
    type: searchParams.get('type') || '',
    minAmount: searchParams.get('minAmount') || '',
    maxAmount: searchParams.get('maxAmount') || '',
  });

  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const debouncedFilters = useDebounce(filters, 300);

  const { data: accounts } = useQuery({
    queryKey: queryKeys.accounts.lists(),
    queryFn: getAccounts,
  });

  const {
    data: transactionsData,
    isLoading,
    isFetching,
  } = useQuery({
    queryKey: queryKeys.transactions.list({
      ...debouncedFilters,
      page,
      limit: 20,
    }),
    queryFn: () =>
      getTransactions({
        ...debouncedFilters,
        page,
        limit: 20,
      }),
    keepPreviousData: true,
  });

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    if (page > 1) params.set('page', page.toString());
    setSearchParams(params);
  }, [filters, page, setSearchParams]);

  const handleFilterChange = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({
      accountId: '',
      fromDate: '',
      toDate: '',
      type: '',
      minAmount: '',
      maxAmount: '',
    });
    setPage(1);
  }, []);

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const handleExportCSV = useCallback(async () => {
    try {
      toast.loading('Generating statement...', { id: 'export' });
      
      const blob = await getStatement({
        accountId: filters.accountId || undefined,
        month: filters.fromDate ? format(new Date(filters.fromDate), 'yyyy-MM') : undefined,
      });
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `statement-${format(new Date(), 'yyyy-MM-dd')}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.success('Statement downloaded', { id: 'export' });
    } catch (error) {
      toast.error('Failed to generate statement', { id: 'export' });
    }
  }, [filters.accountId, filters.fromDate]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-ink-primary">Transactions</h1>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'relative',
              activeFilterCount > 0 && 'text-brand-500'
            )}
          >
            <Filter size={18} className="mr-2" />
            Filters
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-brand-500 rounded-full text-[10px] flex items-center justify-center text-white">
                {activeFilterCount}
              </span>
            )}
          </Button>
          
          <Button variant="primary" onClick={handleExportCSV}>
            <Download size={18} className="mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {showFilters && (
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-ink-primary">Filter Transactions</h3>
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear all
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Select
              label="Account"
              options={[
                { value: '', label: 'All Accounts' },
                ...(accounts?.map((a) => ({
                  value: a.id,
                  label: `${a.type} (${maskAccount(a.accountNo)})`,
                })) || []),
              ]}
              value={filters.accountId}
              onChange={(e) => handleFilterChange('accountId', e.target.value)}
            />

            <Input
              label="From Date"
              type="date"
              value={filters.fromDate}
              onChange={(e) => handleFilterChange('fromDate', e.target.value)}
              max={filters.toDate || undefined}
            />

            <Input
              label="To Date"
              type="date"
              value={filters.toDate}
              onChange={(e) => handleFilterChange('toDate', e.target.value)}
              min={filters.fromDate || undefined}
              max={format(new Date(), 'yyyy-MM-dd')}
            />

           <Select
  label="Type"
  options={[
    { value: '', label: 'All Types' },
    ...Object.entries(TRANSACTION_TYPES).map(([key, value]) => ({
      value: value,
      label: key.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())
    }))
  ]}
  value={filters.type}
  onChange={(e) => handleFilterChange('type', e.target.value)}
/>

            <Input
              label="Min Amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="$0.00"
              value={filters.minAmount}
              onChange={(e) => handleFilterChange('minAmount', e.target.value)}
              prefixIcon={<DollarSign size={16} className="text-ink-tertiary" />}
            />

            <Input
              label="Max Amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="$9999.99"
              value={filters.maxAmount}
              onChange={(e) => handleFilterChange('maxAmount', e.target.value)}
              prefixIcon={<DollarSign size={16} className="text-ink-tertiary" />}
            />
          </div>
        </Card>
      )}

      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.accountId && (
            <FilterTag
              label={`Account: ${accounts?.find((a) => a.id === filters.accountId)?.type}`}
              onRemove={() => handleFilterChange('accountId', '')}
            />
          )}
          {filters.fromDate && (
            <FilterTag
              label={`From: ${format(new Date(filters.fromDate), 'MMM d, yyyy')}`}
              onRemove={() => handleFilterChange('fromDate', '')}
            />
          )}
          {filters.toDate && (
            <FilterTag
              label={`To: ${format(new Date(filters.toDate), 'MMM d, yyyy')}`}
              onRemove={() => handleFilterChange('toDate', '')}
            />
          )}
          {filters.type && (
            <FilterTag
              label={`Type: ${filters.type}`}
              onRemove={() => handleFilterChange('type', '')}
            />
          )}
          {(filters.minAmount || filters.maxAmount) && (
            <FilterTag
              label={`Amount: ${filters.minAmount ? `$${filters.minAmount}` : '$0'} - ${filters.maxAmount ? `$${filters.maxAmount}` : 'any'}`}
              onRemove={() => {
                handleFilterChange('minAmount', '');
                handleFilterChange('maxAmount', '');
              }}
            />
          )}
        </div>
      )}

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
                  Reference
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                  Type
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
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="px-6 py-4">
                      <Skeleton className="h-12 w-full" />
                    </td>
                  </tr>
                ))
              ) : !transactionsData?.data?.length ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12">
                    <EmptyState
                      icon={Tag}
                      title="No transactions found"
                      description="Try adjusting your filters or make your first transaction"
                    />
                  </td>
                </tr>
              ) : (
                transactionsData.data.map((transaction) => (
                  <TransactionRow key={transaction.id} transaction={transaction} />
                ))
              )}
            </tbody>
          </table>
        </div>

        {transactionsData?.pagination && (
          <div className="px-6 py-4 border-t border-surface-border">
            <Pagination
              currentPage={transactionsData.pagination.page}
              totalPages={transactionsData.pagination.totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
      </Card>

      {isFetching && !isLoading && (
        <div className="fixed bottom-4 right-4">
          <div className="bg-surface-card border border-surface-border rounded-lg px-4 py-2 shadow-lg">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-ink-secondary">Updating...</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

TransactionsPage.propTypes = {};