# Secure Remote Desktop

A secure remote desktop application that allows you to access and control your computer from your phone or any web browser. Features real-time screen sharing, remote control capabilities, and secure authentication.

## 🚀 Features

### ✅ **Currently Working**
- **Password-based Authentication** - Register and login with username/password
- **Real-time Screen Sharing** - View your Mac's screen on your phone in real-time
- **Mobile Browser Support** - Works on iOS Safari and Android Chrome
- **Remote Screenshots** - Take screenshots of your computer remotely
- **Remote Lock** - Lock your computer from your phone
- **HTTPS Security** - Encrypted communication with self-signed certificates
- **Rate Limiting** - Prevents abuse and ensures stable performance
- **Cross-platform** - Works on macOS (server) and any mobile device (client)

### 🔧 **Technical Features**
- **Server-side Screen Capture** - Uses macOS `screencapture` for reliable screen sharing
- **Base64 Image Encoding** - Efficient image transfer for mobile browsers
- **Socket.IO Integration** - Real-time bidirectional communication
- **Express.js Backend** - Robust Node.js server with proper error handling
- **Mobile-optimized** - Designed specifically for mobile browser compatibility

## 📱 **How It Works**

1. **Server Setup** - Run the Node.js server on your Mac
2. **Network Access** - Access from any device on the same network
3. **Authentication** - Register/login with username and password
4. **Screen Sharing** - View your Mac's screen in real-time on your phone
5. **Remote Control** - Take screenshots and lock your computer remotely

## 🛠️ **Installation & Setup**

### Prerequisites
- macOS (for server)
- Node.js 18+ 
- Any modern web browser (for client)

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/secure-remote-desktop.git
   cd secure-remote-desktop
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment**
   ```bash
   cp env.example .env
   # Edit .env with your settings
   ```

4. **Start the server**
   ```bash
   npm start
   ```

5. **Access from your phone**
   - Make sure your phone is on the same WiFi network
   - Open browser and go to: `https://YOUR_MAC_IP:8080`
   - Accept the self-signed certificate warning
   - Register/login and start screen sharing!

## 🔐 **Security Features**

- **HTTPS Encryption** - All communication is encrypted
- **Password Authentication** - Secure user registration and login
- **Rate Limiting** - Prevents abuse and DoS attacks
- **Input Validation** - Server-side validation of all inputs
- **Error Handling** - Proper error handling without information leakage

## 📋 **API Endpoints**

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user

### Remote Control
- `GET /remote/screen-frame` - Get current screen image
- `POST /remote/screenshot` - Take screenshot
- `POST /remote/lock` - Lock computer
- `GET /remote/system-info` - Get system information
- `GET /remote/health` - Health check

### WebRTC (Future)
- `POST /remote/webrtc/signal` - WebRTC signaling
- `GET /remote/webrtc/connection/:id` - Get connection data

## 🎯 **Current Status**

### ✅ **Working Features**
- User registration and login
- Real-time screen sharing (1 FPS)
- Remote screenshots
- Remote computer lock
- Mobile browser compatibility
- HTTPS security
- Rate limiting and error handling

### 🔄 **In Development**
- Mouse and keyboard remote control
- File transfer capabilities
- WebRTC peer-to-peer communication
- Google Titan key authentication (WebAuthn)

### 📝 **Planned Features**
- Multi-monitor support
- Audio streaming
- Clipboard sharing
- Wake-on-LAN support
- User management and permissions

## 🐛 **Troubleshooting**

### Common Issues

**"This site can't be reached"**
- Make sure your phone is on the same WiFi network
- Check that the server is running (`npm start`)
- Verify the IP address is correct

**"Failed to load screen image"**
- This has been fixed with the base64 encoding approach
- If you still see this, check the browser console for errors

**"Too many requests"**
- The app now has rate limiting (1 request per second max)
- Wait a moment and try again

**Certificate warnings**
- Accept the self-signed certificate warning
- This is normal for development HTTPS

## 🤝 **Contributing**

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 **License**

This project is open source and available under the MIT License.

## 🎉 **Success Story**

This application successfully demonstrates:
- Real-time screen sharing from Mac to phone
- Secure remote access over HTTPS
- Mobile browser compatibility
- Server-side screen capture
- Password-based authentication
- Rate limiting and error handling

Perfect for remote work, technical support, or just checking your computer from anywhere in your home! 🚀
