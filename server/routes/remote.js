const express = require('express');
const router = express.Router();

// Store active connections
const connections = new Map();

// Rate limiting for screen capture
const screenCaptureRequests = new Map();
const MAX_REQUESTS_PER_MINUTE = 60; // 1 request per second max

// Rate limiting middleware for screen capture
const rateLimitScreenCapture = (req, res, next) => {
    const clientIP = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    
    if (!screenCaptureRequests.has(clientIP)) {
        screenCaptureRequests.set(clientIP, []);
    }
    
    const requests = screenCaptureRequests.get(clientIP);
    
    // Remove old requests
    const recentRequests = requests.filter(timestamp => timestamp > oneMinuteAgo);
    screenCaptureRequests.set(clientIP, recentRequests);
    
    if (recentRequests.length >= MAX_REQUESTS_PER_MINUTE) {
        return res.status(429).json({ 
            error: 'Too many requests from this IP. Please try again later.',
            retryAfter: Math.ceil((recentRequests[0] + 60000 - now) / 1000)
        });
    }
    
    // Add current request
    recentRequests.push(now);
    screenCaptureRequests.set(clientIP, recentRequests);
    
    next();
};

// WebRTC signaling endpoint
router.post('/webrtc/signal', (req, res) => {
    try {
        const { type, data, connectionId } = req.body;
        
        console.log(`WebRTC signal received: ${type} for connection ${connectionId}`);
        
        // Store connection data
        if (!connections.has(connectionId)) {
            connections.set(connectionId, {});
        }
        
        const connection = connections.get(connectionId);
        
        switch (type) {
            case 'offer':
                connection.offer = data;
                break;
            case 'answer':
                connection.answer = data;
                break;
            case 'ice-candidate':
                if (!connection.iceCandidates) {
                    connection.iceCandidates = [];
                }
                connection.iceCandidates.push(data);
                break;
        }
        
        res.json({ success: true, message: 'Signal processed' });
        
    } catch (error) {
        console.error('WebRTC signal error:', error);
        res.status(500).json({ error: 'Failed to process signal' });
    }
});

// Get WebRTC connection data
router.get('/webrtc/connection/:id', (req, res) => {
    try {
        const { id } = req.params;
        const connection = connections.get(id);
        
        if (!connection) {
            return res.status(404).json({ error: 'Connection not found' });
        }
        
        res.json({
            offer: connection.offer,
            answer: connection.answer,
            iceCandidates: connection.iceCandidates || []
        });
        
    } catch (error) {
        console.error('Get connection error:', error);
        res.status(500).json({ error: 'Failed to get connection' });
    }
});

// Lock computer endpoint
router.post('/lock', (req, res) => {
    try {
        console.log('Lock computer command received');
        
        // On macOS, use the 'pmset' command to lock the screen
        const { exec } = require('child_process');
        
        exec('pmset displaysleepnow', (error, stdout, stderr) => {
            if (error) {
                console.error('Lock command error:', error);
                res.status(500).json({ error: 'Failed to lock computer' });
                return;
            }
            
            console.log('Computer locked successfully');
            res.json({ success: true, message: 'Computer locked' });
        });
        
    } catch (error) {
        console.error('Lock endpoint error:', error);
        res.status(500).json({ error: 'Failed to lock computer' });
    }
});

// Screenshot endpoint
router.post('/screenshot', (req, res) => {
    try {
        console.log('Screenshot command received');
        
        // On macOS, use the 'screencapture' command
        const { exec } = require('child_process');
        const filename = `screenshot-${Date.now()}.png`;
        const filepath = `/tmp/${filename}`;
        
        exec(`screencapture -x "${filepath}"`, (error, stdout, stderr) => {
            if (error) {
                console.error('Screenshot error:', error);
                res.status(500).json({ error: 'Failed to take screenshot' });
                return;
            }
            
            console.log('Screenshot taken successfully:', filepath);
            res.json({ 
                success: true, 
                message: 'Screenshot taken',
                filepath: filepath,
                filename: filename
            });
        });
        
    } catch (error) {
        console.error('Screenshot endpoint error:', error);
        res.status(500).json({ error: 'Failed to take screenshot' });
    }
});

// Start continuous screen capture
router.post('/start-capture', (req, res) => {
    try {
        console.log('Starting continuous screen capture...');
        
        // For now, just acknowledge the request
        // In a full implementation, you'd start a background process
        res.json({ 
            success: true, 
            message: 'Screen capture started',
            captureId: `capture-${Date.now()}`
        });
        
    } catch (error) {
        console.error('Start capture error:', error);
        res.status(500).json({ error: 'Failed to start capture' });
    }
});

// Get current screen frame
router.get('/screen-frame', rateLimitScreenCapture, (req, res) => {
    try {
        console.log('Screen frame requested from IP:', req.ip || req.connection.remoteAddress);
        
        // On macOS, capture a single frame
        const { exec } = require('child_process');
        const filename = `frame-${Date.now()}.png`;
        const filepath = `/tmp/${filename}`;
        
        exec(`screencapture -x "${filepath}"`, (error, stdout, stderr) => {
            if (error) {
                console.error('Screen frame error:', error);
                res.status(500).json({ error: 'Failed to capture screen frame' });
                return;
            }
            
            // Check if file was created and has content
            const fs = require('fs');
            fs.stat(filepath, (statError, stats) => {
                if (statError || !stats || stats.size === 0) {
                    console.error('Screen frame file error:', statError || 'File is empty');
                    res.status(500).json({ error: 'Screen frame file is empty or missing' });
                    return;
                }
                
                console.log(`Screen frame captured: ${filepath} (${stats.size} bytes)`);
                
                // Read the file and convert to base64
                fs.readFile(filepath, (readError, data) => {
                    if (readError) {
                        console.error('File read error:', readError);
                        res.status(500).json({ error: 'Failed to read image file' });
                        // Clean up file
                        fs.unlink(filepath, () => {});
                        return;
                    }
                    
                    // Convert to base64
                    const base64Image = data.toString('base64');
                    const dataUrl = `data:image/png;base64,${base64Image}`;
                    
                    console.log(`Image converted to base64, size: ${base64Image.length} characters`);
                    
                    // Send as JSON with base64 data
                    res.json({
                        success: true,
                        imageData: dataUrl,
                        size: stats.size,
                        timestamp: Date.now()
                    });
                    
                    // Clean up file
                    fs.unlink(filepath, (unlinkErr) => {
                        if (unlinkErr) console.error('Failed to delete temp file:', unlinkErr);
                    });
                });
            });
        });
        
    } catch (error) {
        console.error('Screen frame endpoint error:', error);
        res.status(500).json({ error: 'Failed to get screen frame' });
    }
});

// Get system info
router.get('/system-info', (req, res) => {
    try {
        const { exec } = require('child_process');
        
        // Get basic system information
        exec('system_profiler SPHardwareDataType -json', (error, stdout, stderr) => {
            if (error) {
                console.error('System info error:', error);
                res.status(500).json({ error: 'Failed to get system info' });
                return;
            }
            
            try {
                const systemInfo = JSON.parse(stdout);
                res.json({
                    success: true,
                    systemInfo: systemInfo
                });
            } catch (parseError) {
                res.status(500).json({ error: 'Failed to parse system info' });
            }
        });
        
    } catch (error) {
        console.error('System info endpoint error:', error);
        res.status(500).json({ error: 'Failed to get system info' });
    }
});

// Health check
router.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        connections: connections.size,
        timestamp: new Date().toISOString()
    });
});

module.exports = router;
