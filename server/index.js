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
app.use('/api/auth', authRoutes);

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

// Create HTTPS server (required for WebAuthn and screen capture)
let server;
try {
  const options = {
    key: fs.readFileSync(process.env.HTTPS_KEY_PATH || './certs/key.pem'),
    cert: fs.readFileSync(process.env.HTTPS_CERT_PATH || './certs/cert.pem')
  };
  server = https.createServer(options, app);
  console.log('HTTPS server configured successfully');
} catch (error) {
  console.warn('HTTPS certificates not found, falling back to HTTP (NOT RECOMMENDED FOR PRODUCTION)');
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
  // Add authentication middleware for socket connections
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication error'));
  }
  
  const jwt = require('jsonwebtoken');
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.userId;
    next();
  } catch (err) {
    next(new Error('Authentication error'));
  }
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

server.listen(PORT, '192.168.86.36', () => {
  console.log(`🚀 Secure Remote Desktop server running on ${server instanceof https.Server ? 'https' : 'http'}://localhost:${PORT}`);
  console.log(`📱 Access from your phone at: https://192.168.86.36:${PORT}`);
  console.log('🔐 Make sure you have your Google Titan key ready for authentication');
});
