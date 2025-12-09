import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * API Configuration
 * Base URL for all API endpoints
 */
export const API_BASE_URL = 'https://africon-service-68407376296.africa-south1.run.app/';

/**
 * Storage Base URL for images and media files
 */
export const STORAGE_BASE_URL = 'https://storage.googleapis.com/africon-artifacts';

/**
 * Helper function to build full API endpoint URL
 * @param endpoint - The endpoint path (e.g., '/user/login', '/categories/')
 * @returns Full URL string
 */
export const buildApiUrl = (endpoint: string): string => {
  // Remove leading slash if present to avoid double slashes
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  
  // If endpoint already includes api/, use it as-is
  if (cleanEndpoint.startsWith('api/')) {
    return `${API_BASE_URL}${cleanEndpoint}`;
  }
  
  // Default: prepend api/ for all endpoints
  return `${API_BASE_URL}api/${cleanEndpoint}`;
};

/**
 * Helper function to build full storage URL for images/media
 * @param path - The storage path (e.g., 'profile-info/abc123.jpeg')
 * @returns Full URL string
 */
export const buildStorageUrl = (path: string): string => {
  if (!path) return '';
  // Remove leading slash if present
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `${STORAGE_BASE_URL}/${cleanPath}`;
};

/**
 * Helper function to convert Google Cloud Storage gs:// URLs to HTTPS URLs
 * @param url - The URL (can be gs:// or already HTTPS)
 * @returns HTTPS URL string
 */
export const convertGsUrlToHttps = (url: string): string => {
  if (!url) return '';
  
  // If it's already an HTTPS URL, return as-is
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  // If it's a gs:// URL, convert to HTTPS
  if (url.startsWith('gs://')) {
    // Remove gs:// prefix
    const path = url.replace('gs://', '');
    // Convert to HTTPS URL
    return `https://storage.googleapis.com/${path}`;
  }
  
  // If it's a relative path, assume it's from the storage bucket
  return `${STORAGE_BASE_URL}/${url.startsWith('/') ? url.slice(1) : url}`;
};

/**
 * Common API endpoints
 * Add your endpoints here as you create them
 */
export const API_ENDPOINTS = {
  // Auth endpoints
  LOGIN: '/login',
  REGISTER: '/user/direct/register',
  VERIFY_OTP: '/user/verify_email',
  RESEND_OTP: '/resend-otp',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/user/password/reset/',
  REFRESH_TOKEN: '/user/refresh_token/',
  
  // User endpoints
  PROFILE: '/profile',
  UPDATE_PROFILE: '/profile/update',
  UPLOAD_AVATAR: '/profile/avatar',
  
  // Add more endpoints as needed
} as const;

/**
 * Token refresh response interface
 */
interface TokenRefreshResponse {
  access_token: string;
  refresh_token: string | null;
  token_type: string;
  access_token_expiry: string;
  refresh_token_expiry: string;
}

/**
 * Refresh the access token using the refresh token
 * @returns New access token or null if refresh fails
 */
export const refreshAccessToken = async (): Promise<string | null> => {
  try {
    const refreshToken = await AsyncStorage.getItem('refreshToken');
    
    if (!refreshToken) {
      return null;
    }

    const response = await fetch(buildApiUrl('api/user/refresh_token/'), {
      method: 'GET',
      headers: {
        'accept': 'application/json',
        'Authorization': `Bearer ${refreshToken}`,
      },
    });

    if (!response.ok) {
      return null;
    }

    const data: TokenRefreshResponse = await response.json();
    
    if (data.access_token) {
      // Update access token in AsyncStorage
      await AsyncStorage.setItem('accessToken', data.access_token);
      
      // Update refresh token if a new one is provided
      if (data.refresh_token) {
        await AsyncStorage.setItem('refreshToken', data.refresh_token);
      }
      
      // Update token expiry if provided
      if (data.access_token_expiry) {
        await AsyncStorage.setItem('accessTokenExpiry', data.access_token_expiry);
      }
      if (data.refresh_token_expiry) {
        await AsyncStorage.setItem('refreshTokenExpiry', data.refresh_token_expiry);
      }
      
      return data.access_token;
    }
    
    return null;
  } catch (error) {
    return null;
  }
};

/**
 * Enhanced fetch wrapper that automatically handles token refresh on 401 errors
 * @param url - The URL to fetch
 * @param options - Fetch options (same as standard fetch)
 * @param retryCount - Internal counter to prevent infinite retry loops
 * @returns Promise<Response>
 */
export const fetchWithAuth = async (
  url: string,
  options: RequestInit = {},
  retryCount: number = 0
): Promise<Response> => {
  const maxRetries = 1; // Only retry once after token refresh
  
  // Get current access token
  const accessToken = await AsyncStorage.getItem('accessToken');
  
  // Add authorization header if token exists
  const headers = new Headers(options.headers);
  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  
  // Merge headers with existing options
  const fetchOptions: RequestInit = {
    ...options,
    headers,
  };
  
  // Make the request
  let response = await fetch(url, fetchOptions);
  
  // If we get a 401 (Unauthorized), try to refresh the token
  if (response.status === 401 && retryCount < maxRetries) {
    const newAccessToken = await refreshAccessToken();
    
    if (newAccessToken) {
      // Retry the original request with the new token
      headers.set('Authorization', `Bearer ${newAccessToken}`);
      const retryOptions: RequestInit = {
        ...options,
        headers,
      };
      response = await fetch(url, retryOptions);
    } else {
      // Token refresh failed, return the original 401 response
      return response;
    }
  }
  
  return response;
};

