const http = require('http');
const express = require('express');
const cors = require('cors');
const os = require('os');

const app = express();
const PORT = 8083;

app.use(cors());
app.use(express.json());

// Get all network info
app.get('/', (req, res) => {
  const networkInterfaces = os.networkInterfaces();
  const localIP = '192.168.86.36';
  
  res.send(`
    <!DOCTYPE html>
    <html>
    <head><title>Debug Server</title></head>
    <body>
      <h1>🔧 Debug Server</h1>
      <p>Time: ${new Date().toLocaleString()}</p>
      <p>Your IP: ${req.socket.remoteAddress}</p>
      <p>Computer IP: ${localIP}</p>
      <hr>
      <h2>Network Interfaces:</h2>
      <pre>${JSON.stringify(networkInterfaces, null, 2)}</pre>
      <hr>
      <h2>Test Links:</h2>
      <ul>
        <li><a href="http://${localIP}:8083">This page (HTTP 8083)</a></li>
        <li><a href="https://${localIP}:8080">Main App (HTTPS 8080)</a></li>
        <li><a href="http://${localIP}:8082">Network Test (HTTP 8082)</a></li>
      </ul>
      <hr>
      <h2>Quick Tests:</h2>
      <p><a href="/ping">Ping Test</a></p>
      <p><a href="/headers">Request Headers</a></p>
    </body>
    </html>
  `);
});

app.get('/ping', (req, res) => {
  res.json({
    status: 'pong',
    timestamp: new Date().toISOString(),
    clientIP: req.socket.remoteAddress,
    userAgent: req.headers['user-agent']
  });
});

app.get('/headers', (req, res) => {
  res.json({
    headers: req.headers,
    clientIP: req.socket.remoteAddress,
    timestamp: new Date().toISOString()
  });
});

// Try multiple binding methods
const server = http.createServer(app);

// Method 1: Bind to specific IP
server.listen(PORT, '192.168.86.36', () => {
  console.log(`🔧 Debug server running on http://192.168.86.36:${PORT}`);
  console.log(`📱 Test from phone: http://192.168.86.36:${PORT}`);
}).on('error', (err) => {
  console.log(`❌ Method 1 failed: ${err.message}`);
  
  // Method 2: Bind to all interfaces
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🔧 Debug server running on http://0.0.0.0:${PORT}`);
    console.log(`📱 Test from phone: http://192.168.86.36:${PORT}`);
  }).on('error', (err2) => {
    console.log(`❌ Method 2 failed: ${err2.message}`);
    
    // Method 3: Bind to localhost
    server.listen(PORT, 'localhost', () => {
      console.log(`🔧 Debug server running on http://localhost:${PORT}`);
      console.log(`📱 Test from phone: http://192.168.86.36:${PORT}`);
    });
  });
});