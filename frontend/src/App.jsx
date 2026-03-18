import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Toaster } from 'react-hot-toast';
import { ErrorBoundary, Spinner } from '@/components/ui';
import AppShell from '@/components/layout/AppShell';
import AuthLayout from '@/components/layout/AuthLayout';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import AdminRoute from '@/components/layout/AdminRoute';

// Lazy load pages
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const AccountsPage = lazy(() => import('@/pages/AccountsPage'));
const TransactionsPage = lazy(() => import('@/pages/TransactionsPage'));
const PaymentsPage = lazy(() => import('@/pages/PaymentsPage'));
const LoansPage = lazy(() => import('@/pages/LoansPage'));
const CardsPage = lazy(() => import('@/pages/CardsPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const AdminPage = lazy(() => import('@/pages/AdminPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const ForbiddenPage = lazy(() => import('@/pages/ForbiddenPage'));

// Loading component
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-surface">
    <Spinner size="lg" />
  </div>
);

// Create query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
    },
  },
});

// Create router with future flags to eliminate warnings
const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <ProtectedRoute />,
      errorElement: <ErrorBoundary />,
      children: [
        {
          element: <AppShell />,
          children: [
            {
              index: true,
              element: (
                <Suspense fallback={<PageLoader />}>
                  <DashboardPage />
                </Suspense>
              ),
            },
            {
              path: 'accounts',
              element: (
                <Suspense fallback={<PageLoader />}>
                  <AccountsPage />
                </Suspense>
              ),
            },
            {
              path: 'transactions',
              element: (
                <Suspense fallback={<PageLoader />}>
                  <TransactionsPage />
                </Suspense>
              ),
            },
            {
              path: 'payments',
              element: (
                <Suspense fallback={<PageLoader />}>
                  <PaymentsPage />
                </Suspense>
              ),
            },
            {
              path: 'loans',
              element: (
                <Suspense fallback={<PageLoader />}>
                  <LoansPage />
                </Suspense>
              ),
            },
            {
              path: 'cards',
              element: (
                <Suspense fallback={<PageLoader />}>
                  <CardsPage />
                </Suspense>
              ),
            },
            {
              path: 'profile',
              element: (
                <Suspense fallback={<PageLoader />}>
                  <ProfilePage />
                </Suspense>
              ),
            },
            {
              path: 'admin',
              element: (
                <AdminRoute>
                  <Suspense fallback={<PageLoader />}>
                    <AdminPage />
                  </Suspense>
                </AdminRoute>
              ),
            },
          ],
        },
      ],
    },
    {
      path: '/login',
      element: (
        <AuthLayout>
          <Suspense fallback={<PageLoader />}>
            <LoginPage />
          </Suspense>
        </AuthLayout>
      ),
    },
    {
      path: '/register',
      element: (
        <AuthLayout>
          <Suspense fallback={<PageLoader />}>
            <RegisterPage />
          </Suspense>
        </AuthLayout>
      ),
    },
    {
      path: '/forbidden',
      element: (
        <Suspense fallback={<PageLoader />}>
          <ForbiddenPage />
        </Suspense>
      ),
    },
    {
      path: '*',
      element: (
        <Suspense fallback={<PageLoader />}>
          <NotFoundPage />
        </Suspense>
      ),
    },
  ],
  {
    future: {
      v7_startTransition: true,
      v7_relativeSplatPath: true,
      v7_fetcherPersist: true,
      v7_normalizeFormMethod: true,
      v7_partialHydration: true,
      v7_skipActionErrorRevalidation: true,
    },
  }
);

/**
 * Main App component
 * @returns {JSX.Element}
 */
function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <RouterProvider router={router} />
      </ErrorBoundary>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#161b27',
            color: '#e8eaf4',
            border: '1px solid #252c3f',
          },
          success: {
            iconTheme: {
              primary: '#22c55e',
              secondary: '#161b27',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#161b27',
            },
          },
          duration: 4000,
        }}
      />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

export default App;