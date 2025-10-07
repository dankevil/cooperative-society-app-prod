const logger = require('../utils/logger');

// Custom error class for API errors
class ApiError extends Error {
  constructor(message, statusCode = 500, code = null, details = null) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true; // Distinguishes operational errors from programming errors
    
    Error.captureStackTrace(this, this.constructor);
  }
}

// Not found middleware (404 handler)
const notFound = (req, res, next) => {
  const error = new ApiError(
    `Resource not found - ${req.method} ${req.originalUrl}`,
    404,
    'NOT_FOUND'
  );
  
  logger.api.error(req.method, req.originalUrl, error, req.user?.id, req.ip);
  next(error);
};

// Main error handling middleware
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error details
  logger.api.error(
    req.method, 
    req.originalUrl, 
    error, 
    req.user?.id, 
    req.ip
  );

  // Default error response
  let response = {
    success: false,
    error: 'Internal Server Error',
    timestamp: new Date().toISOString()
  };

  // Handle specific error types
  if (err instanceof ApiError) {
    // Custom API errors
    response.error = err.message;
    response.code = err.code;
    if (process.env.NODE_ENV === 'development' && err.details) {
      response.details = err.details;
    }
    return res.status(err.statusCode).json(response);
  }

  // MySQL/Database errors
  if (err.code && typeof err.code === 'string' && err.code.startsWith('ER_')) {
    response = handleDatabaseError(err);
  }
  
  // JWT errors
  else if (err.name === 'JsonWebTokenError') {
    response.error = 'Invalid token';
    response.code = 'INVALID_TOKEN';
    return res.status(401).json(response);
  }
  
  else if (err.name === 'TokenExpiredError') {
    response.error = 'Token expired';
    response.code = 'TOKEN_EXPIRED';
    return res.status(401).json(response);
  }

  // Validation errors (express-validator)
  else if (err.name === 'ValidationError' || (err.array && typeof err.array === 'function')) {
    response = handleValidationError(err);
    return res.status(400).json(response);
  }

  // Multer/File upload errors
  else if (err.code === 'LIMIT_FILE_SIZE') {
    response.error = 'File size too large';
    response.code = 'FILE_SIZE_LIMIT';
    response.details = { maxSize: '10MB' };
    return res.status(400).json(response);
  }

  else if (err.code === 'LIMIT_FILE_COUNT') {
    response.error = 'Too many files uploaded';
    response.code = 'FILE_COUNT_LIMIT';
    return res.status(400).json(response);
  }

  // Cast errors (invalid ObjectId, etc.)
  else if (err.name === 'CastError') {
    response.error = 'Invalid resource ID';
    response.code = 'INVALID_ID';
    return res.status(400).json(response);
  }

  // Syntax errors in JSON
  else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    response.error = 'Invalid JSON format';
    response.code = 'INVALID_JSON';
    return res.status(400).json(response);
  }

  // Rate limiting errors
  else if (err.status === 429) {
    response.error = 'Too many requests, please try again later';
    response.code = 'RATE_LIMIT_EXCEEDED';
    return res.status(429).json(response);
  }

  // CORS errors
  else if (err.message && err.message.includes('CORS')) {
    response.error = 'CORS policy violation';
    response.code = 'CORS_ERROR';
    return res.status(403).json(response);
  }

  // File system errors
  else if (err.code === 'ENOENT') {
    response.error = 'File not found';
    response.code = 'FILE_NOT_FOUND';
    return res.status(404).json(response);
  }

  else if (err.code === 'EACCES') {
    response.error = 'Permission denied';
    response.code = 'PERMISSION_DENIED';
    return res.status(403).json(response);
  }

  // Network/Connection errors
  else if (err.code === 'ECONNREFUSED') {
    response.error = 'Connection refused';
    response.code = 'CONNECTION_ERROR';
    return res.status(503).json(response);
  }

  else if (err.code === 'ETIMEDOUT') {
    response.error = 'Request timeout';
    response.code = 'TIMEOUT';
    return res.status(408).json(response);
  }

  // Include stack trace in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
    response.details = {
      name: err.name,
      code: err.code,
      errno: err.errno,
      syscall: err.syscall
    };
  }

  // Default to 500 for unknown errors
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json(response);
};

