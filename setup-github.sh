#!/bin/bash

echo "🚀 Setting up GitHub repository for Secure Remote Desktop"
echo ""

# Check if repository URL is provided
if [ -z "$1" ]; then
    echo "❌ Please provide your GitHub repository URL"
    echo ""
    echo "Usage: ./setup-github.sh https://github.com/YOUR_USERNAME/secure-remote-desktop.git"
    echo ""
    echo "Steps to get the URL:"
    echo "1. Go to https://github.com/new"
    echo "2. Repository name: secure-remote-desktop"
    echo "3. Description: Secure remote desktop application with screen sharing"
    echo "4. Make it Public (or Private)"
    echo "5. Click 'Create repository'"
    echo "6. Copy the repository URL"
    echo ""
    exit 1
fi

REPO_URL=$1

echo "📋 Adding remote repository: $REPO_URL"
git remote add origin $REPO_URL

echo "📤 Pushing to GitHub..."
git push -u origin master

echo ""
echo "✅ Success! Your repository is now on GitHub:"
echo "   $REPO_URL"
echo ""
echo "🎉 Your secure remote desktop app is now available on GitHub!"
echo "   You can share this with others or continue development."
echo ""