# Configuration Issues Found

## 🔴 Critical Issues

### 1. CORS Origin Mismatch
**Location:** `backend/server.js` and `.env` files

**Problem:**
- Backend CORS is configured for: `http://localhost:3000`
- Frontend actually runs on: `http://localhost:8080` (from vite.config.ts)
- This will cause CORS errors preventing API calls

**Current backend/server.js allowedOrigins:**
```javascript
const allowedOrigins = [
  'http://localhost:8080',
  'http://localhost:8081', 
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:8181',
  'http://127.0.0.1:8080',
  'http://127.0.0.1:3000'
];
```

**Status:** ✅ Already includes port 8080, but .env files are inconsistent

---

### 2. Environment Variable Inconsistencies

#### Backend .env vs .env.example Differences:
```
.env.example:
- DB_HOST=localhost
- DB_PORT=27017
- DB_NAME=cooperative_society

backend/.env:
- MONGODB_URI=mongodb://localhost:27017/cooperative_society
```

**Issue:** The database.js uses individual env vars (DB_HOST, DB_PORT, DB_NAME) but backend/.env only has MONGODB_URI

---

### 3. Frontend API Base URL

**Root .env file:**
```
VITE_API_BASE_URL=http://localhost:3001/api/v1
```

**frontend service.ts:**
```typescript
constructor(baseURL: string = process.env.NODE_ENV === 'production' 
  ? 'https://api.yoursociety.com' 
  : 'http://localhost:3001')
```

**Issues:**
- service.ts doesn't use VITE_API_BASE_URL environment variable
- Hardcoded localhost:3001 (missing /api/v1 prefix)
- Production URL is placeholder

---

## ⚠️ Medium Priority Issues

### 4. Database Configuration
The `backend/config/database.js` tries to build connection string from individual env vars, but backend/.env uses MONGODB_URI format.

**Solution Needed:**
Either:
- A) Update backend/.env to use individual vars (DB_HOST, DB_PORT, DB_NAME)
- B) Update database.js to check for MONGODB_URI first

---

### 5. Port Configuration
- Frontend: 8080 (vite.config.ts)
- Backend: 3001 (both .env files)
- ✅ Ports are different (good)
- ✅ No conflicts

---

## 📋 Recommended Fixes

### Fix 1: Update backend/.env
```env
# MongoDB Configuration (individual vars for database.js)
DB_HOST=localhost
DB_PORT=27017
DB_NAME=cooperative_society
DB_USER=
DB_PASSWORD=

# OR use MONGODB_URI and update database.js to check for it first
MONGODB_URI=mongodb://localhost:27017/cooperative_society

# JWT Security
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=1d
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=12

# Server Configuration
PORT=3001
NODE_ENV=development

# CORS Configuration (include frontend port)
CORS_ORIGIN=http://localhost:8080

# File Upload Configuration
UPLOAD_DIR=uploads
MAX_FILE_SIZE=10485760
BACKUP_DIR=backups

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=1000
```

### Fix 2: Update Frontend API Service
**File:** `src/api/service.ts`

Change:
```typescript
constructor(baseURL: string = process.env.NODE_ENV === 'production' 
  ? 'https://api.yoursociety.com' 
  : 'http://localhost:3001')
```

To:
```typescript
constructor(baseURL: string = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api/v1')
```

### Fix 3: Update Database Config (Optional)
**File:** `backend/config/database.js`

Add MONGODB_URI check at the beginning:
```javascript
// Check for MONGODB_URI first
if (process.env.MONGODB_URI) {
  const connectionString = process.env.MONGODB_URI;
  // ... rest of the code
}
```

---

## 🧪 Test Checklist Before Running

- [ ] MongoDB is running on localhost:27017
- [ ] backend/.env has correct database configuration
- [ ] Frontend .env has VITE_API_BASE_URL set correctly
- [ ] Ports 3001 (backend) and 8080 (frontend) are available
- [ ] No other processes using these ports

---

## 🚀 Running the Project

```bash
# 1. Ensure MongoDB is running
# Windows: net start MongoDB
# Mac/Linux: sudo systemctl start mongod

# 2. Clear ports (Windows PowerShell)
pnpm clear:ports

# 3. Run development server
pnpm run dev

# This will:
# - Clear ports 3001 and 8080
# - Start backend on http://localhost:3001
# - Start frontend on http://localhost:8080
```

