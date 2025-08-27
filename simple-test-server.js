const http = require('http');
const fs = require('fs');
const path = require('path');

const server = http.createServer((req, res) => {
  console.log(`Request from: ${req.socket.remoteAddress}`);
  console.log(`Request URL: ${req.url}`);
  
  if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
      <!DOCTYPE html>
      <html>
      <head><title>Simple Test</title></head>
      <body>
        <h1>🎉 SUCCESS! Mobile connection working!</h1>
        <p>Your phone can reach this computer!</p>
        <p>Time: ${new Date().toLocaleString()}</p>
        <p>Remote IP: ${req.socket.remoteAddress}</p>
        <hr>
        <p>Now try the main app: <a href="https://192.168.86.36:3000">Secure Remote Desktop</a></p>
      </body>
      </html>
    `);
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

const PORT = 8080;
server.listen(PORT, '192.168.86.36', () => {
  console.log(`🚀 Simple test server running on http://192.168.86.36:${PORT}`);
  console.log(`📱 Test from your phone: http://192.168.86.36:${PORT}`);
});