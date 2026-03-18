import React from 'react';
import PropTypes from 'prop-types';
import { Outlet } from 'react-router-dom';

/**
 * Authentication layout with centered card
 * @param {Object} props
 * @param {React.ReactNode} props.children - Page content
 * @returns {JSX.Element}
 */
const AuthLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-brand-500">NeoBank</h1>
          <p className="text-ink-secondary mt-2">Digital Banking Reimagined</p>
        </div>
        <div className="bg-surface-card border border-surface-border rounded-lg p-6 md:p-8">
          {children || <Outlet />}
        </div>
      </div>
    </div>
  );
};

AuthLayout.propTypes = {
  children: PropTypes.node,
};

export default AuthLayout;