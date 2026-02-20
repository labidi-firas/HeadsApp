import axios from 'axios';

// Create axios instance with default configuration
const axiosInstance = axios.create({
  baseURL: 'http://localhost:5001/api',
  withCredentials: true, // Always include credentials (cookies) in requests
  headers: {
    'Content-Type': 'application/json',
  },
});

// Track if we've already handled a 401 to prevent redirect loops
let hasHandled401 = false;

// Reset the flag when navigating
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    hasHandled401 = false;
  });
}

// Add request interceptor for debugging (only in development)
axiosInstance.interceptors.request.use(
  (config) => {
    // No logging for cleaner console
    return config;
  },
  (error) => {
    console.error('❌ Request Error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
axiosInstance.interceptors.response.use(
  (response) => {
    // Reset 401 flag on successful response
    hasHandled401 = false;
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const url = error.response?.config.url;

    // Handle 401 Unauthorized
    if (status === 401) {
      const currentPath = window.location.pathname;
      
      console.log('🔒 401 Response:', {
        url,
        currentPath,
        timestamp: new Date().toISOString()
      });
      
      // CRITICAL: If we're on event registration page, NEVER redirect
      if (currentPath.startsWith('/event/register')) {
        console.log('✅ On event registration page - NOT redirecting');
        localStorage.removeItem('hasSession');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        return Promise.reject(error);
      }
      
      // Public API endpoints that should NOT trigger redirect
      const publicEndpoints = [
        '/events',
        '/users/laboratories/public',
        '/auth/me'
      ];
      
      const isPublicEndpoint = publicEndpoints.some(endpoint => url?.includes(endpoint));
      
      // Public pages that should NOT trigger redirect
      const publicPages = [
        '/login',
        '/register', 
        '/forgot-password',
        '/reset-password',
        '/verify-email',
        '/',
        '/events'
      ];
      
      const isPublicPage = publicPages.some(page => 
        currentPath === page || currentPath.startsWith(page + '/')
      );

      if (isPublicEndpoint || isPublicPage) {
        console.log('✅ Public endpoint/page - NOT redirecting');
        localStorage.removeItem('hasSession');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        return Promise.reject(error);
      }

      // Only redirect protected pages
      if (!hasHandled401) {
        hasHandled401 = true;
        console.log('🔄 Protected page - Redirecting to login');
        
        localStorage.removeItem('hasSession');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        
        window.location.href = `/login?returnUrl=${encodeURIComponent(currentPath)}`;
      }

      return Promise.reject(error);
    }

    // Handle 403 Forbidden
    if (status === 403) {
      console.warn('⚠️ Access Forbidden:', url);
      return Promise.reject(error);
    }

    // Log other errors (but not auth-related ones)
    if (status && status !== 401 && status !== 403) {
      console.error('❌ API Error:', {
        url: error.response?.config.url,
        method: error.response?.config.method?.toUpperCase(),
        status: error.response?.status,
        message: error.response?.data?.message || error.message,
      });
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
