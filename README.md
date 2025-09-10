# Forsate Web Platform

A comprehensive lottery platform built with modern web technologies, featuring a React frontend, Node.js backend, admin panel, and PostgreSQL database.

## Project Structure

### 🎨 Frontend

A React-based user interface for the lottery platform.

- **Technology**: React with Vite
- **Location**: `/frontend`
- **Features**: User registration, lottery participation, ticket purchasing, results viewing
- **Internationalization**: Supports Arabic and English languages
- **Port**: 3000 (development)

### ⚙️ Backend

Node.js API server handling business logic and data management.

- **Technology**: Node.js with Express
- **Location**: `/backend`
- **Features**: User authentication, lottery management, payment processing, API endpoints
- **Database**: MongoDB (primary) + PostgreSQL (lottery data)
- **Port**: 5000 (development)

### 👨‍💼 Admin Panel

Administrative interface for platform management.

- **Technology**: React with TypeScript
- **Location**: `/admin-panel`
- **Features**: User management, lottery creation, analytics, content moderation
- **Internationalization**: Supports Arabic and English languages
- **Port**: 3001 (development)

### 🗄️ Database

Dual database architecture for optimal performance.

- **PostgreSQL**: Lottery data, transactions, user profiles (via Docker)
- **MongoDB**: Application data, sessions, logs
- **Schema**: Comprehensive lottery platform schema with users, organizations, competitions, tickets, and transactions

## 🚀 Deployment Instructions

### Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose
- Git

### 1. Clone and Setup

```bash
git clone <repository-url>
cd dream_draw
```

### 2. Environment Configuration

Create `.env` files in each directory:

**Root `.env`:**

```env
DB_NAME=dream_draw
DB_USER=dream_draw_user
DB_PASSWORD=your_secure_password
```

**Backend `.env`:**

```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb://localhost:27017/dream_draw
POSTGRES_URL=postgresql://dream_draw_user:password@localhost:5432/dream_draw
JWT_SECRET=your_jwt_secret
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```

**Frontend `.env`:**

```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

**Admin Panel `.env`:**

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Database Setup

```bash
# Start PostgreSQL database
docker-compose up -d

# Initialize database schema
docker exec -i forsate_postgres psql -U dream_draw_user -d dream_draw < backend/database/schema.sql
```

### 4. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install

# Admin Panel
cd ../admin-panel
npm install
```

### 5. Build and Start Services

**Development:**

```bash
# Backend (terminal 1)
cd backend
npm run dev

# Frontend (terminal 2)
cd frontend
npm run dev

# Admin Panel (terminal 3)
cd admin-panel
npm run dev
```

**Production:**

```bash
# Build all applications
cd frontend && npm run build
cd ../admin-panel && npm run build
cd ../backend

# Start with PM2 (recommended)
npm install -g pm2
pm2 start ecosystem.config.cjs

# Or start manually
npm start
```

### 6. Access Applications

- **Frontend**: http://localhost:3000
- **Admin Panel**: http://localhost:3001
- **Backend API**: http://localhost:5000
- **Database**: localhost:5432 (PostgreSQL)

### 7. Production Deployment

1. Set up a VPS/server with Node.js and Docker
2. Configure reverse proxy (Nginx) for domain routing
3. Set up SSL certificates
4. Configure environment variables for production
5. Use PM2 for process management
6. Set up monitoring and logging

## 🔧 Additional Configuration

### PM2 Ecosystem

The project includes `ecosystem.config.cjs` for PM2 process management with environment variable support.

### Security

- Ensure all environment variables are properly set
- Use strong passwords for database connections
- Configure CORS settings for production
- Set up proper authentication and authorization

### Monitoring

- Check application logs regularly
- Monitor database performance
- Set up health checks for all services

## 📝 Notes

- The platform supports both Arabic and English languages
- Google OAuth integration is available for user authentication
- The system uses a dual database approach for optimal performance
- All services can be scaled independently

For more detailed information, refer to the individual README files in each service directory.
