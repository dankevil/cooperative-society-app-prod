const mongoose = require('mongoose');
const logger = require('../utils/logger');

// MongoDB configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 27017,
  database: process.env.DB_NAME || 'cooperative_society',
  username: process.env.DB_USER || '',
  password: process.env.DB_PASSWORD || '',
  options: {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  }
};

// Build MongoDB connection string
const buildConnectionString = () => {
  if (dbConfig.username && dbConfig.password) {
    return `mongodb://${dbConfig.username}:${dbConfig.password}@${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`;
  }
  return `mongodb://${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`;
};

const connectionString = buildConnectionString();

// Test database connection
const testConnection = async () => {
  try {
    logger.info(`Attempting to connect to MongoDB: ${connectionString}`);
    await mongoose.connect(connectionString, dbConfig.options);
    logger.info('MongoDB connected successfully');
    
    // Test basic operation
    const admin = mongoose.connection.db.admin();
    const result = await admin.ping();
    logger.info('MongoDB test ping successful');
    
    return true;
  } catch (error) {
    logger.error('MongoDB connection failed:', error.message);
    logger.error('Full error:', error);
    return false;
  }
};

// Initialize database connection
const initializeDatabase = async () => {
  try {
    const isConnected = await testConnection();
    if (!isConnected) {
      logger.error('Failed to connect to MongoDB. Continuing without database...');
      return;
    }
    
    // Set up connection event handlers
    mongoose.connection.on('connected', () => {
      logger.info('MongoDB connection established');
    });
    
    mongoose.connection.on('error', (error) => {
      logger.error('MongoDB connection error:', error);
    });
    
    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });
    
    // Handle application termination
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      logger.info('MongoDB connection closed through app termination');
      process.exit(0);
    });
    
    logger.info('MongoDB initialization completed successfully');
  } catch (error) {
    logger.error('MongoDB initialization failed:', error);
    // Don't exit process, let server continue
  }
};

// Helper function to execute operations with error handling
const executeOperation = async (operation) => {
  try {
    return await operation();
  } catch (error) {
    logger.error('MongoDB operation error:', error.message);
    throw error;
  }
};

// Helper function for transactions
const executeTransaction = async (operations) => {
  const session = await mongoose.startSession();
  
  try {
    await session.withTransaction(async () => {
      const results = [];
      for (const operation of operations) {
        const result = await operation(session);
        results.push(result);
      }
      return results;
    });
    
    return results;
  } catch (error) {
    logger.error('MongoDB transaction failed:', error.message);
    throw error;
  } finally {
    await session.endSession();
  }
};

// Helper function to get paginated results
const getPaginatedResults = async (Model, query = {}, options = {}) => {
  try {
    const page = parseInt(options.page) || 1;
    const limit = parseInt(options.limit) || 10;
    const skip = (page - 1) * limit;
    
    // Get total count
    const total = await Model.countDocuments(query);
    
    // Get paginated data
    const data = await Model.find(query)
      .skip(skip)
      .limit(limit)
      .sort(options.sort || { createdAt: -1 });
    
    const totalPages = Math.ceil(total / limit);
    
    return {
      data,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(total),
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    };
  } catch (error) {
    logger.error('MongoDB pagination error:', error.message);
    throw error;
  }
};

// Helper function to build query filters dynamically
const buildQueryFilters = (filters) => {
  const query = {};
  
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== '') {
      if (key === 'search') {
        // Handle search across multiple fields
        query.$or = [
          { customer_name: { $regex: value, $options: 'i' } },
          { account_number: { $regex: value, $options: 'i' } },
          { phone: { $regex: value, $options: 'i' } }
        ];
      } else if (key === 'dateFrom') {
        query.createdAt = { ...query.createdAt, $gte: new Date(value) };
      } else if (key === 'dateTo') {
        query.createdAt = { ...query.createdAt, $lte: new Date(value) };
      } else if (Array.isArray(value)) {
        query[key] = { $in: value };
      } else {
        query[key] = value;
      }
    }
  }
  
  return query;
};

// Database utility functions
const dbUtils = {
  executeOperation,
  executeTransaction,
  getPaginatedResults,
  buildQueryFilters,
  
  // Specific utility functions for common operations
  async create(Model, data) {
    return await executeOperation(async () => {
      const document = new Model(data);
      return await document.save();
    });
  },
  
  async findById(Model, id) {
    return await executeOperation(async () => {
      return await Model.findById(id);
    });
  },
  
  async findByField(Model, field, value) {
    return await executeOperation(async () => {
      const query = { [field]: value };
      return await Model.find(query);
    });
  },
  
  async updateById(Model, id, data) {
    return await executeOperation(async () => {
      return await Model.findByIdAndUpdate(id, { ...data, updatedAt: new Date() }, { new: true });
    });
  },
  
  async deleteById(Model, id) {
    return await executeOperation(async () => {
      return await Model.findByIdAndDelete(id);
    });
  },
  
  async findOne(Model, query) {
    return await executeOperation(async () => {
      return await Model.findOne(query);
    });
  },
  
  async find(Model, query = {}, options = {}) {
    return await executeOperation(async () => {
      return await Model.find(query)
        .sort(options.sort || { createdAt: -1 })
        .limit(options.limit);
    });
  },
  
  async count(Model, query = {}) {
    return await executeOperation(async () => {
      return await Model.countDocuments(query);
    });
  }
};

// Initialize database on module load
initializeDatabase().catch(error => {
  logger.error('Failed to initialize MongoDB:', error);
  // Don't exit process immediately, let server handle it
});

module.exports = {
  mongoose,
  connection: mongoose.connection,
  executeOperation,
  executeTransaction,
  getPaginatedResults,
  buildQueryFilters,
  dbUtils,
  
  // Expose mongoose methods for direct access
  Schema: mongoose.Schema,
  model: mongoose.model,
  connect: mongoose.connect,
  disconnect: mongoose.disconnect
};