// Handle MySQL/Database specific errors
const handleDatabaseError = (err) => {
  let response = {
    success: false,
    timestamp: new Date().toISOString()
  };

  switch (err.code) {
    case 'ER_DUP_ENTRY':
      response.error = 'Duplicate entry. This record already exists.';
      response.code = 'DUPLICATE_ENTRY';
      
      // Extract field name from error message if possible
      const duplicateMatch = err.message.match(/for key '(.+?)'/);
      if (duplicateMatch) {
        response.details = { field: duplicateMatch[1] };
      }
      break;

    case 'ER_NO_REFERENCED_ROW_2':
      response.error = 'Referenced record does not exist.';
      response.code = 'FOREIGN_KEY_CONSTRAINT';
      break;

    case 'ER_ROW_IS_REFERENCED_2':
      response.error = 'Cannot delete record. It is referenced by other records.';
      response.code = 'FOREIGN_KEY_REFERENCE';
      break;

    case 'ER_BAD_NULL_ERROR':
      response.error = 'Required field cannot be null.';
      response.code = 'NULL_CONSTRAINT';
      
      // Extract field name from error message
      const nullMatch = err.message.match(/Column '(.+?)'/);
      if (nullMatch) {
        response.details = { field: nullMatch[1] };
      }
      break;

    case 'ER_DATA_TOO_LONG':
      response.error = 'Data too long for field.';
      response.code = 'DATA_TOO_LONG';
      
      // Extract field name from error message
      const lengthMatch = err.message.match(/for column '(.+?)'/);
      if (lengthMatch) {
        response.details = { field: lengthMatch[1] };
      }
      break;

    case 'ER_ACCESS_DENIED_ERROR':
      response.error = 'Database access denied.';
      response.code = 'DB_ACCESS_DENIED';
      break;

    case 'ER_BAD_DB_ERROR':
      response.error = 'Database does not exist.';
      response.code = 'DB_NOT_FOUND';
      break;

    case 'ER_CON_COUNT_ERROR':
      response.error = 'Too many database connections.';
      response.code = 'DB_CONNECTION_LIMIT';
      break;

    case 'ER_LOCK_WAIT_TIMEOUT':
      response.error = 'Database lock timeout.';
      response.code = 'DB_LOCK_TIMEOUT';
      break;

    case 'ER_LOCK_DEADLOCK':
      response.error = 'Database deadlock detected.';
      response.code = 'DB_DEADLOCK';
      break;

    default:
      response.error = 'Database operation failed.';
      response.code = 'DATABASE_ERROR';
      
      if (process.env.NODE_ENV === 'development') {
        response.details = {
          code: err.code,
          errno: err.errno,
          sqlMessage: err.sqlMessage
        };
      }
  }

  return response;
};

// Handle validation errors
const handleValidationError = (err) => {
  let response = {
    success: false,
    error: 'Validation failed',
    code: 'VALIDATION_ERROR',
    timestamp: new Date().toISOString()
  };

  // Handle express-validator errors
  if (err.array && typeof err.array === 'function') {
    const errors = err.array();
    response.details = {
      errors: errors.map(error => ({
        field: error.param || error.path,
        message: error.msg,
        value: error.value,
        location: error.location
      }))
    };
    
    // Use first error message as main error
    if (errors.length > 0) {
      response.error = errors[0].msg;
    }
  }
  
  // Handle Mongoose-style validation errors
  else if (err.errors) {
    const errors = Object.values(err.errors);
    response.details = {
      errors: errors.map(error => ({
        field: error.path,
        message: error.message,
        value: error.value,
        kind: error.kind
      }))
    };
    
    if (errors.length > 0) {
      response.error = errors[0].message;
    }
  }

  return response;
};

// Async error handler wrapper
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Create standardized API responses
const createResponse = {
  success: (data, message = 'Success', statusCode = 200) => {
    return {
      success: true,
      data,
      message,
      timestamp: new Date().toISOString()
    };
  },

  error: (message, statusCode = 500, code = null, details = null) => {
    throw new ApiError(message, statusCode, code, details);
  },

  paginated: (data, pagination, message = 'Success') => {
    return {
      success: true,
      data,
      pagination,
      message,
      timestamp: new Date().toISOString()
    };
  }
};

// Error reporting for monitoring/alerting
const reportError = (error, context = {}) => {
  // In production, this could send to error tracking services like Sentry
  if (process.env.NODE_ENV === 'production') {
    logger.error('Error reported to monitoring service:', {
      error: error.message,
      stack: error.stack,
      context,
      timestamp: new Date().toISOString()
    });
  }
};

module.exports = {
  ApiError,
  notFound,
  errorHandler,
  asyncHandler,
  createResponse,
  reportError,
  handleDatabaseError,
  handleValidationError
};
