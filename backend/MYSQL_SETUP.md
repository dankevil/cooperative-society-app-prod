# 🗄️ MySQL Setup Guide

## Quick Installation Options

### Option 1: Official MySQL Installer (Recommended)
1. Visit: https://dev.mysql.com/downloads/installer/
2. Download "MySQL Installer for Windows"
3. Run installer and select "Developer Default"
4. Configuration:
   - Port: 3306
   - Root Password: Leave empty (for development)
   - Start service: Yes
   - Add to PATH: Yes

### Option 2: XAMPP (Easiest)
1. Visit: https://www.apachefriends.org/download.html
2. Download and install XAMPP
3. Open XAMPP Control Panel
4. Start "MySQL" service
5. No configuration needed

### Option 3: Portable MySQL
1. Download MySQL ZIP: https://dev.mysql.com/downloads/mysql/
2. Extract to C:\mysql
3. Add C:\mysql\bin to system PATH
4. Run: `mysqld --initialize-insecure`
5. Start service: `mysqld`

## Testing Connection

After installation, test with:
```bash
mysql -u root -e "SELECT 1;"
```

## Configuration for .env

### No Password (Default)
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=cooperative_society
```

### With Password
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=cooperative_society
```

### XAMPP Setup
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=cooperative_society
```

## Alternative: SQLite (Quick Test)
If MySQL setup is too complex, I can quickly modify the app to use SQLite for testing:
- No installation required
- File-based database
- Perfect for development

Let me know if you'd like me to set up SQLite instead!
