import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { getTransactions, getTransaction } from '@/api/transactions.api';
import { queryKeys } from '@/utils/queryKeys';
import { PAGINATION } from '@/utils/constants';
import toast from 'react-hot-toast';

/**
 * Custom hook for transactions management
 * @param {Object} filters - Transaction filters
 * @returns {Object} Transactions state and methods
 */
const useTransactions = (filters = {}) => {
  const queryClient = useQueryClient();

  // Get transactions with pagination
  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: queryKeys.transactions.list(filters),
    queryFn: ({ pageParam = PAGINATION.DEFAULT_PAGE }) =>
      getTransactions({ ...filters, page: pageParam, limit: PAGINATION.DEFAULT_LIMIT }),
    getNextPageParam: (lastPage) => {
      if (lastPage.page < lastPage.totalPages) {
        return lastPage.page + 1;
      }
      return undefined;
    },
    initialPageParam: PAGINATION.DEFAULT_PAGE,
    staleTime: 1 * 60 * 1000, // 1 minute
  });

  // Flatten transactions from all pages
  const transactions = data?.pages.flatMap((page) => page.transactions) || [];

  // Get single transaction
  const useTransaction = (transactionId) => {
    return useQuery({
      queryKey: queryKeys.transactions.detail(transactionId),
      queryFn: () => getTransaction(transactionId),
      enabled: !!transactionId,
      staleTime: 5 * 60 * 1000,
    });
  };

  return {
    transactions,
    isLoading,
    error,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
    useTransaction,
  };
};

export default useTransactions;