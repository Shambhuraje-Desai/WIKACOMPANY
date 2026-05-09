// 1. Get the URL from .env
// CHANGE: We set the fallback to '/api' instead of localhost.
// This ensures that even if .env fails, the app tries to connect to the correct server.
const ENV_URL = import.meta.env.VITE_API_URL || '/api';

// 2. API_BASE_URL: Always ensure it includes /api
// (This logic remains the same and works perfectly with relative paths)
export const API_BASE_URL = ENV_URL.endsWith('/api') ? ENV_URL : `${ENV_URL}/api`;

// 3. IMAGE_BASE_URL: We need the ROOT domain for images (Remove /api)
// (This logic is also fine. If API is '/api', this becomes an empty string, which correctly points to root)
export const IMAGE_BASE_URL = API_BASE_URL.replace('/api', '');