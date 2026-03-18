import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import PropTypes from 'prop-types';
import useAuthStore from '@/store/auth.store';
import { USER_ROLES } from '@/utils/constants';

/**
 * Admin route wrapper - checks if user has admin role
 * @param {Object} props
 * @param {React.ReactNode} props.children - Route content
 * @returns {JSX.Element}
 */
const AdminRoute = ({ children }) => {
  const { user, accessToken } = useAuthStore();

  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== USER_ROLES.ADMIN) {
    return <Navigate to="/forbidden" replace />;
  }

  return children || <Outlet />;
};

AdminRoute.propTypes = {
  children: PropTypes.node,
};

export default AdminRoute;