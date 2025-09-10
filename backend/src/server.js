import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Import configurations and middleware
import { connectDB } from './config/postgres.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import migrationService from './services/migrationService.js';

// Import routes
import authRoutes from './routes/auth.js';
import userAuthRoutes from './routes/userAuth.js';
import userProfileRoutes from './routes/userProfile.js';
import ticketPurchaseRoutes from './routes/ticketPurchase.js';
import userRoutes from './routes/users.js';
import orderRoutes from './routes/orders.js';
import competitionRoutes from './routes/competitions.js';
import ticketRoutes from './routes/tickets.js';
import adminRoutes from './routes/admin.js';
import paymentRoutes from './routes/payments.js';
import orgAuthRoutes from './routes/orgAuth.js';
import orgCompetitionRoutes from './routes/orgCompetitionRoutes.js';
import organizationRoutes from './routes/organizations.js';
import uploadRoutes from './routes/uploadRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import emailSettingsRoutes from './routes/emailSettings.js';
import competitionStatusRoutes from './routes/competitionStatus.js';

// Import the new page routes
import adminPageRoutes from './routes/admin/pages.js';
import migrationRoutes from './routes/migrationRoutes.js';
import publicPageRoutes from './routes/public/pages.js';
import adminUploadRoutes from './routes/admin/upload.js';
import adminMenuRoutes from './routes/admin/menus.js';
import adminMigrationRoutes from './routes/admin/migrations.js';

// Load environment variables
console.log('🔧 Loading environment variables...');
console.log('🔧 NODE_ENV:', process.env.NODE_ENV);
if (process.env.NODE_ENV === 'production') {
  console.log('🔧 Loading .env.production file...');
  dotenv.config({ path: '.env.production' });
} else {
  console.log('🔧 Loading default .env file...');
  dotenv.config();
}
console.log('🔧 DB_HOST:', process.env.DB_HOST);
console.log('🔧 DB_NAME:', process.env.DB_NAME);
console.log('🔧 DB_USER:', process.env.DB_USER);

const app = express();
const PORT = process.env.PORT || 5000;

// Database and Migration Initialization
async function initializeDatabase() {
  try {
    console.log('🔧 Initializing database...');

    // Connect to Database
    await connectDB();

    // Run migrations
    console.log('🔄 Running database migrations...');
    await migrationService.initializeOnStartup();

    console.log('✅ Database initialization completed');
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);

    if (process.env.NODE_ENV === 'production') {
      console.error('💥 Exiting due to database initialization failure in production');
      process.exit(1);
    } else {
      console.warn('⚠️  Continuing in development mode despite database initialization failure');
    }
  }
}

// Database initialization without migrations
async function initializeDatabaseWithoutMigrations() {
  try {
    console.log('🔧 Initializing database connection...');
    // Connect to Database only
    await connectDB();
    console.log('✅ Database connection established');
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    if (process.env.NODE_ENV === 'production') {
      console.error('💥 Exiting due to database connection failure in production');
      process.exit(1);
    } else {
      console.warn('⚠️  Continuing in development mode despite database connection failure');
    }
  }
}

// Initialize database without migrations
initializeDatabaseWithoutMigrations();

// Security middleware
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: false, // Disable CORP for image loading
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https:"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https://api.forsate.com", "https://forsate.com", "https://www.forsate.com"],
      connectSrc: ["'self'", "https://api.forsate.com", "https://forsate.com", "https://www.forsate.com"],
    },
  },
}));

// Rate limiting - temporarily disabled for debugging
// if (process.env.NODE_ENV !== 'development') {
//   const limiter = rateLimit({
//     windowMs: (process.env.RATE_LIMIT_WINDOW || 5) * 60 * 1000, // 5 minutes
//     max: process.env.RATE_LIMIT_MAX_REQUESTS || 1000, // 1000 requests in prod
//     message: {
//       error: 'Too many requests from this IP, please try again later.',
//     }
//   });
//   app.use('/api/', limiter);
// } else {
  console.log('🔧 Rate limiting disabled for debugging');
// }

