import mongoose from 'mongoose'; // Import mongoose library
import { config } from './app.config'; // Import configuration from app.config
import { logger } from '../utils/logger';

const connectDatabase = async () => {
  // Define an asynchronous function to connect to the database
  try {
    await mongoose.connect(config.MONGO_URI, {
      maxPoolSize: config.MONGO_MAX_POOL_SIZE,
      minPoolSize: config.MONGO_MIN_POOL_SIZE,
      maxIdleTimeMS: config.MONGO_MAX_IDLE_TIME_MS,
      connectTimeoutMS: config.MONGO_CONNECT_TIMEOUT_MS,
      socketTimeoutMS: config.MONGO_SOCKET_TIMEOUT_MS,
      serverSelectionTimeoutMS: config.MONGO_SERVER_SELECTION_TIMEOUT_MS,
    }); // Attempt to connect to the MongoDB database using the URI from the config

    logger.info('Connected to Mongo Database'); // Log success message if connection is successful
  } catch (error) {
    logger.error({ err: error }, 'Error connecting to Mongo database');
    process.exit(1); // Exit the process with a failure code
  }
};

export const isDatabaseReady = async (): Promise<boolean> => {
  try {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      return false;
    }

    await mongoose.connection.db.admin().ping();
    return true;
  } catch {
    return false;
  }
};

export default connectDatabase; // Export the connectDatabase function as the default export
