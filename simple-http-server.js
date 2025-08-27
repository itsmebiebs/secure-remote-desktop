const http = require('http');
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 9000; // Using a completely different port

app.use(cors());
app.use(express.json());

// Simple test page
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Simple HTTP Test</title>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; background: #f0f0f0; }
        .container { background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .success { color: #28a745; font-size: 24px; }
        .info { color: #17a2b8; }
        .warning { color: #ffc107; }
        .error { color: #dc3545; }
        .btn { background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 10px 5px; }
        .btn:hover { background: #0056b3; }
        pre { background: #f8f9fa; padding: 15px; border-radius: 5px; overflow-x: auto; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1 class="success">🎉 SUCCESS! HTTP Server Working!</h1>
        
        <h2>📱 Mobile Connection Test</h2>
        <p>If you can see this page on your phone, the basic network connection is working!</p>
        
        <h2>🌐 Connection Details</h2>
        <p><strong>Your IP:</strong> <span class="info">${req.socket.remoteAddress}</span></p>
        <p><strong>Computer IP:</strong> <span class="info">192.168.86.36</span></p>
        <p><strong>Port:</strong> <span class="info">${PORT}</span></p>
        <p><strong>Protocol:</strong> <span class="success">HTTP (Not HTTPS)</span></p>
        <p><strong>Time:</strong> <span class="info">${new Date().toLocaleString()}</span></p>
        
        <h2>🔗 Test Links</h2>
        <a href="http://192.168.86.36:8080" class="btn">Try Main App (HTTPS 8080)</a>
        <a href="http://192.168.86.36:8083" class="btn">Debug Server (HTTP 8083)</a>
        
        <h2>⚠️ Important Notes</h2>
        <ul>
          <li>Make sure you're using <strong>http://</strong> not <strong>https://</strong></li>
          <li>If Safari shows "secure connection" error, it's trying HTTPS - use HTTP!</li>
          <li>Try typing the URL manually: <code>http://192.168.86.36:9000</code></li>
        </ul>
        
        <h2>🔧 Troubleshooting</h2>
        <p>If you still can't connect:</p>
        <ol>
          <li>Check your router settings for "AP Isolation" - turn it OFF</li>
          <li>Make sure you're on the same WiFi network (not guest network)</li>
          <li>Try forgetting and rejoining the WiFi network</li>
          <li>Try a different browser (Chrome, Firefox)</li>
        </ol>
        
        <hr>
        <p class="warning"><strong>Next Step:</strong> Once this works, we'll fix the HTTPS main app!</p>
      </div>
    </body>
    </html>
  `);
});

// Ping endpoint
app.get('/ping', (req, res) => {
  res.json({
    status: 'success',
    message: 'HTTP server is working!',
    timestamp: new Date().toISOString(),
    clientIP: req.socket.remoteAddress,
    protocol: 'HTTP'
  });
});

const server = http.createServer(app);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Simple HTTP server running on port ${PORT}`);
  console.log(`📱 Test from your phone: http://192.168.86.36:${PORT}`);
  console.log(`💻 Test locally: http://localhost:${PORT}`);
  console.log(`🌐 Test from network: http://192.168.86.36:${PORT}`);
});