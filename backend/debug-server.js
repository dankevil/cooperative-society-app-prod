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
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
    success: false,
    timestamp: new Date().toISOString()
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

app.use('/api/', limiter);

// CORS configuration
const corsOptions = {
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
  optionsSuccessStatus: 200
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
    const [rows] = await db.execute('SELECT 1 as test');
    res.json({ 
      status: 'healthy', 
      database: 'connected',
      timestamp: new Date().toISOString()
    });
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

// Test route loading one by one
console.log('Loading routes one by one...');

try {
  console.log('Loading auth routes...');
  const authRoutes = require('./routes/auth');
  app.use('/api/v1/auth', authRoutes);
  console.log('✓ Auth routes loaded');
} catch (error) {
  console.error('✗ Auth routes failed:', error.message);
}

try {
  console.log('Loading dashboard routes...');
  const dashboardRoutes = require('./routes/dashboard');
  app.use('/api/v1/dashboard', authMiddleware.authMiddleware, dashboardRoutes);
  console.log('✓ Dashboard routes loaded');
} catch (error) {
  console.error('✗ Dashboard routes failed:', error.message);
}

try {
  console.log('Loading member routes...');
  const memberRoutes = require('./routes/members');
  app.use('/api/v1/members', authMiddleware.authMiddleware, memberRoutes);
  console.log('✓ Member routes loaded');
} catch (error) {
  console.error('✗ Member routes failed:', error.message);
}

try {
  console.log('Loading account routes...');
  const accountRoutes = require('./routes/accounts');
  app.use('/api/v1/accounts', authMiddleware.authMiddleware, accountRoutes);
  console.log('✓ Account routes loaded');
} catch (error) {
  console.error('✗ Account routes failed:', error.message);
}

try {
  console.log('Loading loan routes...');
  const loanRoutes = require('./routes/loans');
  app.use('/api/v1/loans', authMiddleware.authMiddleware, loanRoutes);
  console.log('✓ Loan routes loaded');
} catch (error) {
  console.error('✗ Loan routes failed:', error.message);
}

try {
  console.log('Loading transaction routes...');
  const transactionRoutes = require('./routes/transactions');
  app.use('/api/v1/transactions', authMiddleware.authMiddleware, transactionRoutes);
  console.log('✓ Transaction routes loaded');
} catch (error) {
  console.error('✗ Transaction routes failed:', error.message);
}

try {
  console.log('Loading payment routes...');
  const paymentRoutes = require('./routes/payments');
  app.use('/api/v1/payments', authMiddleware.authMiddleware, paymentRoutes);
  console.log('✓ Payment routes loaded');
} catch (error) {
  console.error('✗ Payment routes failed:', error.message);
}

try {
  console.log('Loading report routes...');
  const reportRoutes = require('./routes/reports');
  app.use('/api/v1/reports', authMiddleware.authMiddleware, reportRoutes);
  console.log('✓ Report routes loaded');
} catch (error) {
  console.error('✗ Report routes failed:', error.message);
}

try {
  console.log('Loading expense routes...');
  const expenseRoutes = require('./routes/expenses');
  app.use('/api/v1/expenses', authMiddleware.authMiddleware, expenseRoutes);
  console.log('✓ Expense routes loaded');
} catch (error) {
  console.error('✗ Expense routes failed:', error.message);
}

try {
  console.log('Loading invoice routes...');
  const invoiceRoutes = require('./routes/invoices');
  app.use('/api/v1/invoices', authMiddleware.authMiddleware, invoiceRoutes);
  console.log('✓ Invoice routes loaded');
} catch (error) {
  console.error('✗ Invoice routes failed:', error.message);
}

try {
  console.log('Loading file routes...');
  const fileRoutes = require('./routes/files');
  app.use('/api/v1/files', authMiddleware.authMiddleware, fileRoutes);
  console.log('✓ File routes loaded');
} catch (error) {
  console.error('✗ File routes failed:', error.message);
}

try {
  console.log('Loading settings routes...');
  const settingsRoutes = require('./routes/settings');
  app.use('/api/v1/settings', authMiddleware.authMiddleware, settingsRoutes);
  console.log('✓ Settings routes loaded');
} catch (error) {
  console.error('✗ Settings routes failed:', error.message);
}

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
  if (db && db.end) {
    db.end(() => {
      logger.info('Database connection closed.');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server
logger.info(`Starting debug server on port ${PORT}...`);
const server = app.listen(PORT, () => {
  logger.info(`Debug server is running on port ${PORT} in ${process.env.NODE_ENV} mode`);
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
