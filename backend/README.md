# Cooperative Society Management Backend

A comprehensive Node.js/Express backend API for managing cooperative society operations including member management, loan processing, financial transactions, and reporting.

## Features

- **Authentication & Authorization**: JWT-based auth with role-based access control
- **Member Management**: Complete member lifecycle management with RD accounts
- **Loan Management**: EMI and Postpaid loan processing with automated calculations
- **Financial Transactions**: All transaction types with audit trails
- **Payment Processing**: Payment submissions and verification workflows  
- **Reporting**: Comprehensive financial and operational reports
- **Expense Tracking**: Operational expense management
- **Dashboard Analytics**: Real-time statistics and insights

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: MySQL 8.0+
- **Authentication**: JWT with bcrypt
- **Validation**: express-validator
- **File Upload**: express-fileupload
- **Logging**: Winston
- **Security**: Helmet, CORS, Rate Limiting

## Quick Start

### Prerequisites

- Node.js 18+ installed
- MySQL 8.0+ running
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd cooperative-society-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment setup**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Database setup**
   ```bash
   # Create MySQL database
   mysql -u root -p -e "CREATE DATABASE cooperative_society;"
   
   # Run setup script
   npm run setup
   ```

5. **Start the server**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm start
   ```

The server will start on `http://localhost:3001`

## Environment Variables

```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=cooperative_society

# JWT
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# Server
PORT=3001
NODE_ENV=development

# Security
BCRYPT_SALT_ROUNDS=12
CORS_ORIGIN=http://localhost:3000
```

## API Documentation

### Authentication Endpoints

```bash
POST /api/v1/auth/login
POST /api/v1/auth/logout
POST /api/v1/auth/refresh
GET  /api/v1/auth/me
```

### Core Endpoints

```bash
# Dashboard
GET  /api/v1/dashboard/stats

# Members
GET    /api/v1/members
POST   /api/v1/members
GET    /api/v1/members/:id
PUT    /api/v1/members/:id
DELETE /api/v1/members/:id

# Loans
GET  /api/v1/loans/applications
POST /api/v1/loans/applications
PUT  /api/v1/loans/applications/:id/approve
PUT  /api/v1/loans/applications/:id/reject

# Transactions
GET  /api/v1/transactions
POST /api/v1/transactions

# Payments
GET  /api/v1/payments/submissions
POST /api/v1/payments/submissions
PUT  /api/v1/payments/submissions/:id/verify

# Reports
GET  /api/v1/reports/financial
POST /api/v1/reports/custom

# Expenses
GET  /api/v1/expenses
POST /api/v1/expenses
```

### Response Format

All API responses follow this standard format:

```json
{
  "success": true,
  "data": {...},
  "message": "Operation successful",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

Error responses:

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

## Database Schema

The application uses a comprehensive MySQL schema with the following main tables:

- `users` - System users (admin, manager, member)
- `members` - Society members/customers
- `rd_accounts` - Recurring deposit accounts
- `emi_loans` - EMI-based loans
- `postpaid_loans` - Postpaid loans
- `transactions` - All financial transactions
- `payment_submissions` - Customer payment submissions
- `monthly_dues` - Monthly dues tracking
- `expenses` - Operational expenses
- `invoices` - Generated invoices

## Default Credentials

After running the setup script:

- **Admin**: username=`admin`, password=`admin123`
- **Manager**: username=`manager`, password=`manager123`

**⚠️ Change default passwords in production!**

## Development

### Available Scripts

```bash
npm run dev        # Start development server with nodemon
npm start          # Start production server
npm run setup      # Initialize database with schema and sample data
npm test           # Run tests
npm run test:watch # Run tests in watch mode
```

### Project Structure

```
backend/
├── config/          # Database and configuration
├── middleware/      # Express middleware
├── routes/          # API route handlers
├── utils/           # Utility functions
├── scripts/         # Setup and maintenance scripts
├── logs/            # Application logs
├── uploads/         # File uploads
└── server.js        # Main application entry point
```

### Adding New Features

1. Create route handler in `routes/`
2. Add middleware if needed in `middleware/`
3. Update database schema if required
4. Add validation rules
5. Write tests
6. Update API documentation

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt with configurable salt rounds
- **Rate Limiting**: API request rate limiting
- **CORS Protection**: Configurable CORS policies
- **Input Validation**: Comprehensive request validation
- **SQL Injection Protection**: Parameterized queries
- **Session Management**: Secure session handling

## Monitoring & Logging

- **Winston Logging**: Comprehensive logging with rotation
- **Health Checks**: Database and system health endpoints
- **Error Tracking**: Structured error logging
- **Audit Trails**: Business operation logging

## Production Deployment

### Requirements

- Node.js 18+
- MySQL 8.0+
- PM2 (recommended for process management)
- Nginx (for reverse proxy)

### Environment Setup

1. Set `NODE_ENV=production`
2. Configure production database
3. Set strong JWT secrets
4. Configure CORS for production domain
5. Set up SSL certificates

### PM2 Configuration

```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'society-backend',
    script: 'server.js',
    env: {
      NODE_ENV: 'development'
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3001
    }
  }]
};
```

### Nginx Configuration

```nginx
server {
    listen 80;
    server_name api.yoursociety.com;
    
    location / {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

## Backup & Maintenance

### Database Backup

```bash
# Manual backup
mysqldump -u root -p cooperative_society > backup.sql

# Automated backup (cron job)
0 2 * * * mysqldump -u root -p cooperative_society > /backups/society_$(date +\%Y\%m\%d).sql
```

### Log Rotation

Logs automatically rotate when they reach 5MB. Old logs are kept for 5 files.

### Health Monitoring

Monitor these endpoints:

- `GET /health` - Basic health check
- `GET /health/database` - Database connectivity

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check MySQL is running
   - Verify credentials in .env
   - Ensure database exists

2. **JWT Token Invalid**
   - Check JWT_SECRET is set
   - Verify token hasn't expired
   - Check system clock sync

3. **Permission Denied Errors**
   - Verify user roles in database
   - Check JWT payload
   - Ensure proper middleware order

### Debug Mode

Enable debug logging:

```bash
LOG_LEVEL=debug npm run dev
```

## Support

For technical support or questions:

1. Check the logs in `logs/` directory
2. Review API documentation
3. Check database schema
4. Verify environment configuration

## License

MIT License - see LICENSE file for details.
