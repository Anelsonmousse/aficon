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
  
  // User endpoints
  PROFILE: '/profile',
  UPDATE_PROFILE: '/profile/update',
  UPLOAD_AVATAR: '/profile/avatar',
  
  // Add more endpoints as needed
} as const;

