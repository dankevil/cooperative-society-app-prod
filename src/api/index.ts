// API Export Index
// Central export point for all API functionality

export * from './types';
export * from './routes';
export * from './service';

// Re-export commonly used items
export { apiClient } from './service';
export { API_ROUTES, API_ENDPOINTS, buildUrl, replaceUrlParams } from './routes';

// API Configuration
export const API_CONFIG = {
  baseURL: process.env.NODE_ENV === 'production' 
    ? 'https://api.yoursociety.com/v1' 
    : 'http://localhost:3001/api/v1',
  timeout: 30000,
  retries: 3
};
