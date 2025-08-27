const express = require('express');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const remoteRoutes = require('./routes/remote');
const { authenticateToken } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 8080;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "wss:", "ws:"],
      mediaSrc: ["'self'"],
      objectSrc: ["'none'"],
      embedSrc: ["'none'"],
      fontSrc: ["'self'"],
      frameSrc: ["'none'"]
    }
  }
}));

app.use(cors({
  origin: [
    process.env.WEBAUTHN_ORIGIN || 'https://localhost:8080',
    'https://192.168.86.36:8080',
    'https://localhost:8080'
  ],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, '../client')));

// API routes
app.use('/auth', authRoutes);
app.use('/remote', remoteRoutes);

// Protected route for the main app
app.get('/app', authenticateToken, (req, res) => {
  res.sendFile(path.join(__dirname, '../client/app.html'));
});

// Landing page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

// Test page for troubleshooting
app.get('/test', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/test.html'));
});

// HTTPS test route for mobile debugging
app.get('/https-test', (req, res) => {
  res.json({
    status: 'success',
    message: 'HTTPS server is working!',
    timestamp: new Date().toISOString(),
    clientIP: req.socket.remoteAddress,
    protocol: req.protocol,
    secure: req.secure,
    headers: {
      'user-agent': req.headers['user-agent'],
      'accept': req.headers['accept']
    }
  });
});

// WebAuthn test page for security key detection
app.get('/webauthn-test', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/webauthn-test.html'));
});

// Simple test page for basic functionality
app.get('/simple-test', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/simple-test.html'));
});

// Basic functionality test page
app.get('/basic-test', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/basic-test.html'));
});

// Minimal WebAuthn test page
app.get('/minimal-webauthn-test', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/minimal-webauthn-test.html'));
});

// Create HTTPS server (required for WebAuthn and screen capture)
let server;
try {
  const options = {
    key: fs.readFileSync(process.env.HTTPS_KEY_PATH || './certs/key.pem'),
    cert: fs.readFileSync(process.env.HTTPS_CERT_PATH || './certs/cert.pem'),
    // Mobile-friendly TLS configuration
    minVersion: 'TLSv1.1',
    maxVersion: 'TLSv1.3',
    ciphers: 'ECDHE-RSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-RSA-AES128-SHA256:ECDHE-RSA-AES256-SHA384:ECDHE-RSA-AES128-SHA:ECDHE-RSA-AES256-SHA:DHE-RSA-AES128-SHA256:DHE-RSA-AES256-SHA256:DHE-RSA-AES128-SHA:DHE-RSA-AES256-SHA',
    honorCipherOrder: true,
    requestCert: false,
    rejectUnauthorized: false
  };
  server = https.createServer(options, app);
  console.log('✅ HTTPS server configured successfully with mobile-optimized settings');
} catch (error) {
  console.warn('❌ HTTPS certificates not found, falling back to HTTP (NOT RECOMMENDED FOR PRODUCTION)');
  console.warn('WebAuthn and screen capture require HTTPS to function properly');
  server = require('http').createServer(app);
}

// Socket.IO for real-time communication
const io = new Server(server, {
  cors: {
    origin: [
      process.env.WEBAUTHN_ORIGIN || 'https://localhost:8080',
      'https://192.168.86.36:8080',
      'https://localhost:8080'
    ],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Store active sessions
const activeSessions = new Map();

io.use((socket, next) => {
  // For now, allow all connections (we'll add proper auth later)
  // In production, you'd want to verify the user is authenticated
  socket.userId = socket.handshake.auth.username || 'anonymous';
  next();
});

io.on('connection', (socket) => {
  console.log(`User ${socket.userId} connected`);
  
  // Join user to their personal room
  socket.join(`user-${socket.userId}`);
  
  // Handle screen sharing offer
  socket.on('screen-share-offer', (data) => {
    const sessionId = `session-${socket.userId}-${Date.now()}`;
    activeSessions.set(sessionId, {
      hostId: socket.userId,
      socketId: socket.id,
      createdAt: Date.now()
    });
    
    socket.emit('session-created', { sessionId });
    console.log(`Screen sharing session created: ${sessionId}`);
  });
  
  // Handle WebRTC signaling
  socket.on('webrtc-offer', (data) => {
    socket.to(`user-${data.targetUserId}`).emit('webrtc-offer', {
      offer: data.offer,
      fromUserId: socket.userId
    });
  });
  
  socket.on('webrtc-answer', (data) => {
    socket.to(`user-${data.targetUserId}`).emit('webrtc-answer', {
      answer: data.answer,
      fromUserId: socket.userId
    });
  });
  
  socket.on('webrtc-ice-candidate', (data) => {
    socket.to(`user-${data.targetUserId}`).emit('webrtc-ice-candidate', {
      candidate: data.candidate,
      fromUserId: socket.userId
    });
  });
  
  // Handle remote control events
  socket.on('remote-control', (data) => {
    // In a real implementation, you'd have a native module to control the desktop
    console.log('Remote control event:', data);
    socket.to(`user-${data.targetUserId}`).emit('remote-control', data);
  });
  
  socket.on('disconnect', () => {
    console.log(`User ${socket.userId} disconnected`);
    // Clean up active sessions
    for (const [sessionId, session] of activeSessions.entries()) {
      if (session.socketId === socket.id) {
        activeSessions.delete(sessionId);
        console.log(`Session ${sessionId} cleaned up`);
      }
    }
  });
});

// Clean up old sessions periodically
setInterval(() => {
  const now = Date.now();
  for (const [sessionId, session] of activeSessions.entries()) {
    if (now - session.createdAt > 24 * 60 * 60 * 1000) { // 24 hours
      activeSessions.delete(sessionId);
      console.log(`Expired session ${sessionId} cleaned up`);
    }
  }
}, 60 * 60 * 1000); // Check every hour

server.listen(PORT, '0.0.0.0', () => {
  const protocol = server instanceof https.Server ? 'https' : 'http';
  console.log(`🚀 Secure Remote Desktop server running on ${protocol}://0.0.0.0:${PORT}`);
  console.log(`📱 Access from your phone at: ${protocol}://192.168.86.36:${PORT}`);
  console.log(`🔧 HTTPS Test endpoint: ${protocol}://192.168.86.36:${PORT}/https-test`);
  console.log('🔐 Make sure you have your Google Titan key ready for authentication');
  console.log(`🌐 Server bound to all network interfaces (0.0.0.0:${PORT})`);
});
