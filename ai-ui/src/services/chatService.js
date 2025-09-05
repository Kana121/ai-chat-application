import axios from 'axios';

// Ensure we don't have any double slashes in the URL
const baseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:9090').replace(/\/+$/, '');
const API_BASE_URL = `${baseUrl}/chat`;

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true // Important for sending cookies with CORS
});

// Add request interceptor to include the token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    console.log('Current token from localStorage:', token ? 'Token exists' : 'No token');
    
    if (token) {
      // Ensure the token is properly formatted
      const tokenToUse = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
      config.headers.Authorization = tokenToUse;
      
      console.log('Sending request to:', config.url);
      console.log('Request method:', config.method);
      console.log('Request headers:', JSON.stringify(config.headers, null, 2));
      if (config.data) {
        console.log('Request data:', JSON.stringify(config.data, null, 2));
      }
    } else {
      console.warn('No token found in localStorage');
    }
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for better error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      console.error('Response error:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data,
        headers: error.response.headers
      });
      
      // If 401 Unauthorized, the token might be invalid or expired
      if (error.response.status === 401) {
        console.warn('Authentication error - token might be invalid or expired');
        // You might want to redirect to login or refresh the token here
      }
    } else if (error.request) {
      // The request was made but no response was received
      console.error('No response received:', error.request);
    } else {
      // Something happened in setting up the request that triggered an Error
      console.error('Request setup error:', error.message);
    }
    return Promise.reject(error);
  }
);

const chatService = {
  sendMessage: async (message, conversationId = '') => {
    try {
      const response = await api.post('/send', {
        message,
        conversationId
      });
      return response.data;
    } catch (error) {
      console.error('Error sending message:', error);
      if (error.response && error.response.status === 401) {
        console.error('Authentication error - please log in again');
      }
      throw error;
    }
  },
  
  /**
   * Sanitizes and validates a model name
   * @param {string} model - The model name to sanitize
   * @returns {string} Sanitized model name or default
   */
  sanitizeModel: (model) => {
    if (!model || typeof model !== 'string') {
      return 'gpt2';
    }
    // Only allow alphanumeric, forward slashes, and hyphens
    return model.replace(/[^a-zA-Z0-9\-\/]/g, '').trim() || 'gpt2';
  },

  /**
   * Streams a chat message to the server
   * @param {string} message - The message to send
   * @param {string} [conversationId=''] - Optional conversation ID
   * @param {string} [model='gpt2'] - The model to use
   * @param {function} onChunk - Callback for each chunk of the response
   * @param {function} onComplete - Callback when the stream is complete
   * @param {function} onError - Error callback
   * @returns {function} Cleanup function to close the connection
   */
  streamMessage: (message, conversationId = '', model = 'gpt2', onChunk, onComplete, onError) => {
    // Sanitize model name
    const sanitizedModel = chatService.sanitizeModel(model);
    
    // Create URL with sanitized parameters
    const params = new URLSearchParams({
      message: message,
      conversationId: conversationId,
      model: sanitizedModel
    });
    
    const eventSource = new EventSource(
      `${API_BASE_URL}/stream?${params.toString()}`
    );

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.isComplete) {
          onComplete?.(data);
          eventSource.close();
        } else {
          onChunk?.(data);
        }
      } catch (error) {
        console.error('Error parsing stream data:', error);
        onError?.(error);
        eventSource.close();
      }
    };

    eventSource.onerror = (error) => {
      console.error('EventSource error:', error);
      onError?.(error);
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }
};

export default chatService;
