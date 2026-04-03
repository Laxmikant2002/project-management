// Import environment variables from .env file
import 'dotenv/config';
// Import express and related types for building the server
import express, { Request, Response } from 'express';
// Import CORS middleware for handling cross-origin requests
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
// Import application configuration
import { config } from './config/app.config';
// Import database connection function
import connectDatabase, { isDatabaseReady } from './config/database.config';
// Import custom error handler middleware
import { errorHandler } from './middlewares/errorHandler.middleware';
// Import HTTP status codes
import { HTTPSTATUS } from './config/http.config';
// Import async handler middleware for handling async errors
import { asyncHandler } from './middlewares/asyncHandler.middleware';
// Import Passport.js configuration for authentication
import './config/passport.config';
// Import Passport.js for authentication
import passport from 'passport';
// Import authentication routes
import authRoutes from './routes/auth.route';
// Import user-related routes
import userRoutes from './routes/user.routes';
// Import workspace-related routes
import workspaceRoutes from './routes/workspace.route';
// Import member-related routes
import memberRoutes from './routes/member.routes';
// Import project-related routes
import projectRoutes from './routes/project.routes';
// Import task-related routes
import taskRoutes from './routes/task.route';
import { passportAuthenticationJWT } from './config/passport.config';
import mongoose from 'mongoose';
import requestLogger from './middlewares/requestLogger.middleware';
import { logger } from './utils/logger';
import appointmentRoutes from './routes/appointment.route';

// Initialize the Express application
const app = express();
// Define the base path for API routes
const BASE_PATH = config.BASE_PATH;

// Reverse proxies (Nginx/Load Balancer) must be trusted for secure cookies/IP rate limiting.
if (config.TRUST_PROXY) {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');

app.use(helmet());
app.use(requestLogger);

const apiRateLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(BASE_PATH, apiRateLimiter);

// Middleware to parse incoming JSON requests
app.use(express.json({ limit: config.REQUEST_BODY_LIMIT }));
// Middleware to parse URL-encoded data
app.use(express.urlencoded({ extended: true, limit: config.REQUEST_BODY_LIMIT }));
// Middleware to configure session management
// app.use( <--
//   session({
//     name: 'session', // Name of the session cookie
//     keys: [config.SESSION_SECRET], // Secret key for encrypting the session
//     maxAge: 24 * 60 * 60 * 1000, // Session expiration time (24 hours)
//     secure: config.NODE_ENV === 'production', // Use secure cookies in production
//     httpOnly: true, // Prevent client-side JavaScript from accessing the cookie
//     sameSite: 'lax', // Restrict cross-site cookie usage
//   })
// );

// Initialize Passport.js for authentication
app.use(passport.initialize());
// Enable persistent login sessions with Passport.js
// app.use(passport.session()); <--

// Enable CORS with specific configuration
app.use(
  cors({
    origin: config.FRONTEND_ORIGINS, // Allow requests from approved frontend origins
    credentials: true, // Allow credentials (cookies, authorization headers, etc.)
  })
);

// Define a test route for the root path
app.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    return res.status(HTTPSTATUS.OK).json({ message: 'Backend Running' });
  })
);

app.get(
  '/livez',
  asyncHandler(async (req: Request, res: Response) => {
    return res.status(HTTPSTATUS.OK).json({ status: 'ok' });
  })
);

app.get(
  `${BASE_PATH}/livez`,
  asyncHandler(async (req: Request, res: Response) => {
    return res.status(HTTPSTATUS.OK).json({ status: 'ok' });
  })
);

app.get(
  '/readyz',
  asyncHandler(async (req: Request, res: Response) => {
    const dbReady = await isDatabaseReady();

    return res.status(dbReady ? HTTPSTATUS.OK : HTTPSTATUS.SERVICE_UNAVAILABLE).json({
      status: dbReady ? 'ready' : 'not_ready',
      checks: {
        database: dbReady ? 'up' : 'down',
      },
    });
  })
);

app.get(
  `${BASE_PATH}/readyz`,
  asyncHandler(async (req: Request, res: Response) => {
    const dbReady = await isDatabaseReady();

    return res.status(dbReady ? HTTPSTATUS.OK : HTTPSTATUS.SERVICE_UNAVAILABLE).json({
      status: dbReady ? 'ready' : 'not_ready',
      checks: {
        database: dbReady ? 'up' : 'down',
      },
    });
  })
);

// Backward-compatible health aliases.
app.get('/health', (req: Request, res: Response) => {
  return res.redirect(HTTPSTATUS.MOVED_PERMANENTLY, '/livez');
});

app.get(`${BASE_PATH}/health`, (req: Request, res: Response) => {
  return res.redirect(HTTPSTATUS.MOVED_PERMANENTLY, `${BASE_PATH}/livez`);
});

//passport session
// Mount authentication routes at /auth
// app.use(`${BASE_PATH}/auth`, authRoutes);
// // Mount user-related routes at /user, protected by authentication middleware
// app.use(`${BASE_PATH}/user`, isAuthenticated, userRoutes);
// // Mount workspace-related routes at /workspace, protected by authentication middleware
// app.use(`${BASE_PATH}/workspace`, isAuthenticated, workspaceRoutes);
// // Mount member-related routes at /member, protected by authentication middleware
// app.use(`${BASE_PATH}/member`, isAuthenticated, memberRoutes);
// // Mount project-related routes at /project, protected by authentication middleware
// app.use(`${BASE_PATH}/project`, isAuthenticated, projectRoutes);
// // Mount task-related routes at /task, protected by authentication middleware
// app.use(`${BASE_PATH}/task`, isAuthenticated, taskRoutes);

//JWT session
// Mount authentication routes at /auth
app.use(`${BASE_PATH}/auth`, authRoutes);
// Mount user-related routes at /user, protected by authentication middleware
app.use(`${BASE_PATH}/user`, passportAuthenticationJWT, userRoutes);
// Mount workspace-related routes at /workspace, protected by authentication middleware
app.use(`${BASE_PATH}/workspace`, passportAuthenticationJWT, workspaceRoutes);
// Mount member-related routes at /member, protected by authentication middleware
app.use(`${BASE_PATH}/member`, passportAuthenticationJWT, memberRoutes);
// Mount project-related routes at /project, protected by authentication middleware
app.use(`${BASE_PATH}/project`, passportAuthenticationJWT, projectRoutes);
// Mount task-related routes at /task, protected by authentication middleware
app.use(`${BASE_PATH}/task`, passportAuthenticationJWT, taskRoutes);
// Mount appointment-related routes at /appointment, protected by authentication middleware
app.use(`${BASE_PATH}/appointment`, passportAuthenticationJWT, appointmentRoutes);

// Use the custom error handler middleware for handling errors
app.use(errorHandler);

const startServer = async () => {
  await connectDatabase();

  const server = app.listen(config.PORT, () => {
    logger.info(
      { port: config.PORT, env: config.NODE_ENV },
      'Server listening'
    );
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutdown signal received');

    server.close(async () => {
      try {
        await mongoose.connection.close();
        logger.info('Mongo connection closed');
      } finally {
        process.exit(0);
      }
    });

    setTimeout(() => {
      process.exit(1);
    }, 10000);
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });

  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
};

void startServer().catch((error) => {
  logger.error({ err: error }, 'Failed to start server');
  process.exit(1);
});

