# 🚀 Cooperative Society Management System - Startup Guide

## Prerequisites

### Required Software
1. **Node.js** (v18 or higher)
   - Download from: https://nodejs.org/

2. **MongoDB** (Community Edition)
   - Download from: https://www.mongodb.com/try/download/community
   - **Important:** During installation, ensure "Install MongoDB as a Service" is checked

3. **pnpm** (Package Manager)
   ```bash
   npm install -g pnpm
   ```

## Quick Start

### Option 1: Automated Startup (Recommended)
Simply run:
```bash
pnpm start
```

This will automatically:
- ✅ Check MongoDB service status
- ✅ Verify database setup
- ✅ Setup database if needed
- ✅ Clear ports 3001 and 8080
- ✅ Install dependencies if missing
- ✅ Start both backend and frontend

### Option 2: Manual Startup

#### Step 1: Install Dependencies
```bash
pnpm install:all
```

#### Step 2: Check MongoDB
```bash
# Check if MongoDB is installed and running
pnpm check:mongodb

# If not running, start it:
net start MongoDB
```

#### Step 3: Setup Database (First Time Only)
```bash
pnpm setup:mongodb
```

#### Step 4: Verify Database
```bash
pnpm verify:mongodb
```

#### Step 5: Start Application
```bash
pnpm dev
```

## Available Scripts

### Main Commands
- `pnpm start` - **Automated startup** (recommended)
- `pnpm dev` - Start frontend & backend (manual mode)
- `pnpm dev:frontend` - Start frontend only
- `pnpm start:backend` - Start backend only

### Database Commands
- `pnpm check:mongodb` - Check MongoDB service status
- `pnpm verify:mongodb` - Verify database setup
- `pnpm setup:mongodb` - Setup/reset database with initial data

### Utility Commands
- `pnpm install:all` - Install all dependencies
- `pnpm clear:ports` - Clear ports 3001 and 8080
- `pnpm build` - Build production frontend
- `pnpm build:all` - Build everything for production

## Application URLs

Once started, access:

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost:8080 | Main application UI |
| **Backend API** | http://localhost:3001 | REST API server |
| **Health Check** | http://localhost:3001/health | Server health status |
| **API Docs** | http://localhost:3001/api/v1/docs | API documentation |
| **DB Health** | http://localhost:3001/health/database | MongoDB connection status |

## Default Login Credentials

After setup, use these credentials to login:

### Admin Account
- **Username:** `admin`
- **Email:** `admin@society.com`
- **Password:** `admin123`

### Manager Account
- **Username:** `manager`
- **Email:** `manager@society.com`
- **Password:** `manager123`

> ⚠️ **Important:** Change these passwords in production!

## Configuration

### Environment Variables

#### Root `.env` (Frontend)
```env
VITE_API_BASE_URL=http://localhost:3001/api/v1
VITE_APP_TITLE=Cooperative Society Management System
VITE_APP_VERSION=1.0.0
```

#### `backend/.env` (Backend)
```env
# Server
NODE_ENV=development
PORT=3001

# MongoDB
DB_HOST=localhost
DB_PORT=27017
DB_NAME=cooperative_society
DB_USER=
DB_PASSWORD=

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=1d
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=12

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_DIR=uploads
BACKUP_DIR=backups

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=1000
```

## Troubleshooting

### MongoDB Service Not Running

**Windows:**
```bash
# Check service status
pnpm check:mongodb

# Start service (as Administrator)
net start MongoDB

# Or start manually from Services (services.msc)
```

### Port Already in Use

```bash
# Clear ports automatically
pnpm clear:ports

# Or manually:
# Find process on port 3001
netstat -ano | findstr :3001

# Kill process by PID
taskkill /PID <PID> /F
```

### Database Connection Failed

1. Verify MongoDB is running:
   ```bash
   pnpm check:mongodb
   ```

2. Check connection settings in `backend/.env`

3. Test database connection:
   ```bash
   pnpm verify:mongodb
   ```

4. Reset database:
   ```bash
   pnpm setup:mongodb
   ```

### CORS Errors

Ensure the backend `.env` has the correct CORS origin:
```env
CORS_ORIGIN=http://localhost:8080
```

The backend `server.js` already includes multiple allowed origins for development.

### Dependencies Issues

```bash
# Clean install
rm -rf node_modules backend/node_modules
pnpm install:all
```

## Development Workflow

### First Time Setup
```bash
# 1. Clone repository
git clone <repository-url>
cd <project-folder>

# 2. Install dependencies
pnpm install:all

# 3. Start MongoDB
net start MongoDB

# 4. Setup database
pnpm setup:mongodb

# 5. Start application
pnpm start
```

### Daily Development
```bash
# Just start the application
pnpm start
# or
pnpm dev
```

### Before Committing
```bash
# Run linting
pnpm lint

# Build to check for errors
pnpm build
```

## Production Deployment

### Build for Production
```bash
# Build frontend
pnpm build

# Install production dependencies for backend
cd backend
pnpm install --production
```

### Production Environment Variables

Update the following for production:

1. **Change JWT Secret** to a strong random string
2. **Update MongoDB** connection with production credentials
3. **Set NODE_ENV** to `production`
4. **Configure CORS** for production domain
5. **Update Frontend API URL** to production backend URL

### Run in Production
```bash
# Backend
cd backend
NODE_ENV=production node server.js

# Frontend (serve dist folder with a web server like nginx or serve)
npx serve -s dist -p 8080
```

## Database Backup

Backups are automatically stored in `backend/backups/` directory.

### Manual Backup
```bash
cd backend
# Backup will be created automatically
```

### Restore from Backup
```bash
# Use MongoDB restore tools or the backup files in backend/backups/
```

## Architecture Overview

```
┌─────────────────────────────────────────────┐
│           Frontend (React + Vite)            │
│              Port: 8080                      │
│  ┌────────────────────────────────────────┐ │
│  │  - React Components                    │ │
│  │  - Tailwind CSS + shadcn/ui            │ │
│  │  - React Router                         │ │
│  │  - Context API (Auth, App State)       │ │
│  └────────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
                      ↓ HTTP/REST
┌─────────────────────────────────────────────┐
│        Backend (Express + Node.js)          │
│              Port: 3001                      │
│  ┌────────────────────────────────────────┐ │
│  │  - Express REST API                    │ │
│  │  - JWT Authentication                   │ │
│  │  - Middleware (Auth, Error, CORS)      │ │
│  │  - Routes (Members, Loans, etc.)       │ │
│  └────────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
                      ↓ Mongoose ODM
┌─────────────────────────────────────────────┐
│              MongoDB Database               │
│              Port: 27017                     │
│  ┌────────────────────────────────────────┐ │
│  │  Collections:                          │ │
│  │  - users                               │ │
│  │  - members                             │ │
│  │  - rdaccounts                          │ │
│  │  - emiloans                            │ │
│  │  - transactions                        │ │
│  │  - societysettings                     │ │
│  └────────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
```

## Support

For issues or questions:
1. Check this guide
2. Review error logs in `backend/logs/`
3. Verify all prerequisites are installed
4. Ensure MongoDB is running
5. Check environment variables

## Next Steps

After successful startup:

1. **Login** with default admin credentials
2. **Change default passwords** in Settings
3. **Create new members** in Members section
4. **Configure society settings** in Settings
5. **Explore features**: RD accounts, loans, payments, reports

Happy coding! 🎉

