# Tech E-commerce Platform

A comprehensive full-stack e-commerce application for technology products built with React, Node.js, Express, and PostgreSQL. Features include product management, shopping cart, user authentication, admin dashboard, and EcoCash payment integration.

## Project Structure

```
tech-ecommerce/
├── backend/                 # Node.js/Express API server
│   ├── src/
│   │   ├── config/         # Database and app configuration
│   │   ├── middleware/     # Express middleware
│   │   ├── types/          # TypeScript type definitions
│   │   └── __tests__/      # Backend tests
│   ├── package.json
│   └── tsconfig.json
├── frontend/               # React frontend application
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   ├── store/          # Redux store
│   │   ├── types/          # TypeScript types
│   │   └── utils/          # Utility functions
│   ├── public/
│   ├── package.json
│   └── tsconfig.json
└── package.json            # Root package.json for scripts
```

## Features

### Customer Features

- Product catalog with search, filtering, and sorting
- Category-based browsing
- Shopping cart with real-time updates
- User registration and authentication
- Secure checkout process
- EcoCash payment integration (Zimbabwe)
- Order history and tracking
- Responsive mobile-first design

### Admin Features

- Product management (create, update, delete)
- Category management
- Order management and status updates
- User management
- Image upload for products and categories
- Analytics dashboard
- Inventory tracking

## Technology Stack

### Frontend

- **React 18** with TypeScript
- **Context API** for state management
- **React Router v6** for navigation
- **Tailwind CSS** for styling
- **Axios** for API communication
- **React Testing Library** for testing

### Backend

- **Node.js** with Express and TypeScript
- **PostgreSQL** database with pg library
- **JWT** authentication
- **Bcrypt** for password hashing
- **Multer** for file uploads
- **Winston** for logging
- **EcoCash API** integration for payments

### Testing

- **Jest** for unit and integration testing
- **React Testing Library** for frontend component testing
- **Supertest** for API endpoint testing

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v13 or higher)
- npm or yarn

### Installation

1. Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
cd YOUR_REPO_NAME
```

2. Install dependencies:

```bash
# Install all dependencies (root, backend, and frontend)
npm run install:all
```

2. Set up environment variables:

Backend - Copy and configure:

```bash
copy backend\.env.example backend\.env
```

Edit `backend/.env` with your actual values:

- Database credentials
- JWT secret key
- EcoCash API credentials
- Email SMTP settings

Frontend - Copy and configure:

```bash
copy frontend\.env.example frontend\.env
```

Edit `frontend/.env` with your backend API URL.

3. Set up the database:

```bash
# Create PostgreSQL database
createdb tech_ecommerce

# Run migrations
cd backend
npm run migrate

# (Optional) Seed with sample data
npm run seed
```

### Development

Start both frontend and backend in development mode:

```bash
npm run dev
```

Or start them separately:

```bash
# Backend (runs on port 3001 or 3002)
cd backend
npm run dev

# Frontend (runs on port 3000)
cd frontend
npm start
```

Access the application:

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001/api (or 3002 depending on your .env)

### Testing

Run all tests:

```bash
npm test
```

Run tests for specific parts:

```bash
npm run test:backend
npm run test:frontend
```

### Building for Production

```bash
# Build both frontend and backend
npm run build

# Or build separately
cd backend && npm run build
cd frontend && npm run build
```

## Environment Variables

### Backend (.env)

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=tech_ecommerce
DB_USER=postgres
DB_PASSWORD=your_secure_password

# JWT
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d

# Server
PORT=3001
NODE_ENV=development

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# EcoCash Payment
ECOCASH_API_KEY=your_ecocash_api_key
ECOCASH_BASE_URL=https://developers.ecocash.co.zw/api/ecocash_pay
ECOCASH_ENVIRONMENT=sandbox

# File Upload
UPLOAD_PATH=uploads
MAX_FILE_SIZE=5242880

# CORS
FRONTEND_URL=http://localhost:3000
```

### Frontend (.env)

```env
REACT_APP_API_URL=http://localhost:3001/api
REACT_APP_ENVIRONMENT=development
REACT_APP_PAYMENT_METHOD=ecocash
PORT=3000
```

## Default Admin Account

After running the seed script, you can login with:

- Email: admin@example.com
- Password: (check seed file or create your own)

## Project Structure Details

```
├── backend/
│   ├── src/
│   │   ├── config/           # Database configuration
│   │   ├── database/
│   │   │   ├── migrations/   # SQL migration files
│   │   │   ├── migrate.ts    # Migration runner
│   │   │   └── seed.ts       # Database seeding
│   │   ├── middleware/       # Auth, logging, error handling
│   │   ├── repositories/     # Data access layer (Repository pattern)
│   │   ├── routes/           # API route definitions
│   │   ├── services/         # Business logic layer
│   │   ├── types/            # TypeScript interfaces
│   │   ├── utils/            # Helper functions
│   │   ├── validation/       # Input validation schemas
│   │   └── __tests__/        # Backend tests
│   ├── uploads/              # User uploaded files (gitignored)
│   ├── logs/                 # Application logs (gitignored)
│   └── dist/                 # Compiled JavaScript (gitignored)
├── frontend/
│   ├── public/               # Static assets
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/         # Authentication components
│   │   │   ├── common/       # Reusable UI components
│   │   │   ├── layout/       # Layout components
│   │   │   └── products/     # Product-related components
│   │   ├── hooks/            # Custom React hooks
│   │   ├── pages/            # Page components (routes)
│   │   ├── services/         # API service layer
│   │   ├── store/            # Context/state management
│   │   ├── types/            # TypeScript interfaces
│   │   ├── utils/            # Helper functions
│   │   └── __tests__/        # Frontend tests
│   └── build/                # Production build (gitignored)
└── node_modules/             # Dependencies (gitignored)
```

## API Documentation

Base URL: `http://localhost:3001/api` (or port specified in backend/.env)

### Authentication Endpoints

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/admin/login` - Admin login
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with token

### Product Endpoints

- `GET /api/products` - Get all products (with pagination, search, filters)
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product (Admin only)
- `PUT /api/products/:id` - Update product (Admin only)
- `DELETE /api/products/:id` - Delete product (Admin only)
- `POST /api/products/:id/images` - Upload product images (Admin only)

### Category Endpoints

- `GET /api/categories` - Get all categories
- `GET /api/categories/:id` - Get category by ID
- `POST /api/categories` - Create category (Admin only)
- `PUT /api/categories/:id` - Update category (Admin only)
- `DELETE /api/categories/:id` - Delete category (Admin only)

### Cart Endpoints

- `GET /api/cart` - Get user's cart
- `POST /api/cart` - Add item to cart
- `PUT /api/cart/:id` - Update cart item quantity
- `DELETE /api/cart/:id` - Remove item from cart
- `DELETE /api/cart` - Clear entire cart

### Order Endpoints

- `GET /api/orders` - Get user's orders
- `GET /api/orders/:id` - Get order details
- `POST /api/orders` - Create new order (checkout)
- `PUT /api/orders/:id/status` - Update order status (Admin only)

### User Endpoints

- `GET /api/users/profile` - Get current user profile
- `PUT /api/users/profile` - Update user profile
- `GET /api/users` - Get all users (Admin only)

### Payment Endpoints

- `POST /api/payments/ecocash/initiate` - Initiate EcoCash payment
- `GET /api/payments/ecocash/status/:transactionId` - Check payment status

## Contributing

1. Follow the existing code style and conventions
2. Write tests for new features
3. Update documentation as needed
4. Use meaningful commit messages

## License

MIT License
