// import React from 'react';
// import { Navigate, Outlet } from 'react-router-dom';
// import PropTypes from 'prop-types';
// import useAuthStore from '@/store/auth.store';

// /**
//  * Protected route wrapper - redirects to login if not authenticated
//  * @param {Object} props
//  * @param {React.ReactNode} props.children - Route content
//  * @returns {JSX.Element}
//  */
// const ProtectedRoute = ({ children }) => {
//   const accessToken = useAuthStore((state) => state.accessToken);

//   if (!accessToken) {
//     return <Navigate to="/login" replace />;
//   }

//   return children || <Outlet />;
// };

// ProtectedRoute.propTypes = {
//   children: PropTypes.node,
// };

// export default ProtectedRoute;


import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import useAuthStore from '@/store/auth.store';

const ProtectedRoute = ({ children }) => {
  const accessToken = useAuthStore((state) => state.accessToken);
  const hasHydrated = useAuthStore.persist.hasHydrated();

  console.log("HYDRATED:", hasHydrated);
console.log("TOKEN:", accessToken);

  // ⛔ WAIT until Zustand rehydrates
  if (!hasHydrated) {
    return null; // or loader
  }

  // 🔒 If no token → go to login
  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }

  // ✅ If token exists → allow access
  return children || <Outlet />;



};


export default ProtectedRoute;