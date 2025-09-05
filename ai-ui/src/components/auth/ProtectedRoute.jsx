import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuthContext } from '../../contexts/AuthContext';
import LoadingSpinner from '../common/LoadingSpinner';

/**
 * ProtectedRoute component that renders children only if user is authenticated.
 * If not authenticated, redirects to login page with a return URL.
 */
const ProtectedRoute = ({ roles, children }) => {
  const { isAuthenticated, hasAnyRole, loading } = useAuthContext();
  const location = useLocation();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    // Small delay to prevent flash of content
    const timer = setTimeout(() => {
      setIsCheckingAuth(false);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  if (loading || isCheckingAuth) {
    // Show loading indicator while checking auth status
    return <LoadingSpinner fullPage />;
  }

  // If not authenticated, redirect to login with return URL
  if (!isAuthenticated()) {
    return (
      <Navigate 
        to={`/login`} 
        state={{ from: location }}
        replace 
      />
    );
  }

  // If roles are specified, check if user has any of the required roles
  if (roles && roles.length > 0 && !hasAnyRole(roles)) {
    // User doesn't have required role, redirect to unauthorized or home
    return <Navigate to="/unauthorized" replace />;
  }

  // If authenticated and has required role (if any), render children or Outlet
  return children || <Outlet />;
};

export default ProtectedRoute;
