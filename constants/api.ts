/**
 * API Configuration
 * Base URL for all API endpoints
 */
export const API_BASE_URL = 'https://africon-service-68407376296.africa-south1.run.app/auth-api';

/**
 * Helper function to build full API endpoint URL
 * @param endpoint - The endpoint path (e.g., '/login', '/register')
 * @returns Full URL string
 */
export const buildApiUrl = (endpoint: string): string => {
  // Remove leading slash if present to avoid double slashes
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  return `${API_BASE_URL}/${cleanEndpoint}`;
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

