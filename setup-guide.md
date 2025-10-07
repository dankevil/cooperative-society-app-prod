# 🚀 Quick Setup Guide

## Prerequisites
- Node.js 18+ installed
- MySQL 8.0+ running
- Git (optional)

## Step-by-Step Setup

### 1. Install Backend Dependencies
```bash
cd backend
npm install
```

### 2. Create Environment File
```bash
cp .env.example .env
```

### 3. Edit .env File
Open `backend/.env` and update with your MySQL credentials:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=cooperative_society

JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```

### 4. Setup Database
```bash
# Create MySQL database first
mysql -u root -p -e "CREATE DATABASE cooperative_society;"

# Then run setup script
npm run setup
```

### 5. Start Backend Server
```bash
npm run dev
```
Backend will start on http://localhost:3001

### 6. Setup Frontend (New Terminal)
```bash
# Go back to project root
cd ../

# Install frontend dependencies
npm install

# Start frontend
npm run dev
```
Frontend will start on http://localhost:3000

### 7. Login
- **Admin**: username=`admin`, password=`admin123`
- **Manager**: username=`manager`, password=`manager123`

## Verification Steps

1. **Backend Health Check**: Visit http://localhost:3001/health
2. **Database Check**: Visit http://localhost:3001/health/database
3. **API Documentation**: Visit http://localhost:3001/api/v1/docs
4. **Frontend**: Visit http://localhost:3000

## Troubleshooting

### Database Connection Issues
```bash
# Check if MySQL is running
sudo systemctl status mysql  # Linux
brew services list | grep mysql  # macOS

# Test database connection
mysql -u root -p -e "SELECT 1;"
```

### Port Issues
```bash
# Check if ports are available
lsof -i :3000  # Frontend port
lsof -i :3001  # Backend port
```

### Permission Issues
```bash
# Make sure you have write permissions
chmod +x backend/scripts/setup.js
```

## Production Notes

- Change default JWT_SECRET in production
- Change default admin passwords
- Configure proper CORS_ORIGIN
- Set NODE_ENV=production
- Use PM2 for process management
- Set up proper SSL certificates
- Configure automated backups

## Features Available

✅ **Authentication & Authorization**
✅ **Member Management** 
✅ **Dashboard with Real Statistics**
✅ **Monthly Dues Tracking**
✅ **Expense Management**
✅ **Transaction Recording**
✅ **Loan Application Processing**
✅ **Payment Verification Workflows**
✅ **Financial Reporting**
✅ **Audit Logging**

## Next Steps

After successful setup, you can:
1. Add real society members
2. Process loan applications
3. Track monthly dues
4. Record expenses
5. Generate financial reports
6. Manage all society operations

🎉 **Your Cooperative Society Management System is ready for production use!**