// CORS configuration - More permissive for development
const corsOptions = {
  origin: function (origin, callback) {
    console.log(`🔍 CORS check for origin: ${origin}`);
    
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    // In development, be more permissive - allow all localhost, 127.0.0.1, and forsate.loc
    if (process.env.NODE_ENV !== 'production') {
      if (origin.includes('localhost') || origin.includes('127.0.0.1') || origin.includes('forsate.loc')) {
        console.log(`✅ CORS allowed origin (dev mode): ${origin}`);
        return callback(null, true);
      }
    }

    const allowedOrigins = process.env.NODE_ENV === 'production'
      ? [
          'https://dreamdraw.jo',
          'https://www.dreamdraw.jo',
          'https://admin.dreamdraw.jo',
          'https://forsate.com',
          'https://www.forsate.com',
          'https://admin.forsate.com',
          'http://forsate.com',
          'http://www.forsate.com',
          'http://admin.forsate.com',
          'https://forsate.com',
          'https://admin.forsate.com',
          'http://localhost:3001',  // Admin Panel localhost for production testing
          'http://localhost:3010',  // Frontend localhost for production testing
          'http://localhost:3011',  // Additional admin panel port
          'https://forsate.com',     // Local development domain
          process.env.FRONTEND_URL,
          process.env.ADMIN_URL
        ].filter(Boolean)
      : [
          'http://localhost:3010',  // Frontend localhost
          'http://localhost:3011',  // Admin Panel localhost
          'http://127.0.0.1:3010',  // Frontend 127.0.0.1
          'http://127.0.0.1:3011',  // Admin Panel 127.0.0.1
          'https://forsate.com',  // Production Frontend
          'https://admin.forsate.com',  // Production Admin Panel
          'https://www.forsate.com',  // Additional Frontend
          'http://forsate.loc',  // Local development frontend
          'http://admin.forsate.loc',  // Local development admin panel
          process.env.FRONTEND_URL,
          process.env.ADMIN_URL,
          'http://95.216.90.219:3010',  // Server Frontend
          'http://95.216.90.219:3011',  // Server Admin Panel
          'https://forsate.com',  // Local development domain
          'https://admin.forsate.com',  // Local admin panel domain
        ];

    if (allowedOrigins.indexOf(origin) !== -1) {
      console.log(`✅ CORS allowed origin: ${origin}`);
      callback(null, true);
    } else {
      console.log(`❌ CORS blocked origin: ${origin}`);
      console.log(`📋 Allowed origins:`, allowedOrigins);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'Cache-Control',
    'X-Access-Token',
    'X-Forwarded-For',
    'X-Real-IP'
  ],
  exposedHeaders: ['X-Total-Count', 'X-Page-Count']
};
app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Compression middleware
app.use(compression());

// Static file serving for uploads with CORS headers
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve static files from uploads directory (fixed path)
app.use('/uploads', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Cache-Control', 'public, max-age=31536000'); // 1 year cache
  res.removeHeader('Cross-Origin-Resource-Policy'); // Remove restrictive CORP header
  next();
}, express.static(path.join(__dirname, '../uploads'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.webp') || filePath.endsWith('.jpg') || filePath.endsWith('.jpeg') || filePath.endsWith('.png') || filePath.endsWith('.gif')) {
      res.setHeader('Content-Type', filePath.endsWith('.webp') ? 'image/webp' :
                    filePath.endsWith('.jpg') || filePath.endsWith('.jpeg') ? 'image/jpeg' :
                    filePath.endsWith('.png') ? 'image/png' : 'image/gif');
    }
  }
}));

// Serve favicon
app.get('/favicon.ico', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/favicon.svg'), {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=86400' // 1 day cache
    }
  });
});

// Serve static files from public directory (new approach)
app.use('/public', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Cache-Control', 'public, max-age=31536000'); // 1 year cache
  res.removeHeader('Cross-Origin-Resource-Policy'); // Remove restrictive CORP header
  next();
}, express.static(path.join(__dirname, '../../public'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.webp') || filePath.endsWith('.jpg') || filePath.endsWith('.jpeg') || filePath.endsWith('.png') || filePath.endsWith('.gif')) {
      res.setHeader('Content-Type', filePath.endsWith('.webp') ? 'image/webp' :
                    filePath.endsWith('.jpg') || filePath.endsWith('.jpeg') ? 'image/jpeg' :
                    filePath.endsWith('.png') ? 'image/png' : 'image/gif');
    }
  }
}));

// Serve images directly from /images path
app.use('/images', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Cache-Control', 'public, max-age=31536000'); // 1 year cache
  res.removeHeader('Cross-Origin-Resource-Policy'); // Remove restrictive CORP header
  next();
}, express.static(path.join(__dirname, '../uploads'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.webp') || filePath.endsWith('.jpg') || filePath.endsWith('.jpeg') || filePath.endsWith('.png') || filePath.endsWith('.gif') || filePath.endsWith('.svg')) {
      res.setHeader('Content-Type', filePath.endsWith('.webp') ? 'image/webp' :
                    filePath.endsWith('.jpg') || filePath.endsWith('.jpeg') ? 'image/jpeg' :
                    filePath.endsWith('.png') ? 'image/png' :
                    filePath.endsWith('.svg') ? 'image/svg+xml' : 'image/gif');
    }
  }
}));

