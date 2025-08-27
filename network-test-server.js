const http = require('http');
const express = require('express');
const path = require('path');
const cors = require('cors');
const os = require('os');

const app = express();
const PORT = 8082;

// Get network interfaces
const networkInterfaces = os.networkInterfaces();
const localIP = '192.168.86.36';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'client')));

// Network info route
app.get('/network', (req, res) => {
  res.json({
    localIP: localIP,
    networkInterfaces: networkInterfaces,
    requestIP: req.socket.remoteAddress,
    requestHeaders: req.headers,
    timestamp: new Date().toISOString()
  });
});

// Simple test route
app.get('/test', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head><title>Network Test</title></head>
    <body>
      <h1>🌐 Network Test Server</h1>
      <p>Your phone can reach this computer!</p>
      <p>Time: ${new Date().toLocaleString()}</p>
      <p>Your IP: ${req.socket.remoteAddress}</p>
      <p>Computer IP: ${localIP}</p>
      <hr>
      <h2>Network Info:</h2>
      <pre>${JSON.stringify(networkInterfaces, null, 2)}</pre>
      <hr>
      <p><a href="/network">View Network Info as JSON</a></p>
      <p><a href="https://${localIP}:8080">Try HTTPS Main App</a></p>
    </body>
    </html>
  `);
});

const server = http.createServer(app);

// Try to bind to the specific interface
server.listen(PORT, localIP, () => {
  console.log(`🌐 Network test server running on http://${localIP}:${PORT}`);
  console.log(`📱 Test from your phone: http://${localIP}:${PORT}/test`);
  console.log(`📱 Network info: http://${localIP}:${PORT}/network`);
  console.log(`🔒 Main app: https://${localIP}:8080`);
});

// Error handling
server.on('error', (err) => {
  if (err.code === 'EADDRNOTAVAIL') {
    console.log(`❌ Cannot bind to ${localIP}, trying 0.0.0.0...`);
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`🌐 Network test server running on http://0.0.0.0:${PORT}`);
      console.log(`📱 Test from your phone: http://${localIP}:${PORT}/test`);
    });
  } else {
    console.error('Server error:', err);
  }
});