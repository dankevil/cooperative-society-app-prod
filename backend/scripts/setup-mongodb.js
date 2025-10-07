const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('../models/User');
const Member = require('../models/Member');
const RdAccount = require('../models/RdAccount');
const SocietySettings = require('../models/SocietySettings');

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 27017,
  database: process.env.DB_NAME || 'cooperative_society',
  username: process.env.DB_USER || '',
  password: process.env.DB_PASSWORD || '',
  options: {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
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

// Default society settings
const defaultSettings = [
  {
    setting_key: 'penalty_amount',
    setting_value: 500,
    data_type: 'number',
    description: 'Default penalty amount for late payments'
  },
  {
    setting_key: 'rd_interest_rate',
    setting_value: 8.5,
    data_type: 'number',
    description: 'RD interest rate percentage'
  },
  {
    setting_key: 'emi_interest_rate',
    setting_value: 12,
    data_type: 'number',
    description: 'EMI loan interest rate percentage'
  },
  {
    setting_key: 'postpaid_interest_rate',
    setting_value: 2.5,
    data_type: 'number',
    description: 'Postpaid loan monthly interest rate percentage'
  },
  {
    setting_key: 'society_name',
    setting_value: 'Jamnagar Jilla Sahakari Sangha',
    data_type: 'string',
    description: 'Society name'
  },
  {
    setting_key: 'society_address',
    setting_value: 'Jamnagar, Gujarat',
    data_type: 'string',
    description: 'Society address'
  },
  {
    setting_key: 'financial_year_start',
    setting_value: 4,
    data_type: 'number',
    description: 'Financial year start month (1-12)'
  },
  {
    setting_key: 'backup_frequency_days',
    setting_value: 7,
    data_type: 'number',
    description: 'Automatic backup frequency in days'
  }
];

// Default users
const defaultUsers = [
  {
    username: 'admin',
    email: 'admin@society.com',
    password: 'admin123',
    role: 'admin'
  },
  {
    username: 'manager',
    email: 'manager@society.com',
    password: 'manager123',
    role: 'manager'
  }
];

// Sample member data
const sampleMembers = [
  {
    account_number: 'ACC001',
    customer_id: 'CUST001',
    customer_name: 'John Doe',
    phone: '9876543210',
    email: 'john.doe@example.com',
    address: '123 Main Street, Jamnagar',
    date_of_birth: new Date('1990-01-15'),
    aadhar_number: '123456789012',
    pan_number: 'ABCDE1234F',
    nominee_name: 'Jane Doe',
    nominee_relation: 'Wife',
    nominee_phone: '9876543211',
    status: 'Active',
    verification_status: 'Verified',
    opened_date: new Date('2023-01-01')
  },
  {
    account_number: 'ACC002',
    customer_id: 'CUST002',
    customer_name: 'Alice Smith',
    phone: '9876543212',
    email: 'alice.smith@example.com',
    address: '456 Oak Avenue, Jamnagar',
    date_of_birth: new Date('1985-05-20'),
    aadhar_number: '123456789013',
    pan_number: 'FGHIJ5678K',
    nominee_name: 'Bob Smith',
    nominee_relation: 'Husband',
    nominee_phone: '9876543213',
    status: 'Active',
    verification_status: 'Verified',
    opened_date: new Date('2023-02-01')
  }
];

async function setupDatabase() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(connectionString, dbConfig.options);
    console.log('Connected to MongoDB successfully');

    // Clear existing data (optional - comment out if you want to preserve data)
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Member.deleteMany({});
    await RdAccount.deleteMany({});
    await SocietySettings.deleteMany({});
    console.log('Existing data cleared');

    // Create default users
    console.log('Creating default users...');
    for (const userData of defaultUsers) {
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      const user = new User({
        username: userData.username,
        email: userData.email,
        password_hash: hashedPassword,
        role: userData.role,
        is_active: true
      });
      await user.save();
      console.log(`Created user: ${userData.username}`);
    }

    // Create society settings
    console.log('Creating society settings...');
    for (const setting of defaultSettings) {
      const societySetting = new SocietySettings(setting);
      await societySetting.save();
      console.log(`Created setting: ${setting.setting_key}`);
    }

    // Create sample members
    console.log('Creating sample members...');
    for (const memberData of sampleMembers) {
      const member = new Member(memberData);
      await member.save();
      console.log(`Created member: ${memberData.customer_name}`);

      // Create RD account for each member
      const rdAccount = new RdAccount({
        member_id: member._id,
        monthly_installment: 1000,
        balance: 0,
        total_deposited: 0,
        interest_rate: 8.5,
        status: 'Active'
      });
      await rdAccount.save();
      console.log(`Created RD account for: ${memberData.customer_name}`);
    }

    console.log('\n✅ Database setup completed successfully!');
    console.log('\nDefault login credentials:');
    console.log('Admin: username=admin, password=admin123');
    console.log('Manager: username=manager, password=manager123');
    console.log('\n⚠️  Please change these passwords in production!');

  } catch (error) {
    console.error('❌ Database setup failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run setup if this script is executed directly
if (require.main === module) {
  setupDatabase();
}

module.exports = setupDatabase;