// Serve chance-images directly from /chance-images path
app.use('/chance-images', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Cache-Control', 'public, max-age=31536000'); // 1 year cache
  res.removeHeader('Cross-Origin-Resource-Policy'); // Remove restrictive CORP header
  next();
}, express.static(path.join(__dirname, '../uploads/chance-images'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.webp') || filePath.endsWith('.jpg') || filePath.endsWith('.jpeg') || filePath.endsWith('.png') || filePath.endsWith('.gif') || filePath.endsWith('.svg')) {
      res.setHeader('Content-Type', filePath.endsWith('.webp') ? 'image/webp' :
                    filePath.endsWith('.jpg') || filePath.endsWith('.jpeg') ? 'image/jpeg' :
                    filePath.endsWith('.png') ? 'image/png' :
                    filePath.endsWith('.svg') ? 'image/svg+xml' : 'image/gif');
    }
  }
}));

// Logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Dream Draw API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// Proxy image route for serving images with CORS
app.get('/api/proxy-image', (req, res) => {
  const { url } = req.query;
  
  if (!url) {
    return res.status(400).json({ error: 'URL parameter is required' });
  }
  
  // Decode the URL
  const decodedUrl = decodeURIComponent(url);
  
  // Construct the full path to the image
  const imagePath = path.join(__dirname, '../uploads', decodedUrl);
  
  // Set CORS headers
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Cache-Control', 'public, max-age=31536000'); // 1 year cache
  
  // Send the file
  res.sendFile(imagePath, (err) => {
    if (err) {
      console.error('Error serving proxy image:', err.message);
      res.status(404).json({ error: 'Image not found' });
    }
  });
});

// API Routes
const API_PREFIX = `/api/${process.env.API_VERSION || 'v1'}`;

app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/user/auth`, userAuthRoutes);
app.use(`${API_PREFIX}/user`, userProfileRoutes);
app.use(`${API_PREFIX}/ticket-purchase`, ticketPurchaseRoutes);
app.use(`${API_PREFIX}/users`, userRoutes);
app.use(`${API_PREFIX}/orders`, orderRoutes);
app.use(`${API_PREFIX}/competitions`, competitionRoutes);
app.use(`${API_PREFIX}/tickets`, ticketRoutes);
app.use(`${API_PREFIX}/admin`, adminRoutes);
app.use(`${API_PREFIX}/payments`, paymentRoutes);
app.use(`${API_PREFIX}/org/auth`, orgAuthRoutes);
app.use(`${API_PREFIX}/org/competitions`, orgCompetitionRoutes);
app.use(`${API_PREFIX}/organizations`, organizationRoutes);
app.use(`${API_PREFIX}/upload`, uploadRoutes);
app.use(`${API_PREFIX}/public`, publicRoutes);
app.use(`${API_PREFIX}/admin/email-settings`, emailSettingsRoutes);
app.use(`${API_PREFIX}/competition-status`, competitionStatusRoutes);

// Add the new page routes
app.use(`${API_PREFIX}/admin/pages`, adminPageRoutes);
app.use(`${API_PREFIX}/public/pages`, publicPageRoutes);

// Add admin upload routes
app.use(`${API_PREFIX}/admin/upload`, adminUploadRoutes);

// Add admin menu routes
app.use(`${API_PREFIX}/admin/menus`, adminMenuRoutes);

// Add admin migration routes
app.use(`${API_PREFIX}/admin/migrations`, adminMigrationRoutes);

// Add migration routes (legacy)
app.use(`${API_PREFIX}/admin/migrations-legacy`, migrationRoutes);

// API Health check endpoint
app.get(`${API_PREFIX}/health`, (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Dream Draw API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    version: process.env.API_VERSION || 'v1'
  });
});

// Welcome route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Dream Draw API',
    version: process.env.API_VERSION || 'v1',
    documentation: `${req.protocol}://${req.get('host')}/api/docs`,
  });
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Dream Draw API Server running on port ${PORT}`);
  console.log(`📱 Environment: ${process.env.NODE_ENV}`);
  const baseUrl = process.env.NODE_ENV === 'production' ? 'https://forsate.com' : `http://localhost:${PORT}`;
  console.log(`🔗 API Base URL: ${baseUrl}${API_PREFIX}`);
});

export default app;
