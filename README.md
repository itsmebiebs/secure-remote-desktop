# Secure Remote Desktop

A secure remote desktop application featuring WebRTC-based screen sharing with Google Titan key authentication for enhanced security.

## Features

- 🔒 **Google Titan Key Authentication** - Hardware-based security for secure access
- 🖥️ **Real-time Screen Sharing** - WebRTC-powered screen capture and streaming
- 📱 **Mobile-Friendly** - Access your desktop from your phone or tablet
- 🛡️ **End-to-End Encryption** - Secure communication channels
- ⚡ **Low Latency** - Direct peer-to-peer connections when possible
- 🔐 **Session Management** - Secure session handling with automatic timeouts

## Security

This application prioritizes security with multiple layers of protection:

- **Hardware Security Keys**: Google Titan key requirement for authentication
- **WebAuthn/FIDO2**: Modern authentication standards
- **JWT Tokens**: Secure session management
- **HTTPS Only**: All communications encrypted in transit
- **Rate Limiting**: Protection against brute force attacks
- **Input Validation**: Comprehensive request validation

## Quick Start

1. Clone the repository
2. Install dependencies: `npm run install-all`
3. Set up environment variables (see `.env.example`)
4. Start the server: `npm run dev`
5. Access the application at `https://localhost:3000`

## Requirements

- Node.js 16+
- Google Titan security key
- Modern browser with WebRTC support
- HTTPS (required for WebAuthn and screen capture)

## Architecture

- **Backend**: Node.js with Express and Socket.IO
- **Frontend**: Vanilla JavaScript with WebRTC
- **Authentication**: WebAuthn with Google Titan key
- **Communication**: WebSockets for signaling, WebRTC for media

## License

MIT License - see LICENSE file for details.
