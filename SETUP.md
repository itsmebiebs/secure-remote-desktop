# 🚀 Secure Remote Desktop - Setup Guide

## 📋 Prerequisites

- **Node.js 16+** - [Download here](https://nodejs.org/)
- **Google Titan Security Key** - Required for authentication
- **Modern Browser** - Chrome 67+, Firefox 60+, Safari 14+, Edge 18+
- **HTTPS Connection** - Required for WebAuthn and screen capture APIs

## 🔧 Installation & Setup

### 1. Clone and Install Dependencies
```bash
cd secure-remote-desktop
npm install
```

### 2. Generate SSL Certificates
```bash
./generate-certs.sh
```

### 3. Configure Environment
```bash
cp env.example .env
# Edit .env file with your preferred settings
```

### 4. Start the Application
```bash
npm start
# or for development with auto-restart:
npm run dev
```

## 🌐 GitHub Repository Setup

### Option 1: Using the Setup Script (Recommended)
1. Create a new repository on GitHub:
   - Go to https://github.com/new
   - Name: `secure-remote-desktop`
   - Description: `Secure remote desktop application with WebRTC screen sharing and Google Titan key authentication`
   - Make it Public or Private
   - **DO NOT** initialize with README (we already have one)

2. Run the setup script:
   ```bash
   ./setup-github.sh https://github.com/YOUR_USERNAME/secure-remote-desktop.git
   ```

### Option 2: Manual Setup
```bash
git remote add origin https://github.com/YOUR_USERNAME/secure-remote-desktop.git
git branch -M main
git push -u origin main
```

## 🔐 First-Time Authentication

1. **Access the Application**
   - Open https://localhost:3000 in your browser
   - Accept the self-signed certificate warning

2. **Register Your Security Key**
   - Click "Register" tab
   - Enter a username
   - Insert your Google Titan key when prompted
   - Touch the key when it blinks
   - Complete the registration

3. **Sign In**
   - Use the same username and Titan key
   - You'll be redirected to the main application

## 📱 Mobile Access

### Same Network Access
1. Find your computer's IP address:
   ```bash
   ifconfig | grep "inet " | grep -v 127.0.0.1
   ```

2. On your phone, visit:
   ```
   https://YOUR_COMPUTER_IP:3000
   ```

3. Accept the certificate warning
4. Use your Titan key to authenticate

### Remote Access (Advanced)
For access outside your network, you'll need:
- Port forwarding on your router (port 3000)
- Dynamic DNS service
- Proper SSL certificates from a CA

## 🖥️ Using the Application

### Screen Sharing
1. Click "Start Screen Share"
2. Choose your screen or application window
3. Your screen will be accessible from mobile devices

### Remote Control
1. Enable remote control in the app
2. Use mouse/touch gestures on mobile
3. Virtual keyboard available for text input

### Quality Settings
- **Auto**: Automatically adjusts based on network conditions
- **High**: 1080p at 30fps (best quality)
- **Medium**: 720p at 30fps (balanced)
- **Low**: 480p at 15fps (best performance)

## 🛡️ Security Features

- **Hardware Authentication**: Google Titan key required
- **End-to-End Encryption**: WebRTC peer-to-peer when possible
- **HTTPS Only**: All communications encrypted
- **Rate Limiting**: Protection against brute force attacks
- **Session Management**: Automatic timeouts and cleanup

## 🔧 Configuration Options

Edit the `.env` file to customize:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Security Keys (CHANGE THESE IN PRODUCTION!)
JWT_SECRET=your-super-secret-jwt-key
SESSION_SECRET=your-session-secret-key

# WebAuthn Configuration
WEBAUTHN_RP_NAME="Secure Remote Desktop"
WEBAUTHN_RP_ID=localhost
WEBAUTHN_ORIGIN=https://localhost:3000

# HTTPS Configuration
HTTPS_KEY_PATH=./certs/key.pem
HTTPS_CERT_PATH=./certs/cert.pem

# STUN/TURN Servers
STUN_SERVER=stun:stun.l.google.com:19302
```

## 🚨 Troubleshooting

### Common Issues

**"HTTPS Required" Error**
- Make sure you're using `https://` not `http://`
- Check that certificates were generated properly

**"WebAuthn Not Supported" Error**
- Update your browser to the latest version
- Ensure you're using HTTPS

**"Connection Failed" Error**
- Check if the server is running (`npm start`)
- Verify port 3000 is not blocked by firewall
- Check browser console for detailed error messages

**Titan Key Not Recognized**
- Make sure the key is properly inserted
- Try a different USB port
- Check if the key works with other WebAuthn sites

### Debug Mode
Enable debug logging:
```bash
DEBUG=* npm start
```

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register/begin` - Start registration
- `POST /api/auth/register/complete` - Complete registration
- `POST /api/auth/login/begin` - Start login
- `POST /api/auth/login/complete` - Complete login
- `GET /api/auth/me` - Get user info

### WebSocket Events
- `screen-share-offer` - Start screen sharing session
- `webrtc-offer` - WebRTC connection offer
- `webrtc-answer` - WebRTC connection answer
- `webrtc-ice-candidate` - ICE candidate exchange
- `remote-control` - Remote control commands

## 🚀 Production Deployment

### Requirements
- **Proper SSL Certificates**: Use Let's Encrypt or commercial CA
- **Domain Name**: Configure DNS properly
- **Firewall Rules**: Open necessary ports
- **Process Manager**: Use PM2 or similar for production

### Environment Variables
```env
NODE_ENV=production
JWT_SECRET=your-production-secret-key
SESSION_SECRET=your-production-session-key
WEBAUTHN_RP_ID=yourdomain.com
WEBAUTHN_ORIGIN=https://yourdomain.com
```

### Deployment Commands
```bash
npm run build
pm2 start ecosystem.config.js
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

## 🆘 Support

- **Issues**: Create an issue on GitHub
- **Security**: Report security issues privately
- **Documentation**: Check this README and SETUP.md first

---

**Happy Remote Desktop Access! 🔐🖥️📱**