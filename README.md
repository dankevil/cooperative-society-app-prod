# Cooperative Society Management System

A comprehensive full-stack web application for managing cooperative society operations including member management, loan processing, financial transactions, reporting, and administrative tasks.

## 🌟 Features

### Core Management
- **Member Management**: Complete member lifecycle with RD accounts
- **Loan Management**: EMI and Postpaid loans with automated calculations
- **Financial Tracking**: All transaction types with comprehensive audit trails
- **Payment Processing**: Member payment submissions and verification workflows
- **Expense Management**: Operational expense tracking and reporting
- **Dashboard Analytics**: Real-time statistics and business insights

### Additional Features
- **Role-based Access Control**: Admin, Manager, and Member roles
- **Monthly Dues Tracking**: Automated dues calculation and collection monitoring
- **Invoice Generation**: Professional invoicing with customizable templates
- **Financial Reports**: Comprehensive reporting and analytics
- **Member Roster**: Complete member directory with search capabilities
- **Audit Logging**: Full activity tracking for compliance

## 🏗️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **Shadcn/UI** component library
- **Tailwind CSS** for styling
- **Lucide React** for icons
- **React Router** for navigation
- **Context API** for state management

### Backend
- **Node.js 18+** with Express.js
- **MongoDB** database with Mongoose ODM
- **JWT** authentication with refresh tokens
- **bcrypt** for password hashing
- **Winston** for logging
- **Express Validator** for input validation

### Development Tools
- **TypeScript** for type safety
- **ESLint** and **Prettier** for code quality
- **Nodemon** for development
- **Git** for version control

## 🚀 Quick Start

### Prerequisites

