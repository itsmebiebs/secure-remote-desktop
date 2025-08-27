const http = require('http');
const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = 8081;

// Basic CORS for testing
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'client')));

// Simple test route
app.get('/test', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head><title>HTTP Test</title></head>
    <body>
      <h1>🎉 HTTP Server Working!</h1>
      <p>Your phone can reach this computer via HTTP!</p>
      <p>Time: ${new Date().toLocaleString()}</p>
      <p>Remote IP: ${req.socket.remoteAddress}</p>
      <hr>
      <p>Now try the HTTPS version: <a href="https://192.168.86.36:8080">Secure Remote Desktop</a></p>
    </body>
    </html>
  `);
});

// Main app route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'client/index.html'));
});

const server = http.createServer(app);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 HTTP test server running on http://192.168.86.36:${PORT}`);
  console.log(`📱 Test from your phone: http://192.168.86.36:${PORT}`);
  console.log(`📱 Test page: http://192.168.86.36:${PORT}/test`);
});