const mongoose = require('mongoose');
const logger = require('../utils/logger');
require('dotenv').config();

// MongoDB configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 27017,
  database: process.env.DB_NAME || 'cooperative_society',
  username: process.env.DB_USER || '',
  password: process.env.DB_PASSWORD || ''
};

// Build MongoDB connection string
const buildConnectionString = () => {
  if (dbConfig.username && dbConfig.password) {
    return `mongodb://${dbConfig.username}:${dbConfig.password}@${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`;
  }
  return `mongodb://${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`;
};

const connectionString = buildConnectionString();

// Import models for verification
const User = require('../models/User');
const Member = require('../models/Member');
const SocietySettings = require('../models/SocietySettings');

async function verifyMongoDBSetup() {
  console.log('\n🔍 MongoDB Verification Script');
  console.log('================================\n');

  try {
    // Step 1: Test connection
    console.log('1️⃣  Testing MongoDB connection...');
    console.log(`   Connection URL: ${connectionString.replace(/\/\/.*:.*@/, '//***:***@')}`);
    
    await mongoose.connect(connectionString, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    
    console.log('   ✅ MongoDB connection successful!\n');

    // Step 2: Test database ping
    console.log('2️⃣  Testing database ping...');
    const admin = mongoose.connection.db.admin();
    await admin.ping();
    console.log('   ✅ Database ping successful!\n');

    // Step 3: Check collections
    console.log('3️⃣  Checking collections...');
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log(`   Found ${collections.length} collections:`);
    collections.forEach(col => console.log(`   - ${col.name}`));
    console.log('');

    // Step 4: Check if data exists
    console.log('4️⃣  Checking for existing data...');
    
    const userCount = await User.countDocuments();
    const memberCount = await Member.countDocuments();
    const settingsCount = await SocietySettings.countDocuments();
    
    console.log(`   - Users: ${userCount}`);
    console.log(`   - Members: ${memberCount}`);
    console.log(`   - Settings: ${settingsCount}\n`);

    // Step 5: Check indexes
    console.log('5️⃣  Verifying indexes...');
    const userIndexes = await User.collection.getIndexes();
    const memberIndexes = await Member.collection.getIndexes();
    
    console.log(`   - User indexes: ${Object.keys(userIndexes).length}`);
    console.log(`   - Member indexes: ${Object.keys(memberIndexes).length}\n`);

    // Step 6: Database info
    console.log('6️⃣  Database Information:');
    const dbStats = await mongoose.connection.db.stats();
    console.log(`   - Database: ${dbStats.db}`);
    console.log(`   - Collections: ${dbStats.collections}`);
    console.log(`   - Data Size: ${(dbStats.dataSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`   - Index Size: ${(dbStats.indexSize / 1024 / 1024).toFixed(2)} MB\n`);

    // Step 7: Setup recommendation
    console.log('7️⃣  Setup Status:');
    if (userCount === 0 || settingsCount === 0) {
      console.log('   ⚠️  Database needs initial setup!');
      console.log('   Run: pnpm setup:mongodb\n');
      return false;
    } else {
      console.log('   ✅ Database is properly configured and has data!\n');
      
      // Display admin credentials
      const adminUser = await User.findOne({ role: 'admin' });
      if (adminUser) {
        console.log('📝 Default Admin Credentials:');
        console.log('   Username: admin');
        console.log('   Email: admin@society.com');
        console.log('   Password: admin123 (change in production!)\n');
      }
      
      return true;
    }

  } catch (error) {
    console.error('❌ MongoDB verification failed!');
    console.error('Error:', error.message);
    
    if (error.name === 'MongoServerSelectionError') {
      console.error('\n💡 Troubleshooting:');
      console.error('   1. Ensure MongoDB service is running:');
      console.error('      Windows: net start MongoDB');
      console.error('      Or: services.msc (check MongoDB service)');
      console.error('   2. Check connection settings in backend/.env');
      console.error('   3. Verify MongoDB is installed correctly\n');
    }
    
    return false;
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB\n');
  }
}

// Run verification if executed directly
if (require.main === module) {
  verifyMongoDBSetup()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('Verification error:', error);
      process.exit(1);
    });
}

module.exports = verifyMongoDBSetup;