Ensure you have the following installed:
- Node.js 18+ ([Download](https://nodejs.org/))
- MongoDB ([Download](https://www.mongodb.com/try/download/community))
- Git ([Download](https://git-scm.com/downloads))
- pnpm ([Install](https://pnpm.io/installation))

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd cooperative-society-management
   ```

2. **Install Dependencies**
   ```bash
   pnpm install:all
   ```

3. **Setup MongoDB Database**
   ```bash
   # Start MongoDB service (Windows)
   net start MongoDB
   
   # Initialize database with schema and sample data
   pnpm setup:mongodb
   ```

4. **Start Development Servers**
   ```bash
   # Start both frontend and backend with single command
   pnpm dev
   ```

5. **Access the Application**
   - Frontend: http://localhost:8080
   - Backend API: http://localhost:3001
   - API Health: http://localhost:3001/health

### Default Login Credentials

After running the database setup:

- **Admin**: username=`admin`, password=`admin123`
- **Manager**: username=`manager`, password=`manager123`

⚠️ **Important**: Change default passwords immediately in production!

## 📁 Project Structure

```
cooperative-society-management/
├── backend/                 # Node.js API server
│   ├── config/             # Database and configuration
│   ├── middleware/         # Express middleware
│   ├── routes/             # API route handlers
│   ├── utils/              # Utility functions
│   ├── scripts/            # Setup and maintenance scripts
│   └── server.js           # Main application entry
├── database/               # Database schema and migrations
│   └── schema.sql          # Complete database schema
├── src/                    # React frontend
│   ├── components/         # React components
│   ├── pages/              # Page components
│   ├── api/                # API client and services
│   ├── hooks/              # Custom React hooks
│   ├── utils/              # Frontend utilities
│   └── types/              # TypeScript type definitions
├── public/                 # Static assets
└── docs/                   # Documentation
```

## 🔧 Configuration

### Environment Variables

**Backend (.env):**
```env
# MongoDB Configuration
DB_HOST=localhost
DB_PORT=27017
DB_NAME=cooperative_society
DB_USER=
DB_PASSWORD=

# JWT Security
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# Server Configuration
PORT=3001
NODE_ENV=development

# CORS Configuration
CORS_ORIGIN=http://localhost:8080
```

**Frontend:**
The frontend automatically connects to `http://localhost:3001` in development and can be configured for production deployment.

## 📊 Database Schema

The application uses a comprehensive MongoDB schema with the following main collections:

- **users** - System authentication (admin, manager, member)
- **members** - Society members/customers
- **rd_accounts** - Recurring deposit accounts
- **emi_loans** - EMI-based loans with schedules
- **postpaid_loans** - Postpaid loans with monthly interest
- **transactions** - All financial transactions
- **payment_submissions** - Customer payment requests
- **monthly_dues** - Automated dues tracking
- **expenses** - Operational expenses
- **invoices** - Generated invoices

## 🔐 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt with configurable salt rounds
- **Role-based Authorization**: Granular permission control
- **Session Management**: Secure session handling with refresh tokens
- **Input Validation**: Comprehensive request validation
- **SQL Injection Protection**: Parameterized queries
- **Rate Limiting**: API request rate limiting
- **CORS Protection**: Configurable CORS policies

## 📱 User Interface

### Dashboard
- Real-time statistics and KPIs
- Recent activity feed
- Pending approvals and alerts
- Quick action buttons

### Member Management
- Complete member profiles with KYC details
- RD account management
- Transaction history
- Loan portfolio overview

### Loan Management
- Loan application processing
- EMI schedule generation
- Payment tracking
- Interest calculations

### Financial Management
- Transaction recording
- Payment verification
- Expense tracking
- Financial reporting

## 🚀 Deployment

### Production Setup

1. **Backend Deployment**
   ```bash
   # Set production environment
   NODE_ENV=production
   
   # Use PM2 for process management
   npm install -g pm2
   pm2 start server.js --name "society-backend"
   ```

2. **Frontend Deployment**
   ```bash
   # Build for production
   npm run build
   
   # Serve with nginx or your preferred server
   ```

3. **Database**
   - Use production MongoDB instance
   - Configure automated backups
   - Set up monitoring

4. **Security**
   - Use HTTPS certificates
   - Configure firewall rules
   - Set strong JWT secrets
   - Enable audit logging

### Docker Deployment (Optional)

```bash
# Build and run with Docker Compose
docker-compose up -d
```

## 🔍 API Documentation

The backend provides comprehensive REST APIs:

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout
- `POST /api/v1/auth/refresh` - Refresh access token

### Dashboard
- `GET /api/v1/dashboard/stats` - Dashboard statistics

### Members
- `GET /api/v1/members` - List members
- `POST /api/v1/members` - Create member
- `GET /api/v1/members/:id` - Get member details
- `PUT /api/v1/members/:id` - Update member
- `DELETE /api/v1/members/:id` - Close member account

### Loans
- `GET /api/v1/loans/applications` - List loan applications
- `POST /api/v1/loans/applications` - Create loan application
- `PUT /api/v1/loans/applications/:id/approve` - Approve loan
- `PUT /api/v1/loans/applications/:id/reject` - Reject loan

### Transactions & Payments
- `GET /api/v1/transactions` - List transactions
- `POST /api/v1/transactions` - Create transaction
- `GET /api/v1/payments/submissions` - List payment submissions
- `POST /api/v1/payments/submissions` - Submit payment
- `PUT /api/v1/payments/submissions/:id/verify` - Verify payment

Full API documentation available at: `http://localhost:3001/api/v1/docs`

## 🧪 Testing

```bash
# Run backend tests
cd backend
npm test

# Run frontend tests
cd ../
npm test

# Run all tests
npm run test:all
```

## 📝 Development

### Adding New Features

1. **Backend**: Create route handlers in `backend/routes/`
2. **Frontend**: Add components in `src/components/`
3. **Database**: Update schema in `database/schema.sql`
4. **API**: Update type definitions in `src/api/types.ts`

### Code Style

- Follow TypeScript best practices
- Use ESLint and Prettier
- Write meaningful commit messages
- Add appropriate comments

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check MongoDB is running (`net start MongoDB` on Windows)
   - Verify credentials in `.env`
   - Ensure database exists (run `pnpm setup:mongodb`)

2. **Backend Won't Start**
   - Check port 3001 is available
   - Verify all environment variables
   - Check database connectivity

3. **Frontend API Errors**
   - Ensure backend is running
   - Check network connectivity
   - Verify API endpoints

### Debug Mode

Enable debug logging:
```bash
LOG_LEVEL=debug npm run dev
```

## 📞 Support

For technical support:

1. Check the troubleshooting section
2. Review application logs
3. Verify configuration settings
4. Consult API documentation

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 🗺️ Roadmap

- [ ] Mobile responsive design improvements
- [ ] PWA support for offline access
- [ ] Advanced reporting and analytics
- [ ] Integration with banking APIs
- [ ] Multi-language support (Gujarati/Hindi)
- [ ] Email/SMS notifications
- [ ] Document management system
- [ ] Advanced audit and compliance features

---

**Built with ❤️ for Cooperative Society Management**#   S o c i e t y - p r o t a l  
 