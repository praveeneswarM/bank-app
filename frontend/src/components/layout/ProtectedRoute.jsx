import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import PropTypes from 'prop-types';
import useAuthStore from '@/store/auth.store';

/**
 * Protected route wrapper - redirects to login if not authenticated
 * @param {Object} props
 * @param {React.ReactNode} props.children - Route content
 * @returns {JSX.Element}
 */
const ProtectedRoute = ({ children }) => {
  const { accessToken } = useAuthStore();

  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }

  return children || <Outlet />;
};

ProtectedRoute.propTypes = {
  children: PropTypes.node,
};

export default ProtectedRoute;