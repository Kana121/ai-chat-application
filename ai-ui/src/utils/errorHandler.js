/**
 * Handles API errors and returns a user-friendly error message
 * @param {Error} error - The error object from axios
 * @returns {string} - User-friendly error message
 */
export const handleApiError = (error) => {
  console.error('API Error:', error);
  
  if (!error.response) {
    // Network error
    return 'Unable to connect to the server. Please check your internet connection.';
  }

  const { status, data } = error.response;
  
  switch (status) {
    case 400:
      // Handle validation errors from the server
      if (data.errors) {
        return Object.values(data.errors).join('\n');
      }
      return data.message || 'Invalid request. Please check your input.';
      
    case 401:
      return 'Your session has expired. Please log in again.';
      
    case 403:
      return 'You do not have permission to perform this action.';
      
    case 404:
      return 'The requested resource was not found.';
      
    case 409:
      return 'A conflict occurred. This item may already exist.';
      
    case 500:
      return 'An unexpected server error occurred. Please try again later.';
      
    default:
      return 'An error occurred. Please try again.';
  }
};

/**
 * Handles form validation errors
 * @param {Object} errors - The errors object from form validation
 * @returns {Object} - Processed errors object
 */
export const handleValidationErrors = (errors) => {
  const result = {};
  
  // Handle server-side validation errors
  if (errors && typeof errors === 'object') {
    Object.entries(errors).forEach(([field, messages]) => {
      if (Array.isArray(messages)) {
        result[field] = messages.join(' ');
      } else {
        result[field] = messages;
      }
    });
  }
  
  return result;
};

/**
 * Displays an error message to the user
 * @param {string} message - The error message to display
 * @param {Function} setError - State setter for error message
 */
export const showError = (message, setError) => {
  setError(message);
  
  // Auto-clear error after 5 seconds
  setTimeout(() => {
    setError('');
  }, 5000);
};
