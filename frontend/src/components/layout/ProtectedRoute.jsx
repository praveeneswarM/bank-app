import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import PropTypes from 'prop-types';
import useAuthStore from '@/store/auth.store';
import { USER_ROLES } from '@/utils/constants';

/**
 * Protected route wrapper - redirects to login if not authenticated
 * @param {Object} props
 * @param {React.ReactNode} props.children - Route content
 * @returns {JSX.Element}
 */
const ProtectedRoute = ({ children }) => {
  const { accessToken, user } = useAuthStore();

  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }

  // If user is admin, redirect to admin dashboard instead of user dashboard
  if (user?.role === USER_ROLES.ADMIN) {
    return <Navigate to="/admin" replace />;
  }

  return children || <Outlet />;
};

ProtectedRoute.propTypes = {
  children: PropTypes.node,
};

export default ProtectedRoute;