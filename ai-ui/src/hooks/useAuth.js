import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { 
  login as loginService, 
  logout as logoutService, 
  getCurrentUser as getCurrentUserService,
  isAuthenticated as isAuthenticatedService,
  refreshToken as refreshTokenService
} from '../services/authService';
import { useNavigate, useLocation } from 'react-router-dom';

/**
 * Custom hook for handling authentication state and methods
 * @returns {Object} - Authentication context with user data and methods
 */
const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Initialize auth state on mount
  useEffect(() => {
    let isMounted = true;
    
    const initializeAuth = async () => {
      try {
        // Check if we have a token first
        const token = localStorage.getItem('token');
        let currentUser = null;
        
        // Only try to get user if we have a token
        if (token) {
          try {
            currentUser = getCurrentUserService();
          } catch (err) {
            console.error('Error getting current user:', err);
            // Clear invalid token
            localStorage.removeItem('token');
            localStorage.removeItem('user');
          }
        }
        
        if (isMounted) {
          setUser(currentUser || null);
          
          if (currentUser) {
            // Check if token needs refresh
            const token = localStorage.getItem('token');
            if (token) {
              try {
                const payload = JSON.parse(atob(token.split('.')[1]));
                const tokenExpiration = payload.exp * 1000;
                const now = Date.now();
                
                // If token expires in less than 5 minutes, try to refresh it
                if (tokenExpiration - now < 5 * 60 * 1000) {
                  const refreshed = await refreshTokenService();
                  if (!refreshed) {
                    // If refresh fails, log the user out
                    await logout();
                  } else if (isMounted) {
                    // Update user data after refresh
                    setUser(getCurrentUserService());
                  }
                }
              } catch (tokenError) {
                console.error('Token validation error:', tokenError);
                await logout();
              }
            }
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        if (isMounted) {
          setError('Failed to initialize authentication');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();
    
    return () => {
      isMounted = false;
    };
  }, []);

  // Handle successful login
  const handleLoginSuccess = useCallback((userData) => {
    setUser(userData);
    setError(null);
    
    // Redirect to the intended URL or dashboard
    const from = location.state?.from?.pathname || '/dashboard';
    navigate(from, { replace: true });
  }, [navigate, location]);

  // Login method
  const login = useCallback(async (email, password) => {
    try {
      setLoading(true);
      setError(null);
      
      // Call the login service
      const response = await loginService(email, password);
      console.log('Login response:', response);
      
      if (!response || !response.user || !response.jwtToken) {
        throw new Error('Invalid response from server');
      }
      
      const { user, jwtToken } = response;
      
      // Store the token and user in localStorage
      localStorage.setItem('token', jwtToken);
      localStorage.setItem('user', JSON.stringify(user));
      
      // Update axios default headers
      axios.defaults.headers.common['Authorization'] = `Bearer ${jwtToken}`;
      
      // Update the user state
      setUser(user);
      
      // Get the redirect path before navigation
      const from = location.state?.from?.pathname || '/dashboard';
      console.log('Login successful, navigating to:', from);
      
      // Force state update before navigation
      setTimeout(() => {
        navigate(from, { replace: true });
      }, 0);
      
      return user;
    } catch (err) {
      setError(err.message || 'Login failed');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [navigate, location.state]);

  // Logout method
  const logout = useCallback(async () => {
    try {
      setLoading(true);
      await logoutService();
      setUser(null);
      setError(null);
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
      setError('Failed to log out');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  // Check if user is authenticated
  const isAuthenticated = useCallback(() => {
    // Check if we have a token and it's valid
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    
    // If we have a token but no user in state, try to restore from localStorage
    if (token && storedUser && !user) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        return true;
      } catch (e) {
        console.error('Error parsing stored user:', e);
        return false;
      }
    }
    
    const isAuth = !!(user && token && isAuthenticatedService());
    console.log('isAuthenticated check:', { 
      hasUser: !!user, 
      hasToken: !!token,
      isAuthService: isAuthenticatedService(), 
      isAuth 
    });
    
    return isAuth;
  }, [user]);

  // Check if user has specific role
  const hasRole = useCallback((role) => {
    if (!user || !user.roles) return false;
    return user.roles.includes(role);
  }, [user]);

  // Check if user has any of the specified roles
  const hasAnyRole = useCallback((roles = []) => {
    if (!user || !user.roles) return false;
    return roles.some(role => user.roles.includes(role));
  }, [user]);

  return {
    user,
    loading,
    error,
    isAuthenticated,
    hasRole,
    hasAnyRole,
    login,
    logout,
    setError
  };
};

export default useAuth;
