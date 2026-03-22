import api from './client';
import useAuthStore from '@/store/auth.store';

/**
 * Get all accounts for current user
 */
export const getAccounts = async () => {
  const user = useAuthStore.getState().user;

  const response = await api.get('/accounts', {
    params: { userId: user?._id }
  });

  return response.data;
};

/**
 * Create a new account
 */
export const createAccount = async (accountData) => {
  const response = await api.post('/accounts', accountData);
  return response.data;
};

/**
 * Get account summary (for dashboard)
 */
export const getAccountSummary = async () => {
  const user = useAuthStore.getState().user;

  const response = await api.get('/accounts/summary', {
    params: { userId: user?._id }
  });

  return response.data;
};

/**
 * Get detailed account information
 */
export const getAccountDetail = async (accountId) => {
  const response = await api.get(`/accounts/${accountId}`);
  return response.data;
};