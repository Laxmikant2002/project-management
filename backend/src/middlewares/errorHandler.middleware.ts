import { ErrorRequestHandler, Response } from 'express';
import { HTTPSTATUS } from '../config/http.config';
import { AppError } from '../utils/appError';
import { ZodError } from 'zod';
import { ErrorCodeEnum } from '../enums/error-code.enum';
import { logger } from '../utils/logger';

const formatZodError = (res: Response, error: ZodError) => {
  const errors = error?.issues?.map((err) => ({
    field: err.path.join('.'),
    message: err.message,
  }));
  return res.status(HTTPSTATUS.BAD_REQUEST).json({
    message: 'Validation failed',
    errors: errors,
    errorCode: ErrorCodeEnum.VALIDATION_ERROR,
  });
};

export const errorHandler: ErrorRequestHandler = (error, req, res, next): any => {
  const requestLogger = req.log || logger;
  requestLogger.error(
    {
      err: error,
      path: req.path,
      method: req.method,
      requestId: req.id,
    },
    'Unhandled request error'
  );

  if (error instanceof SyntaxError) {
    return res.status(HTTPSTATUS.BAD_REQUEST).json({
      message: 'Invalid JSON format. Please check you request body.',
    });
  }

  if (error instanceof ZodError) {
    return formatZodError(res, error);
  }
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      message: error.message,
      errorCode: error.errorCode,
    });
  }

  return res.status(HTTPSTATUS.INTERNAL_SERVER_ERROR).json({
    message: 'Internal server error',
    ...(process.env.NODE_ENV !== 'production' && {
      error: error?.message || 'Unknown error occurred',
    }),
  });
};

