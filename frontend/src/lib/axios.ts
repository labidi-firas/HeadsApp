import axios from 'axios';

// Create axios instance with default configuration
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const axiosInstance = axios.create({
  baseURL: API_BASE,
  withCredentials: true, // Always include credentials (cookies) in requests
  headers: {
    'Content-Type': 'application/json',
  },
});

// Track if we're currently refreshing to prevent multiple simultaneous refresh requests
let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

// Function to subscribe to token refresh
function subscribeTokenRefresh(callback: (token: string) => void) {
  refreshSubscribers.push(callback);
}

// Function to notify all subscribers when token is refreshed
function onRefreshed(token: string) {
  refreshSubscribers.forEach((callback) => callback(token));
  refreshSubscribers = [];
}

// Send stored token as Bearer header for cross-domain OAuth
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Add response interceptor for error handling
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const status = error.response?.status;
    const url = error.response?.config.url;
    const originalRequest = error.config;

    // Handle 401 Unauthorized - Try to refresh token
    if (status === 401 && !originalRequest._retry) {
      const currentPath = window.location.pathname;
      
      console.log('🔒 401 Response:', {
        url,
        currentPath,
        timestamp: new Date().toISOString()
      });

      // Skip interceptor logic if custom header is present (session restoration)
      if (originalRequest.headers?.['X-Skip-Interceptor']) {
        console.log('⏭️ Skipping interceptor - session restoration failed gracefully');
        return Promise.reject(error);
      }
      
      // CRITICAL: If we're on event registration page, NEVER redirect
      if (currentPath.startsWith('/event/register')) {
        console.log('✅ On event registration page - NOT redirecting');
        localStorage.removeItem('hasSession');
        localStorage.removeItem('user');
        return Promise.reject(error);
      }
      
      // Public API endpoints that should NOT trigger refresh
      const publicEndpoints = [
        '/auth/login',
        '/auth/register',
        '/auth/refresh',
        '/auth/forgot-password',
      ];
      
      const isPublicEndpoint = publicEndpoints.some(endpoint => url?.includes(endpoint));
      
      // Public pages that should NOT trigger refresh
      const publicPages = [
        '/login',
        '/register',
        '/forgot-password',
        '/reset-password',
        '/verify-email',
        '/',
        '/events',
        '/oauth/success',
      ];
      
      const isPublicPage = publicPages.some(page => 
        currentPath === page || currentPath.startsWith(page + '/')
      );

      if (isPublicEndpoint || isPublicPage) {
        console.log('✅ Public endpoint/page - NOT refreshing');
        localStorage.removeItem('hasSession');
        localStorage.removeItem('user');
        return Promise.reject(error);
      }

      // Protected route - Try to refresh token
      originalRequest._retry = true;

      if (!isRefreshing) {
        isRefreshing = true;
        
        try {
          console.log('🔄 Attempting to refresh token...');
          const refreshResponse = await axios.post(
            `${API_BASE}/auth/refresh`,
            {},
            { withCredentials: true }
          );

          if (refreshResponse.data.success) {
            console.log('✅ Token refreshed successfully');
            isRefreshing = false;
            onRefreshed(refreshResponse.data.data.token);
            
            // Retry the original request
            return axiosInstance(originalRequest);
          }
        } catch (refreshError) {
          isRefreshing = false;
          refreshSubscribers = [];

          // If a Bearer token appeared in localStorage (e.g. OAuth race condition),
          // retry the original request with it instead of redirecting.
          const storedToken = localStorage.getItem('auth_token');
          if (storedToken) {
            console.log('🔄 Token found in localStorage after refresh failure - retrying request');
            originalRequest.headers.Authorization = `Bearer ${storedToken}`;
            return axiosInstance(originalRequest);
          }

          console.log('❌ Token refresh failed - Redirecting to login');
          localStorage.removeItem('hasSession');
          localStorage.removeItem('user');

          window.location.href = `/login?returnUrl=${encodeURIComponent(currentPath)}`;
          return Promise.reject(refreshError);
        }
      }

      // If already refreshing, queue this request
      return new Promise((resolve) => {
        subscribeTokenRefresh(() => {
          resolve(axiosInstance(originalRequest));
        });
      });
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
