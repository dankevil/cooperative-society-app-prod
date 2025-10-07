# 🚀 Development Setup - Ready to Go!

## ✅ What's Been Configured

Your project is now set up to run both frontend and backend with a single command:

```bash
pnpm run dev
```

This will start:
- **Frontend** (React/Vite) on `http://localhost:3000`
- **Backend** (Express API) on `http://localhost:3001`

## 📋 Available Scripts

### Main Development Commands
```bash
pnpm run dev              # Start both frontend & backend
pnpm run dev:frontend     # Start only frontend
pnpm run dev:backend      # Start only backend
pnpm start               # Alternative to 'dev'
```

### Setup & Management
```bash
pnpm run install:all     # Install all dependencies (root + backend)
pnpm run backend:setup   # Setup database (requires MySQL)
pnpm run kill:ports      # Kill processes on ports 3000 & 3001
pnpm run check:ports     # Check if ports are in use
```

### Health Checks
```bash
pnpm run health          # Check if both services are running
```

## 🗄️ Database Setup Required

**Important**: The backend requires MySQL/MariaDB to run properly.

### Quick Options:

**Option 1: XAMPP (Easiest)**
1. Download XAMPP from https://www.apachefriends.org/
2. Install and start MySQL service
3. Run: `pnpm run backend:setup`

**Option 2: Official MySQL**
1. Download from https://dev.mysql.com/downloads/installer/
2. Install with default settings (no password)
3. Run: `pnpm run backend:setup`

### Without Database
If you want to test just the frontend:
```bash
pnpm run dev:frontend
```

## 🎯 Quick Start

1. **Install MySQL** (see options above)
2. **Start services**: `pnpm run dev`
3. **Open browser**: `http://localhost:3000`
4. **Check API**: `http://localhost:3001/health`

## 🔧 Troubleshooting

### Port Already in Use
```bash
pnpm run kill:ports    # Kill existing processes
pnpm run dev          # Try again
```

### Database Connection Error
1. Make sure MySQL is running
2. Check credentials in `backend/.env`
3. Create database: `CREATE DATABASE society;`

### Backend Won't Start
```bash
cd backend
pnpm install          # Reinstall dependencies
pnpm run dev          # Test backend only
```

## 📁 Project Structure

```
├── src/              # Frontend React app
├── backend/          # Express API server
├── database/         # SQL schema files
└── package.json      # Main scripts (NEW SETUP)
```

## 🎉 You're All Set!

Your cooperative society management system is ready for development. The single `pnpm run dev` command will now start your complete full-stack application!

---
*Created by your friendly AI assistant* 🤖
