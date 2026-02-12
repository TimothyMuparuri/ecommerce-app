# 🚀 Tech E-commerce System Startup Guide

## Prerequisites

Before starting the system, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
- **PostgreSQL** (v13 or higher) - [Download here](https://www.postgresql.org/download/)
- **npm** (comes with Node.js) or **yarn**

## 📋 Step-by-Step Setup

### 1. Install Dependencies

First, install all project dependencies:

```bash
# Install all dependencies for root, backend, and frontend
npm run install:all
```

### 2. Database Setup

#### Option A: Using PostgreSQL (Recommended)

1. **Install PostgreSQL** if not already installed
2. **Start PostgreSQL service**:

   ```bash
   # Windows (if installed as service)
   net start postgresql-x64-13

   # macOS (using Homebrew)
   brew services start postgresql

   # Linux (Ubuntu/Debian)
   sudo systemctl start postgresql
   ```

3. **Create the database**:

   ```bash
   # Connect to PostgreSQL
   psql -U postgres

   # Create database
   CREATE DATABASE tech_ecommerce;

   # Create user (optional, or use existing postgres user)
   CREATE USER ecommerce_user WITH PASSWORD 'password';
   GRANT ALL PRIVILEGES ON DATABASE tech_ecommerce TO ecommerce_user;

   # Exit psql
   \q
   ```

4. **Run database migrations**:

   ```bash
   cd backend
   npm run migrate
   ```

5. **Seed the database with sample data**:
   ```bash
   npm run seed
   ```

#### Option B: Using Docker (Alternative)

If you prefer Docker for PostgreSQL:

```bash
# Run PostgreSQL in Docker
docker run --name tech-ecommerce-db \
  -e POSTGRES_DB=tech_ecommerce \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 \
  -d postgres:13

# Wait a few seconds for the container to start, then run migrations
cd backend
npm run migrate
npm run seed
```

### 3. Environment Configuration

The environment files are already configured, but you may want to customize them:

#### Backend Environment (`backend/.env`)

```bash
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=tech_ecommerce
DB_USER=postgres
DB_PASSWORD=password

# JWT Configuration (change for production)
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=7d

# Server Configuration
PORT=3001
NODE_ENV=development

# For production, configure real email and Stripe keys
```

#### Frontend Environment (create `frontend/.env`)

```bash
# Create frontend environment file
echo "REACT_APP_API_URL=http://localhost:3001/api" > frontend/.env
```

## 🎯 Starting the System

### Option 1: Start Everything Together (Recommended)

```bash
# Start both backend and frontend simultaneously
npm run dev
```

This will start:

- **Backend API** on `http://localhost:3001`
- **Frontend React app** on `http://localhost:3000`

### Option 2: Start Services Separately

```bash
# Terminal 1: Start Backend
npm run dev:backend

# Terminal 2: Start Frontend
npm run dev:frontend
```

## 🌐 Accessing the Application

Once started, you can access:

- **Frontend (Customer Site)**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **API Health Check**: http://localhost:3001/health
- **Admin Panel**: http://localhost:3000/admin (when implemented)

## 🧪 Running Tests

```bash
# Run all tests
npm test

# Run backend tests only
npm run test:backend

# Run frontend tests only
npm run test:frontend
```

## 📊 Database Management Commands

```bash
cd backend

# Run migrations
npm run migrate

# Seed database with sample data
npm run seed

# Reset database (drop and recreate)
npm run db:reset
```

## 🔧 Troubleshooting

### Common Issues and Solutions

#### 1. Database Connection Failed

```
Error: password authentication failed for user "postgres"
```

**Solutions:**

- Ensure PostgreSQL is running
- Check database credentials in `backend/.env`
- Verify database exists: `psql -U postgres -l`
- Reset PostgreSQL password if needed

#### 2. Port Already in Use

```
Error: listen EADDRINUSE: address already in use :::3001
```

**Solutions:**

- Kill process using the port: `npx kill-port 3001`
- Change port in `backend/.env`: `PORT=3002`

#### 3. Module Not Found Errors

```
Error: Cannot find module 'xyz'
```

**Solutions:**

- Reinstall dependencies: `npm run install:all`
- Clear npm cache: `npm cache clean --force`
- Delete node_modules and reinstall

#### 4. Frontend Can't Connect to Backend

```
Network Error: Request failed with status code 500
```

**Solutions:**

- Ensure backend is running on port 3001
- Check CORS configuration in backend
- Verify API URL in frontend environment

## 🚀 Production Deployment

### Build for Production

```bash
# Build both frontend and backend
npm run build

# Or build separately
npm run build:backend
npm run build:frontend
```

### Environment Setup for Production

1. **Update environment variables** for production:

   - Set strong JWT secret
   - Configure real database credentials
   - Set up real email service (SMTP)
   - Configure Stripe with live keys
   - Set NODE_ENV=production

2. **Database Setup**:

   - Use managed PostgreSQL service (AWS RDS, Google Cloud SQL, etc.)
   - Run migrations on production database
   - Set up database backups

3. **Deployment Options**:
   - **Heroku**: Easy deployment with PostgreSQL addon
   - **Vercel/Netlify**: For frontend, separate backend deployment
   - **AWS/Google Cloud**: Full control with EC2/Compute Engine
   - **Docker**: Containerized deployment

## 📝 Development Workflow

1. **Start the development servers**: `npm run dev`
2. **Make changes** to frontend (React) or backend (Node.js) code
3. **Hot reload** will automatically refresh the application
4. **Run tests** to ensure everything works: `npm test`
5. **Commit changes** when ready

## 🎯 Key Features Available

- ✅ **Product Catalog**: Browse and search products
- ✅ **User Authentication**: Register, login, profile management
- ✅ **Shopping Cart**: Add products, manage quantities
- ✅ **Checkout Process**: Complete order workflow
- ✅ **Admin Panel**: Product and order management
- ✅ **Store Locator**: Find physical store locations
- ✅ **Responsive Design**: Works on all devices

## 📞 Getting Help

If you encounter issues:

1. Check the **troubleshooting section** above
2. Review the **TEST_STATUS_SUMMARY.md** for known issues
3. Check application logs in the terminal
4. Verify all prerequisites are installed correctly

## 🎉 Success Indicators

You'll know the system is running correctly when:

- ✅ Backend health check returns: http://localhost:3001/health
- ✅ Frontend loads without errors: http://localhost:3000
- ✅ Database connection is successful (no connection errors in backend logs)
- ✅ You can navigate between pages on the frontend
- ✅ API calls work (check browser network tab)

Happy coding! 🚀
