const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const logger = require('../utils/logger');

// Database setup script for MariaDB/XAMPP
async function setupDatabase() {
  let connection;
  
  try {
    console.log('🚀 Starting database setup...');
    
    // Connect to MySQL server (without specifying database)
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      multipleStatements: true
    });
    
    console.log('✅ Connected to MySQL server');
    
    // Read and execute MariaDB schema
    const schemaPath = path.join(__dirname, '../../database/schema-mariadb.sql');
    if (fs.existsSync(schemaPath)) {
      console.log('📋 Reading MariaDB database schema...');
      const schema = fs.readFileSync(schemaPath, 'utf8');
      
      console.log('🔧 Creating database and tables...');
      await connection.query(schema);
      console.log('✅ Database schema created successfully');
    } else {
      console.error('❌ Schema file not found at:', schemaPath);
      process.exit(1);
    }
    
    // Switch to the new database
    await connection.changeUser({
      database: process.env.DB_NAME || 'society'
    });
    
    console.log('📊 Inserting sample data...');
    
    // Create default admin user with hashed password
    const adminPassword = await bcrypt.hash('admin123', 12);
    const managerPassword = await bcrypt.hash('manager123', 12);
    
    // Insert default users (update existing ones if they exist)
    await connection.query(`
      INSERT INTO users (username, email, password_hash, role) 
      VALUES ('admin', 'admin@society.com', ?, 'admin')
      ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)
    `, [adminPassword]);
    
    await connection.query(`
      INSERT INTO users (username, email, password_hash, role) 
      VALUES ('manager', 'manager@society.com', ?, 'manager')
      ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)
    `, [managerPassword]);
    
    // Insert sample members
    const sampleMembers = [
      {
        id: '11111111-1111-1111-1111-111111111111',
        account_number: 'RD/2023/1001',
        customer_id: 'CUST0001',
        customer_name: 'Rajesh Kumar',
        phone: '+919876543210',
        address: '123, MG Road, Valsad',
        nominee_name: 'Priya Kumar',
        nominee_relation: 'Wife',
        opened_date: '2023-01-15'
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        account_number: 'RD/2023/1002',
        customer_id: 'CUST0002',
        customer_name: 'Priya Sharma',
        phone: '+919876543211',
        address: '456, Park Avenue, Valsad',
        nominee_name: 'Amit Sharma',
        nominee_relation: 'Husband',
        opened_date: '2023-02-20'
      },
      {
        id: '33333333-3333-3333-3333-333333333333',
        account_number: 'RD/2023/1003',
        customer_id: 'CUST0003',
        customer_name: 'Amit Patel',
        phone: '+919876543212',
        address: '789, Gandhi Street, Valsad',
        nominee_name: 'Sita Patel',
        nominee_relation: 'Wife',
        opened_date: '2023-03-10'
      }
    ];
    
    for (const member of sampleMembers) {
      await connection.query(`
        INSERT INTO members (id, account_number, customer_id, customer_name, phone, address, nominee_name, nominee_relation, opened_date, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active')
        ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP
      `, [
        member.id, member.account_number, member.customer_id, member.customer_name,
        member.phone, member.address, member.nominee_name, member.nominee_relation,
        member.opened_date
      ]);
      
      // Create RD accounts
      await connection.query(`
        INSERT INTO rd_accounts (id, member_id, monthly_installment, balance, total_deposited, maturity_date, maturity_amount, interest_rate, status)
        VALUES (?, ?, 5000, 125000, 125000, '2028-01-15', 180000, 8.5, 'Active')
        ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP
      `, [`rd-${member.id}`, member.id]);
    }
    
    // Insert sample expenses
    await connection.query(`
      INSERT INTO expenses (id, expense_number, date, description, category, amount, payment_method, status)
      VALUES 
        ('exp-1', 'EXP001', '2024-01-15', 'Office Rent for January 2024', 'Rent', 15000, 'Bank Transfer', 'Approved'),
        ('exp-2', 'EXP002', '2024-01-20', 'Electricity Bill', 'Utilities', 2500, 'Bank Transfer', 'Approved'),
        ('exp-3', 'EXP003', '2024-01-25', 'Stationery Purchase', 'Office Supplies', 1200, 'Cash', 'Approved')
      ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP
    `);
    
    // Insert sample transactions
    const transactions = [
      {
        id: 'txn-1',
        transaction_number: 'TXN001',
        member_id: '11111111-1111-1111-1111-111111111111',
        reference_type: 'RD_DEPOSIT',
        transaction_type: 'CREDIT',
        amount: 5000,
        description: 'Monthly RD Installment - January 2024',
        transaction_date: '2024-01-15'
      },
      {
        id: 'txn-2',
        transaction_number: 'TXN002',
        member_id: '22222222-2222-2222-2222-222222222222',
        reference_type: 'RD_DEPOSIT',
        transaction_type: 'CREDIT',
        amount: 5000,
        description: 'Monthly RD Installment - January 2024',
        transaction_date: '2024-01-20'
      }
    ];
    
    for (const txn of transactions) {
      await connection.query(`
        INSERT INTO transactions (id, transaction_number, member_id, reference_type, transaction_type, amount, description, transaction_date, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Completed')
        ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP
      `, [
        txn.id, txn.transaction_number, txn.member_id, txn.reference_type,
        txn.transaction_type, txn.amount, txn.description, txn.transaction_date
      ]);
    }
    
    console.log('✅ Sample data inserted successfully');
    console.log('');
    console.log('🎉 Database setup completed successfully!');
    console.log('');
    console.log('📋 Default login credentials:');
    console.log('   Admin: username=admin, password=admin123');
    console.log('   Manager: username=manager, password=manager123');
    console.log('');
    console.log('🌐 You can now start the server with: pnpm run dev');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    console.error('Full error:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run setup if this file is executed directly
if (require.main === module) {
  setupDatabase().catch(console.error);
}

module.exports = { setupDatabase };
