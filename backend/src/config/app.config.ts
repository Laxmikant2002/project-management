// Import the getEnv utility function from the utils directory
import { getEnv } from '../utils/get-env';

const toNumber = (value: string, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toBoolean = (value: string, fallback: boolean): boolean => {
  if (!value) return fallback;
  return value.toLowerCase() === 'true';
};

const toStringArray = (value: string): string[] => {
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
};

// Define the appConfig function which returns an object containing configuration values
const appConfig = () => ({
  // Get the NODE_ENV environment variable, default to 'development' if not set
  NODE_ENV: getEnv('NODE_ENV', 'development'),
  LOG_LEVEL: getEnv('LOG_LEVEL', 'info'),
  // Get the PORT environment variable, default to '5000' if not set
  PORT: toNumber(getEnv('PORT', '5000'), 5000),
  // Get the BASE_PATH environment variable, default to '/api' if not set
  BASE_PATH: getEnv('BASE_PATH', '/api'),
  // Get the MONGO_URI environment variable, default to an empty string if not set
  MONGO_URI: getEnv('MONGO_URI', ''),

  // Get the SESSION_SECRET environment variable
  JWT_SECRET: getEnv('JWT_SECRET'),
  // Get the JWT_EXPIRES_IN environment variable
  JWT_EXPIRES_IN: getEnv('JWT_EXPIRES_IN', '1d'),

  // Get the SESSION_SECRET environment variable
  SESSION_SECRET: getEnv('SESSION_SECRET'),
  // Get the SESSION_EXPIRES_IN environment variable
  SESSION_EXPIRES_IN: getEnv('SESSION_EXPIRES_IN'),

  // Get the GOOGLE_CLIENT_ID environment variable
  GOOGLE_CLIENT_ID: getEnv('GOOGLE_CLIENT_ID'),
  // Get the GOOGLE_CLIENT_SECRET environment variable
  GOOGLE_CLIENT_SECRET: getEnv('GOOGLE_CLIENT_SECRET'),
  // Get the GOOGLE_CALLBACK_URL environment variable
  GOOGLE_CALLBACK_URL: getEnv('GOOGLE_CALLBACK_URL'),

  // Get the FRONTEND_ORIGIN environment variable, default to 'localhost' if not set
  FRONTEND_ORIGIN: getEnv('FRONTEND_ORIGIN', 'localhost'),
  FRONTEND_ORIGINS: toStringArray(getEnv('FRONTEND_ORIGIN', 'http://localhost:3000')),
  // Get the FRONTEND_GOOGLE_CALLBACK_URL environment variable
  FRONTEND_GOOGLE_CALLBACK_URL: getEnv('FRONTEND_GOOGLE_CALLBACK_URL'),

  REQUEST_BODY_LIMIT: getEnv('REQUEST_BODY_LIMIT', '1mb'),
  RATE_LIMIT_WINDOW_MS: toNumber(getEnv('RATE_LIMIT_WINDOW_MS', '900000'), 900000),
  RATE_LIMIT_MAX_REQUESTS: toNumber(getEnv('RATE_LIMIT_MAX_REQUESTS', '300'), 300),
  TRUST_PROXY: toBoolean(getEnv('TRUST_PROXY', 'false'), false),

  // Conservative defaults for long-running API servers; tune based on traffic metrics.
  MONGO_MAX_POOL_SIZE: toNumber(getEnv('MONGO_MAX_POOL_SIZE', '50'), 50),
  MONGO_MIN_POOL_SIZE: toNumber(getEnv('MONGO_MIN_POOL_SIZE', '5'), 5),
  MONGO_MAX_IDLE_TIME_MS: toNumber(getEnv('MONGO_MAX_IDLE_TIME_MS', '600000'), 600000),
  MONGO_CONNECT_TIMEOUT_MS: toNumber(getEnv('MONGO_CONNECT_TIMEOUT_MS', '10000'), 10000),
  MONGO_SOCKET_TIMEOUT_MS: toNumber(getEnv('MONGO_SOCKET_TIMEOUT_MS', '30000'), 30000),
  MONGO_SERVER_SELECTION_TIMEOUT_MS: toNumber(
    getEnv('MONGO_SERVER_SELECTION_TIMEOUT_MS', '5000'),
    5000
  ),
});

// Export the configuration object by calling the appConfig function
export const config = appConfig();

