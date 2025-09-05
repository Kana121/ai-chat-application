import { createContext, useContext, useEffect } from 'react';
import useAuth from '../hooks/useAuth';
import { useNavigate, useLocation } from 'react-router-dom';

// Create the auth context
export const AuthContext = createContext(null);

/**
 * AuthProvider component that wraps your app and makes auth object available
 * to any child component that calls useAuth().
 */
export const AuthProvider = ({ children }) => {
  const auth = useAuth();
  
  // Provide default values if auth is still loading
  const contextValue = auth || {
    user: null,
    loading: true,
    error: null,
    login: async () => { return { success: false, error: 'Auth not initialized' }; },
    logout: () => {},
    isAuthenticated: () => false,
    hasRole: () => false,
    hasAnyRole: () => false
  };
  
  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Hook to use the auth context
 * @returns {Object} - Auth context with user data and methods
 */
export const useAuthContext = () => {
  const context = useContext(AuthContext);
  
  if (context === null) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  
  return context;
};

/**
 * Higher Order Component to protect routes that require authentication
 */
export const withAuth = (Component) => {
  return function WithAuth(props) {
    const { isAuthenticated, loading } = useAuthContext();
    const navigate = useNavigate();
    const location = useLocation();
    
    useEffect(() => {
      if (!loading && !isAuthenticated()) {
        // Use navigate instead of window.location for SPA navigation
        navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`, { replace: true });
      }
    }, [isAuthenticated, loading, navigate, location.pathname]);
    
    if (loading) {
      return <div>Loading...</div>; // Or a loading spinner
    }
    
    if (!isAuthenticated()) {
      return null; // Will be redirected by the useEffect
    }
    
    return <Component {...props} />;
  };
};
