const winston = require('winston');
const path = require('path');

// Define log levels
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Define colors for each level
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
};

// Configure colors
winston.addColors(colors);

// Create log format
const format = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  winston.format.colorize({ all: true }),
  winston.format.printf((info) => `${info.timestamp} ${info.level}: ${info.message}`)
);

// Create console format for development
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.colorize({ all: true }),
  winston.format.printf((info) => `${info.timestamp} [${info.level}]: ${info.message}`)
);

// Create file format for production
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Define transports
const transports = [];

// Console transport (always enabled)
transports.push(
  new winston.transports.Console({
    format: process.env.NODE_ENV === 'development' ? consoleFormat : format,
    level: process.env.LOG_LEVEL || 'info'
  })
);

// File transports (for production and development)
if (process.env.NODE_ENV !== 'test') {
  // Error log file
  transports.push(
    new winston.transports.File({
      filename: path.join(__dirname, '../logs/error.log'),
      level: 'error',
      format: fileFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );

  // Combined log file
  transports.push(
    new winston.transports.File({
      filename: path.join(__dirname, '../logs/combined.log'),
      format: fileFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );

  // HTTP access log file
  transports.push(
    new winston.transports.File({
      filename: path.join(__dirname, '../logs/access.log'),
      level: 'http',
      format: fileFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );
}

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  levels,
  format,
  transports,
  exitOnError: false,
});

// Add custom logging methods for database operations
logger.database = {
  query: (query, params = []) => {
    logger.debug('Database Query:', {
      query: query.substring(0, 200) + (query.length > 200 ? '...' : ''),
      params: params.length > 0 ? params : 'none'
    });
  },
  
  error: (operation, error, context = {}) => {
    logger.error('Database Error:', {
      operation,
      error: error.message,
      stack: error.stack,
      ...context
    });
  },
  
  transaction: (operation, queries) => {
    logger.debug('Database Transaction:', {
      operation,
      queryCount: queries.length
    });
  }
};

// Add custom logging methods for API operations
logger.api = {
  request: (method, url, userId, ip) => {
    logger.http('API Request:', {
      method,
      url,
      userId,
      ip,
      timestamp: new Date().toISOString()
    });
  },
  
  response: (method, url, statusCode, responseTime, userId) => {
    logger.http('API Response:', {
      method,
      url,
      statusCode,
      responseTime: `${responseTime}ms`,
      userId,
      timestamp: new Date().toISOString()
    });
  },
  
  error: (method, url, error, userId, ip) => {
    logger.error('API Error:', {
      method,
      url,
      error: error.message,
      stack: error.stack,
      userId,
      ip,
      timestamp: new Date().toISOString()
    });
  }
};

// Add custom logging methods for authentication
logger.auth = {
  login: (username, success, ip, userAgent) => {
    logger.info('Authentication Attempt:', {
      username,
      success,
      ip,
      userAgent,
      timestamp: new Date().toISOString()
    });
  },
  
  logout: (userId, ip) => {
    logger.info('User Logout:', {
      userId,
      ip,
      timestamp: new Date().toISOString()
    });
  },
  
  tokenRefresh: (userId, success, ip) => {
    logger.info('Token Refresh:', {
      userId,
      success,
      ip,
      timestamp: new Date().toISOString()
    });
  },
  
  sessionExpired: (userId, ip) => {
    logger.warn('Session Expired:', {
      userId,
      ip,
      timestamp: new Date().toISOString()
    });
  }
};

// Add custom logging methods for business operations
logger.business = {
  accountCreated: (accountNumber, customerName, userId) => {
    logger.info('Account Created:', {
      accountNumber,
      customerName,
      createdBy: userId,
      timestamp: new Date().toISOString()
    });
  },
  
  loanApplication: (applicationId, amount, customerName, userId) => {
    logger.info('Loan Application Submitted:', {
      applicationId,
      amount,
      customerName,
      submittedBy: userId,
      timestamp: new Date().toISOString()
    });
  },
  
  loanApproval: (loanId, amount, customerName, approvedBy) => {
    logger.info('Loan Approved:', {
      loanId,
      amount,
      customerName,
      approvedBy,
      timestamp: new Date().toISOString()
    });
  },
  
  paymentSubmission: (paymentId, amount, customerName, type) => {
    logger.info('Payment Submitted:', {
      paymentId,
      amount,
      customerName,
      type,
      timestamp: new Date().toISOString()
    });
  },
  
  paymentVerification: (paymentId, amount, status, verifiedBy) => {
    logger.info('Payment Verified:', {
      paymentId,
      amount,
      status,
      verifiedBy,
      timestamp: new Date().toISOString()
    });
  },
  
  transaction: (transactionId, type, amount, customerName, userId) => {
    logger.info('Transaction Processed:', {
      transactionId,
      type,
      amount,
      customerName,
      processedBy: userId,
      timestamp: new Date().toISOString()
    });
  }
};

// Add custom logging methods for system operations
logger.system = {
  backup: (backupPath, success, error = null) => {
    if (success) {
      logger.info('Database Backup Created:', {
        backupPath,
        timestamp: new Date().toISOString()
      });
    } else {
      logger.error('Database Backup Failed:', {
        error: error?.message || 'Unknown error',
        timestamp: new Date().toISOString()
      });
    }
  },
  
  startup: (port, environment) => {
    logger.info('System Startup:', {
      port,
      environment,
      version: require('../package.json').version,
      timestamp: new Date().toISOString()
    });
  },
  
  shutdown: (reason) => {
    logger.info('System Shutdown:', {
      reason,
      timestamp: new Date().toISOString()
    });
  },
  
  healthCheck: (component, status, details = {}) => {
    logger.debug('Health Check:', {
      component,
      status,
      ...details,
      timestamp: new Date().toISOString()
    });
  }
};

// Create stream for Morgan HTTP logging
logger.stream = {
  write: (message) => {
    logger.http(message.trim());
  },
};

// Handle uncaught exceptions and unhandled rejections
if (process.env.NODE_ENV !== 'test') {
  logger.exceptions.handle(
    new winston.transports.File({
      filename: path.join(__dirname, '../logs/exceptions.log'),
      format: fileFormat
    })
  );

  logger.rejections.handle(
    new winston.transports.File({
      filename: path.join(__dirname, '../logs/rejections.log'),
      format: fileFormat
    })
  );
}

module.exports = logger;
