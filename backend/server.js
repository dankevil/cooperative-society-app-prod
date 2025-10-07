const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const fileUpload = require('express-fileupload');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Import utilities
const logger = require('./utils/logger');
const db = require('./config/database');
const { errorHandler, notFound } = require('./middleware/errorMiddleware');
const authMiddleware = require('./middleware/authMiddleware');

// Import routes
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const memberRoutes = require('./routes/members');
const accountRoutes = require('./routes/accounts');
const loanRoutes = require('./routes/loans');
const transactionRoutes = require('./routes/transactions');
const paymentRoutes = require('./routes/payments');
const reportRoutes = require('./routes/reports');
const expenseRoutes = require('./routes/expenses');
const duesRoutes = require('./routes/dues');
const invoiceRoutes = require('./routes/invoices');
const fileRoutes = require('./routes/files');
const settingsRoutes = require('./routes/settings');

const app = express();
const PORT = process.env.PORT || 3001;

// Ensure required directories exist
const uploadDir = path.join(__dirname, process.env.UPLOAD_DIR || 'uploads');
const backupDir = path.join(__dirname, process.env.BACKUP_DIR || 'backups');
const logDir = path.join(__dirname, 'logs');

[uploadDir, backupDir, logDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    logger.info(`Created directory: ${dir}`);
  }
});

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 1000, // limit each IP to 1000 requests per windowMs (increased for development)
  message: {
    error: 'Too many requests from this IP, please try again later.',
    success: false,
    timestamp: new Date().toISOString()
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skip: (req) => {
    // Skip rate limiting for health checks and CORS preflight requests
    return req.method === 'OPTIONS' || req.path === '/health';
  }
});

app.use('/api/', limiter);

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      'http://localhost:8080',
      'http://localhost:8081', 
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:8181',
      'http://127.0.0.1:8080',
      'http://127.0.0.1:3000'
    ];
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.log('CORS blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin']
};
app.use(cors(corsOptions));

// Body parsing middleware
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// File upload middleware
app.use(fileUpload({
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 }, // 10MB
  useTempFiles: true,
  tempFileDir: path.join(__dirname, 'temp'),
  createParentPath: true
}));

// Logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', {
    stream: {
      write: (message) => logger.info(message.trim())
    }
  }));
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: require('./package.json').version
  });
});

// Database health check
app.get('/health/database', async (req, res) => {
  try {
    // Check if MongoDB connection is ready
    if (db.connection.readyState === 1) {
      res.json({ 
        status: 'healthy', 
        database: 'connected',
        timestamp: new Date().toISOString()
      });
    } else {
      throw new Error('MongoDB connection not ready');
    }
  } catch (error) {
    logger.error('Database health check failed:', error);
    res.status(503).json({ 
      status: 'unhealthy', 
      database: 'disconnected',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/dashboard', authMiddleware.authMiddleware, dashboardRoutes);
app.use('/api/v1/members', authMiddleware.authMiddleware, memberRoutes);
app.use('/api/v1/accounts', authMiddleware.authMiddleware, accountRoutes);
app.use('/api/v1/loans', authMiddleware.authMiddleware, loanRoutes);
app.use('/api/v1/transactions', authMiddleware.authMiddleware, transactionRoutes);
app.use('/api/v1/payments', authMiddleware.authMiddleware, paymentRoutes);
app.use('/api/v1/reports', authMiddleware.authMiddleware, reportRoutes);
app.use('/api/v1/expenses', authMiddleware.authMiddleware, expenseRoutes);
app.use('/api/v1/dues', authMiddleware.authMiddleware, duesRoutes);
app.use('/api/v1/invoices', authMiddleware.authMiddleware, invoiceRoutes);
app.use('/api/v1/files', authMiddleware.authMiddleware, fileRoutes);
app.use('/api/v1/settings', authMiddleware.authMiddleware, settingsRoutes);

// Serve uploaded files (with authentication)
app.use('/uploads', authMiddleware.authMiddleware, express.static(uploadDir));

// API documentation endpoint
app.get('/api/v1/docs', (req, res) => {
  res.json({
    message: 'Cooperative Society Management API',
    version: '1.0.0',
    endpoints: [
      'POST /api/v1/auth/login',
      'POST /api/v1/auth/logout',
      'POST /api/v1/auth/refresh',
      'GET /api/v1/dashboard/stats',
      'GET /api/v1/members',
      'POST /api/v1/members',
      'GET /api/v1/accounts',
      'POST /api/v1/accounts',
      'GET /api/v1/loans/applications',
      'POST /api/v1/loans/applications',
      'GET /api/v1/transactions',
      'POST /api/v1/transactions',
      'GET /api/v1/payments/submissions',
      'POST /api/v1/payments/submissions',
      'GET /api/v1/reports/financial',
      'GET /api/v1/expenses',
      'POST /api/v1/expenses',
      'GET /api/v1/invoices',
      'POST /api/v1/invoices',
      'POST /api/v1/files/upload',
      'GET /api/v1/settings'
    ],
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

// Graceful shutdown
const gracefulShutdown = (signal) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  
  // Close database connections
  if (db && db.disconnect) {
    db.disconnect().then(() => {
      logger.info('MongoDB connection closed.');
      process.exit(0);
    }).catch((error) => {
      logger.error('Error closing MongoDB connection:', error);
      process.exit(1);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server
logger.info(`Starting server on port ${PORT}...`);
const server = app.listen(PORT, () => {
  logger.info(`Server is running on port ${PORT} in ${process.env.NODE_ENV} mode`);
  logger.info(`Health check available at http://localhost:${PORT}/health`);
  logger.info(`API documentation available at http://localhost:${PORT}/api/v1/docs`);
});

server.on('error', (error) => {
  logger.error('Server error:', error);
});

server.on('listening', () => {
  logger.info(`Server successfully listening on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  logger.error('Unhandled Promise Rejection:', err);
  // Close server & exit process
  server.close(() => {
    process.exit(1);
  });
});

module.exports = app;
