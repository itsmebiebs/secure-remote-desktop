#!/bin/bash

echo "🚀 Setting up GitHub repository for Secure Remote Desktop"
echo ""
echo "📋 Follow these steps:"
echo ""
echo "1. Go to https://github.com/new"
echo "2. Repository name: secure-remote-desktop"
echo "3. Description: Secure remote desktop application with WebRTC screen sharing and Google Titan key authentication"
echo "4. Make it Public (or Private if you prefer)"
echo "5. DO NOT initialize with README (we already have one)"
echo "6. Click 'Create repository'"
echo ""
echo "7. Copy the repository URL (it will look like: https://github.com/yourusername/secure-remote-desktop.git)"
echo ""
echo "8. Run this command with your repository URL:"
echo "   ./setup-github.sh YOUR_REPOSITORY_URL"
echo ""

if [ $# -eq 1 ]; then
    REPO_URL=$1
    echo "🔗 Setting up remote origin with: $REPO_URL"
    
    # Add remote origin
    git remote add origin $REPO_URL
    
    # Push to GitHub
    echo "📤 Pushing code to GitHub..."
    git branch -M main
    git push -u origin main
    
    echo ""
    echo "✅ Success! Your code is now on GitHub at: $REPO_URL"
    echo ""
    echo "🔐 Next steps:"
    echo "1. Visit your repository on GitHub"
    echo "2. Test the application by running: npm start"
    echo "3. Access it at: https://localhost:3000"
    echo "4. Use your Google Titan key to authenticate"
    echo ""
    echo "📱 For mobile testing:"
    echo "- Make sure your phone is on the same network"
    echo "- Visit https://YOUR_COMPUTER_IP:3000"
    echo "- Accept the self-signed certificate warning"
    echo "- Use your Titan key for authentication"
else
    echo "❌ Please provide the repository URL as an argument"
    echo "Example: ./setup-github.sh https://github.com/yourusername/secure-remote-desktop.git"
fi