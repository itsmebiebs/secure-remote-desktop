const express = require('express');
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT_HTTP = 8084;
const PORT_HTTPS = 8080;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'client')));

// Debug endpoint
app.get('/debug', (req, res) => {
  res.json({
    status: 'success',
    message: 'Hybrid server is working!',
    timestamp: new Date().toISOString(),
    clientIP: req.socket.remoteAddress,
    protocol: req.protocol,
    secure: req.secure,
    port: req.socket.localPort,
    headers: req.headers,
    userAgent: req.headers['user-agent']
  });
});

// Simple test page
app.get('/test', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Hybrid Server Test</title>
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
      </style>
    </head>
    <body>
      <div class="container">
        <h1 class="success">🎉 Hybrid Server Working!</h1>
        
        <h2>📱 Connection Details</h2>
        <p><strong>Your IP:</strong> <span class="info">${req.socket.remoteAddress}</span></p>
        <p><strong>Computer IP:</strong> <span class="info">192.168.86.36</span></p>
        <p><strong>Port:</strong> <span class="info">${req.socket.localPort}</span></p>
        <p><strong>Protocol:</strong> <span class="info">${req.protocol.toUpperCase()}</span></p>
        <p><strong>Secure:</strong> <span class="info">${req.secure ? 'Yes' : 'No'}</span></p>
        <p><strong>Time:</strong> <span class="info">${new Date().toLocaleString()}</span></p>
        
        <h2>🔗 Test Links</h2>
        <a href="http://192.168.86.36:${PORT_HTTP}/debug" class="btn">HTTP Debug (Port ${PORT_HTTP})</a>
        <a href="https://192.168.86.36:${PORT_HTTPS}/debug" class="btn">HTTPS Debug (Port ${PORT_HTTPS})</a>
        
        <h2>📱 Mobile Testing</h2>
        <p>Try both URLs on your phone:</p>
        <ul>
          <li><strong>HTTP:</strong> <code>http://192.168.86.36:${PORT_HTTP}</code></li>
          <li><strong>HTTPS:</strong> <code>https://192.168.86.36:${PORT_HTTPS}</code></li>
        </ul>
        
        <hr>
        <p class="warning"><strong>Note:</strong> This server runs both HTTP and HTTPS simultaneously!</p>
      </div>
    </body>
    </html>
  `);
});

// Create HTTP server
const httpServer = http.createServer(app);
httpServer.listen(PORT_HTTP, '0.0.0.0', () => {
  console.log(`🌐 HTTP server running on http://192.168.86.36:${PORT_HTTP}`);
});

// Create HTTPS server
let httpsServer;
try {
  const options = {
    key: fs.readFileSync('./certs/key.pem'),
    cert: fs.readFileSync('./certs/cert.pem'),
    // Very permissive TLS settings for mobile compatibility
    minVersion: 'TLSv1',
    maxVersion: 'TLSv1.3',
    ciphers: 'ALL:!aNULL:!ADH:!eNULL:!LOW:!EXP:RC4+RSA:+HIGH:+MEDIUM',
    honorCipherOrder: false,
    requestCert: false,
    rejectUnauthorized: false
  };
  
  httpsServer = https.createServer(options, app);
  httpsServer.listen(PORT_HTTPS, '0.0.0.0', () => {
    console.log(`🔒 HTTPS server running on https://192.168.86.36:${PORT_HTTPS}`);
  });
  
  console.log('✅ Both HTTP and HTTPS servers started successfully!');
  console.log(`📱 Test HTTP: http://192.168.86.36:${PORT_HTTP}/test`);
  console.log(`📱 Test HTTPS: https://192.168.86.36:${PORT_HTTPS}/test`);
  
} catch (error) {
  console.error('❌ HTTPS server failed to start:', error.message);
  console.log('🌐 Only HTTP server is running');
}