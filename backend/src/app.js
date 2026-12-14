require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const prisma = require('./config/db');

const publicRoutes = require('./routes/publicRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;

// 1. Security HTTP Headers (Helmet)
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// 2. Application Logging (Morgan)
if (process.env.NODE_ENV === 'production') {
  app.use(morgan('combined'));
} else if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  app.use(morgan('dev'));
}

// 3. Configurable Production CORS
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : ['http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000', 'http://127.0.0.1:3001'];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl, postman, server-to-server)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes('*') || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked: Origin ${origin} not allowed by security policy`), false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// 4. Body parsers with payload bounds
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// 5. Rate Limiting Protections
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // Limit each IP to 50 login attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Please try again after 15 minutes.' }
});

const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 2000, // 2000 requests per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Rate limit exceeded. Please slow down.' }
});

// Contact page messages: enough for real visitors, stops form spam.
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many messages. Please try again later or contact us on WhatsApp.' }
});

app.use('/api', generalApiLimiter);
app.use('/api/contact', contactLimiter);
app.use('/api/admin/auth/login', authLimiter);

// 6. Static uploads directory (serve /tmp/uploads first on Vercel, then bundled uploads/)
if (process.env.VERCEL) {
  app.use('/uploads', express.static('/tmp/uploads'));
}
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/', (req, res) => {
  res.json({
    success: true,
    service: 'SCAUP LINE Printing & Packaging Platform API',
    status: 'running',
    health: '/health'
  });
});

// Health check endpoints for load balancers & monitoring
const healthHandler = (req, res) => {
  res.json({
    status: 'healthy',
    environment: process.env.NODE_ENV || 'development',
    service: 'SCAUP LINE Printing & Packaging Platform API',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
};
app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

// 7. Routes
app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

// 8. Centralized Error Handling
app.use((err, req, res, next) => {
  // Handle Multer upload errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ success: false, message: 'File size exceeds maximum allowed limit (50MB).' });
    }
    return res.status(400).json({ success: false, message: `File upload error: ${err.message}` });
  }

  // Handle custom upload filter errors
  if (err.message && err.message.includes('File format not supported')) {
    return res.status(400).json({ success: false, message: err.message });
  }

  // Handle CORS errors
  if (err.message && err.message.includes('CORS blocked')) {
    return res.status(403).json({ success: false, message: err.message });
  }

  // Log error server-side
  console.error('Unhandled Server Error:', err);

  // Return clean client-facing response without leaking stack traces
  const statusCode = err.status || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {})
  });
});

// Start Server & Graceful Shutdown
let server;
if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  server = app.listen(PORT, () => {
    console.log(`🚀 SCAUP LINE Printing & Packaging Backend running on http://localhost:${PORT}`);
  });

  const gracefulShutdown = async (signal) => {
    console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
    if (server) {
      server.close(async () => {
        console.log('HTTP connection pool closed.');
        try {
          await prisma.$disconnect();
          console.log('Database connections closed cleanly.');
          process.exit(0);
        } catch (dbErr) {
          console.error('Error disconnecting database:', dbErr);
          process.exit(1);
        }
      });
    }

    setTimeout(() => {
      console.error('Graceful shutdown timed out. Forcefully exiting.');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

module.exports = app;
