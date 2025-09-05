import axios from 'axios';
import { handleApiError } from '../utils/errorHandler';
import api from '../config/axiosConfig';

const API_URL = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:9090/api/v1'}/auth`;

/**
 * Logs in a user with email and password
 * @param {string} email - User's email
 * @param {string} password - User's password
 * @returns {Promise<Object>} - User data and token
 */
export const login = async (email, password) => {
  try {
    const response = await axios.post(`${API_URL}/login`, {
      username: email,
      password: password
    });
    
    if (response.data.token) {
      localStorage.setItem('user', JSON.stringify(response.data.user));
      localStorage.setItem('token', response.data.token);
      
      // Set default authorization header for subsequent requests
      axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
    }
    
    return response.data;
  } catch (error) {
    const errorMessage = handleApiError(error);
    throw new Error(errorMessage);
  }
};

/**
 * Registers a new user
 * @param {Object} userData - User registration data
 * @returns {Promise<Object>} - Registration response
 */
export const register = async (userData) => {
  try {
    const response = await axios.post(`${API_URL}/register`, userData);
    return response.data;
  } catch (error) {
    const errorMessage = handleApiError(error);
    throw new Error(errorMessage);
  }
};

/**
 * Logs out the current user
 */
export const logout = () => {
  // Remove user data from localStorage
  localStorage.removeItem('user');
  localStorage.removeItem('token');
  
  // Clear axios default authorization header
  delete axios.defaults.headers.common['Authorization'];
};

/**
 * Gets the current authenticated user
 * @returns {Object|null} - User object or null if not authenticated
 */
export const getCurrentUser = () => {
  try {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  } catch (error) {
    console.error('Error parsing user data:', error);
    return null;
  }
};

/**
 * Gets the authentication token
 * @returns {string|null} - JWT token or null if not authenticated
 */
export const getAuthToken = () => {
  return localStorage.getItem('token');
};

/**
 * Checks if the user is authenticated
 * @returns {boolean} - True if user is authenticated, false otherwise
 */
export const isAuthenticated = () => {
  const token = getAuthToken();
  
  if (!token) return false;
  
  // Check if token is expired (JWT tokens include expiration time)
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const isExpired = payload.exp * 1000 < Date.now();
    
    if (isExpired) {
      logout();
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error validating token:', error);
    return false;
  }
};

/**
 * Request a password reset link
 * @param {string} email - User's email address
 * @returns {Promise<Object>} - API response
 */
export const forgotPassword = async (email) => {
  try {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  } catch (error) {
    const errorMessage = handleApiError(error);
    throw new Error(errorMessage);
  }
};

/**
 * Reset user's password using a reset token
 * @param {string} token - Password reset token
 * @param {string} newPassword - New password
 * @returns {Promise<Object>} - API response
 */
export const resetPassword = async (token, newPassword) => {
  try {
    const response = await axios.post(`${API_URL}/reset-password`, {
      token,
      newPassword
    });
    return response.data;
  } catch (error) {
    const errorMessage = handleApiError(error);
    throw new Error(errorMessage);
  }
};

/**
 * Verify if a password reset token is valid
 * @param {string} token - Password reset token to verify
 * @returns {Promise<boolean>} - True if token is valid
 */
export const verifyResetToken = async (token) => {
  try {
    const response = await axios.get(`${API_URL}/verify-reset-token/${token}`);
    return response.data.valid || false;
  } catch (error) {
    console.error('Token verification failed:', error);
    return false;
  }
};

/**
 * Refreshes the authentication token
 * @returns {Promise<boolean>} - True if token was refreshed, false otherwise
 */
export const refreshToken = async () => {
  try {
    const response = await axios.post(`${API_URL}/refresh-token`, {
      token: getAuthToken()
    });
    
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('Error refreshing token:', error);
    return false;
  }
};

// Initialize axios defaults with auth token if available
const token = getAuthToken();
if (token) {
  axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}
