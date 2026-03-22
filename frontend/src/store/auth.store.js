import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import * as authApi from '@/api/auth.api';

/**
 * Authentication store
 * Manages user authentication state, tokens, and login/logout flows
 */
const useAuthStore = create(  // Remove 'export' from here
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      setAccessToken: (token) => {
        set({ accessToken: token, isAuthenticated: !!token });
      },

      login: (user, accessToken, refreshToken) => {
        set({
          user,
          accessToken,
          refreshToken,
          isAuthenticated: true,
        });
      },

      logout: async () => {
        try {
          await authApi.logout();
        } catch (error) {
          console.error('Logout error:', error);
        } finally {
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
          });
        }
      },

      updateUser: (userData) => {
        set((state) => ({
          user: { ...state.user, ...userData },
        }));
      },
    }),
    {
      name: 'neobank-auth',
      partialize: (state) => ({
  refreshToken: state.refreshToken,
  accessToken: state.accessToken, // 🔥 ADD THIS
  user: state.user,
}),
    }
  )
);

export default useAuthStore;  // Add default export at the end