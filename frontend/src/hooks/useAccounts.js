import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getAccounts,
  getAccountSummary,
  getAccountDetail,
  createAccount,
} from '@/api/accounts.api';
import { queryKeys } from '@/utils/queryKeys';
import toast from 'react-hot-toast';

/**
 * Custom hook for accounts management
 * @returns {Object} Accounts state and methods
 */
const useAccounts = () => {
  const queryClient = useQueryClient();

  // Get all accounts
  const {
    data: accounts = [],
    isLoading: isLoadingAccounts,
    error: accountsError,
    refetch: refetchAccounts,
  } = useQuery({
    queryKey: queryKeys.accounts.lists(),
    queryFn: getAccounts,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Get account summary
  const {
    data: summary,
    isLoading: isLoadingSummary,
    error: summaryError,
  } = useQuery({
    queryKey: queryKeys.accounts.summary(),
    queryFn: getAccountSummary,
    staleTime: 1 * 60 * 1000, // 1 minute
  });

  // Get single account
  const useAccount = (accountId) => {
    return useQuery({
      queryKey: queryKeys.accounts.detail(accountId),
      queryFn: () => getAccountDetail(accountId),
      enabled: !!accountId,
      staleTime: 2 * 60 * 1000,
    });
  };

  // Create account mutation
  const createAccountMutation = useMutation({
    mutationFn: createAccount,
    onSuccess: (newAccount) => {
      queryClient.setQueryData(queryKeys.accounts.lists(), (old = []) => [
        ...old,
        newAccount,
      ]);
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts.summary() });
      toast.success('Account created successfully');
    },
  });

  return {
    accounts,
    summary,
    isLoadingAccounts,
    isLoadingSummary,
    accountsError: accountsError || summaryError,
    refetchAccounts,
    useAccount,
    createAccount: createAccountMutation.mutateAsync,
    isCreatingAccount: createAccountMutation.isPending,
  };
};

export default useAccounts;