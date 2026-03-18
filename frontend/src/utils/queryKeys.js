/**
 * React Query key factories
 * @module queryKeys
 */

export const queryKeys = {
  auth: {
    all: ['auth'],
    session: () => [...queryKeys.auth.all, 'session'],
    user: () => [...queryKeys.auth.all, 'user'],
  },
  
  accounts: {
    all: ['accounts'],
    lists: () => [...queryKeys.accounts.all, 'list'],
    list: (filters) => [...queryKeys.accounts.lists(), { filters }],
    details: () => [...queryKeys.accounts.all, 'detail'],
    detail: (id) => [...queryKeys.accounts.details(), id],
    summary: () => [...queryKeys.accounts.all, 'summary'],
  },
  
  transactions: {
    all: ['transactions'],
    lists: () => [...queryKeys.transactions.all, 'list'],
    list: (filters) => [...queryKeys.transactions.lists(), { filters }],
    details: () => [...queryKeys.transactions.all, 'detail'],
    detail: (id) => [...queryKeys.transactions.details(), id],
  },
  
  payments: {
    all: ['payments'],
    history: (filters) => [...queryKeys.payments.all, 'history', { filters }],
    detail: (id) => [...queryKeys.payments.all, 'detail', id],
  },
  
  loans: {
    all: ['loans'],
    lists: () => [...queryKeys.loans.all, 'list'],
    list: (filters) => [...queryKeys.loans.lists(), { filters }],
    details: () => [...queryKeys.loans.all, 'detail'],
    detail: (id) => [...queryKeys.loans.details(), id],
    schedule: (id) => [...queryKeys.loans.all, 'schedule', id],
  },
  
  cards: {
    all: ['cards'],
    lists: () => [...queryKeys.cards.all, 'list'],
    list: (filters) => [...queryKeys.cards.lists(), { filters }],
    details: () => [...queryKeys.cards.all, 'detail'],
    detail: (id) => [...queryKeys.cards.details(), id],
    transactions: (id) => [...queryKeys.cards.all, 'transactions', id],
  },
  
  notifications: {
    all: ['notifications'],
    list: (filters) => [...queryKeys.notifications.all, 'list', { filters }],
    unreadCount: () => [...queryKeys.notifications.all, 'unreadCount'],
  },
  
  fx: {
    all: ['fx'],
    rates: (base) => [...queryKeys.fx.all, 'rates', base],
    history: (params) => [...queryKeys.fx.all, 'history', { params }],
    currencies: () => [...queryKeys.fx.all, 'currencies'],
  },
  
  kyc: {
    all: ['kyc'],
    status: () => [...queryKeys.kyc.all, 'status'],
  },
  
  users: {
    all: ['users'],
    profile: () => [...queryKeys.users.all, 'profile'],
  },

admin: {
    all: ['admin'],
    users: () => [...queryKeys.admin.all, 'users'],
    kycPending: () => [...queryKeys.admin.all, 'kyc-pending'],
    auditLogs: () => [...queryKeys.admin.all, 'audit-logs'],
    fraudAlerts: () => [...queryKeys.admin.all, 'fraud-alerts'],
  },
};