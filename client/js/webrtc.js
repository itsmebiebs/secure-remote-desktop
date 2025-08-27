/**
 * WebRTC module for screen sharing and peer-to-peer communication
 */
class WebRTCManager {
    constructor() {
        this.localStream = null;
        this.remoteStream = null;
        this.peerConnection = null;
        this.socket = null;
        this.isHost = false;
        this.sessionId = null;
        
        this.config = {
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ]
        };
        
        this.constraints = {
            video: {
                width: { ideal: 1920, max: 1920 },
                height: { ideal: 1080, max: 1080 },
                frameRate: { ideal: 30, max: 60 }
            },
            audio: false // Start without audio, can be enabled in settings
        };
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        // Screen sharing buttons
        const startBtn = document.getElementById('startScreenShare');
        const stopBtn = document.getElementById('stopScreenShare');
        
        if (startBtn) {
            startBtn.addEventListener('click', () => this.startScreenShare());
        }
        
        if (stopBtn) {
            stopBtn.addEventListener('click', () => this.stopScreenShare());
        }
    }
    
    async connectSocket() {
        if (this.socket && this.socket.connected) {
            return;
        }
        
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('Authentication required');
        }
        
        this.socket = io({
            auth: { token }
        });
        
        this.socket.on('connect', () => {
            console.log('Socket connected');
            this.updateConnectionStatus('connected');
        });
        
        this.socket.on('disconnect', () => {
            console.log('Socket disconnected');
            this.updateConnectionStatus('disconnected');
        });
        
        this.socket.on('session-created', (data) => {
            this.sessionId = data.sessionId;
            console.log('Session created:', this.sessionId);
        });
        
        this.socket.on('webrtc-offer', async (data) => {
            await this.handleOffer(data);
        });
        
        this.socket.on('webrtc-answer', async (data) => {
            await this.handleAnswer(data);
        });
        
        this.socket.on('webrtc-ice-candidate', async (data) => {
            await this.handleIceCandidate(data);
        });
        
        return new Promise((resolve, reject) => {
            this.socket.on('connect', resolve);
            this.socket.on('connect_error', reject);
        });
    }
    
    async startScreenShare() {
        try {
            this.updateConnectionStatus('connecting');
            
            // Connect to socket if not connected
            await this.connectSocket();
            
            // Get screen capture
            this.localStream = await navigator.mediaDevices.getDisplayMedia(this.constraints);
            
            // Setup peer connection
            this.setupPeerConnection();
            
            // Add local stream to peer connection
            this.localStream.getTracks().forEach(track => {
                this.peerConnection.addTrack(track, this.localStream);
            });
            
            // Handle stream ended (user stops sharing)
            this.localStream.getVideoTracks()[0].addEventListener('ended', () => {
                this.stopScreenShare();
            });
            
            // Create session
            this.isHost = true;
            this.socket.emit('screen-share-offer');
            
            // Update UI
            this.updateUI(true);
            this.updateConnectionStatus('connected');
            
            console.log('Screen sharing started');
            
        } catch (error) {
            console.error('Failed to start screen sharing:', error);
            this.handleError('Failed to start screen sharing: ' + error.message);
            this.updateConnectionStatus('disconnected');
        }
    }
    
    async stopScreenShare() {
        try {
            // Stop local stream
            if (this.localStream) {
                this.localStream.getTracks().forEach(track => track.stop());
                this.localStream = null;
            }
            
            // Close peer connection
            if (this.peerConnection) {
                this.peerConnection.close();
                this.peerConnection = null;
            }
            
            // Update UI
            this.updateUI(false);
            this.updateConnectionStatus('disconnected');
            
            console.log('Screen sharing stopped');
            
        } catch (error) {
            console.error('Error stopping screen share:', error);
        }
    }
    
    setupPeerConnection() {
        this.peerConnection = new RTCPeerConnection(this.config);
        
        // Handle ICE candidates
        this.peerConnection.addEventListener('icecandidate', (event) => {
            if (event.candidate && this.socket) {
                this.socket.emit('webrtc-ice-candidate', {
                    candidate: event.candidate,
                    targetUserId: 'viewer' // In a real app, this would be dynamic
                });
            }
        });
        
        // Handle remote stream
        this.peerConnection.addEventListener('track', (event) => {
            console.log('Received remote track');
            this.remoteStream = event.streams[0];
            this.displayRemoteStream();
        });
        
        // Handle connection state changes
        this.peerConnection.addEventListener('connectionstatechange', () => {
            const state = this.peerConnection.connectionState;
            console.log('Connection state:', state);
            
            if (state === 'connected') {
                this.updateConnectionStatus('connected');
                this.startLatencyCheck();
            } else if (state === 'disconnected' || state === 'failed') {
                this.updateConnectionStatus('disconnected');
            }
        });
        
        // Handle data channel for remote control
        if (this.isHost) {
            this.setupDataChannel();
        }
    }
    
    setupDataChannel() {
        this.dataChannel = this.peerConnection.createDataChannel('control', {
            ordered: true
        });
        
        this.dataChannel.addEventListener('open', () => {
            console.log('Data channel opened');
            document.getElementById('enableRemoteControl').disabled = false;
        });
        
        this.dataChannel.addEventListener('message', (event) => {
            const data = JSON.parse(event.data);
            this.handleRemoteControlEvent(data);
        });
    }
    
    async handleOffer(data) {
        if (!this.peerConnection) {
            this.setupPeerConnection();
        }
        
        try {
            await this.peerConnection.setRemoteDescription(data.offer);
            const answer = await this.peerConnection.createAnswer();
            await this.peerConnection.setLocalDescription(answer);
            
            this.socket.emit('webrtc-answer', {
                answer: answer,
                targetUserId: data.fromUserId
            });
            
        } catch (error) {
            console.error('Error handling offer:', error);
        }
    }
    
    async handleAnswer(data) {
        try {
            await this.peerConnection.setRemoteDescription(data.answer);
        } catch (error) {
            console.error('Error handling answer:', error);
        }
    }
    
    async handleIceCandidate(data) {
        try {
            if (this.peerConnection) {
                await this.peerConnection.addIceCandidate(data.candidate);
            }
        } catch (error) {
            console.error('Error handling ICE candidate:', error);
        }
    }
    
    displayRemoteStream() {
        const videoElement = document.getElementById('remoteVideo');
        const placeholder = document.getElementById('videoPlaceholder');
        
        if (videoElement && this.remoteStream) {
            videoElement.srcObject = this.remoteStream;
            videoElement.classList.remove('hidden');
            
            if (placeholder) {
                placeholder.classList.add('hidden');
            }
            
            // Update resolution info
            const videoTrack = this.remoteStream.getVideoTracks()[0];
            if (videoTrack) {
                const settings = videoTrack.getSettings();
                this.updateResolutionInfo(settings.width, settings.height);
            }
        }
    }
    
    updateUI(isSharing) {
        const startBtn = document.getElementById('startScreenShare');
        const stopBtn = document.getElementById('stopScreenShare');
        
        if (startBtn && stopBtn) {
            if (isSharing) {
                startBtn.classList.add('hidden');
                stopBtn.classList.remove('hidden');
            } else {
                startBtn.classList.remove('hidden');
                stopBtn.classList.add('hidden');
            }
        }
    }
    
    updateConnectionStatus(status) {
        const statusElement = document.getElementById('connectionStatus');
        const statusDot = statusElement?.querySelector('.status-dot');
        
        if (statusElement && statusDot) {
            statusDot.className = `status-dot ${status}`;
            
            const statusText = {
                'connecting': 'Connecting...',
                'connected': 'Connected',
                'disconnected': 'Disconnected'
            };
            
            statusElement.innerHTML = `
                <span class="status-dot ${status}"></span>
                ${statusText[status] || 'Unknown'}
            `;
        }
    }
    
    updateResolutionInfo(width, height) {
        const resolutionInfo = document.getElementById('resolutionInfo');
        if (resolutionInfo) {
            resolutionInfo.textContent = `${width}x${height}`;
        }
    }
    
    startLatencyCheck() {
        if (this.latencyInterval) {
            clearInterval(this.latencyInterval);
        }
        
        this.latencyInterval = setInterval(() => {
            if (this.peerConnection) {
                this.peerConnection.getStats().then(stats => {
                    stats.forEach(stat => {
                        if (stat.type === 'candidate-pair' && stat.state === 'succeeded') {
                            const latency = stat.currentRoundTripTime * 1000; // Convert to ms
                            this.updateLatencyInfo(Math.round(latency));
                        }
                    });
                });
            }
        }, 2000);
    }
    
    updateLatencyInfo(latency) {
        const latencyInfo = document.getElementById('latencyInfo');
        if (latencyInfo) {
            latencyInfo.textContent = `${latency} ms`;
        }
    }
    
    handleError(message) {
        console.error(message);
        // In a real app, show user-friendly error messages
        const errorElement = document.getElementById('errorMessage');
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.classList.remove('hidden');
            
            setTimeout(() => {
                errorElement.classList.add('hidden');
            }, 5000);
        }
    }
    
    // Quality adjustment methods
    async adjustQuality(quality) {
        if (!this.localStream) return;
        
        const videoTrack = this.localStream.getVideoTracks()[0];
        if (!videoTrack) return;
        
        const constraints = {
            high: { width: 1920, height: 1080, frameRate: 30 },
            medium: { width: 1280, height: 720, frameRate: 30 },
            low: { width: 854, height: 480, frameRate: 15 }
        };
        
        const selectedConstraints = constraints[quality] || constraints.medium;
        
        try {
            await videoTrack.applyConstraints(selectedConstraints);
            console.log(`Quality adjusted to ${quality}`);
        } catch (error) {
            console.error('Failed to adjust quality:', error);
        }
    }
    
    // Remote control event handler
    handleRemoteControlEvent(event) {
        // This would integrate with a native module for actual desktop control
        console.log('Remote control event:', event);
        
        switch (event.type) {
            case 'mouse-move':
                // Handle mouse movement
                break;
            case 'mouse-click':
                // Handle mouse clicks
                break;
            case 'key-press':
                // Handle key presses
                break;
            case 'scroll':
                // Handle scrolling
                break;
        }
    }
}

// Initialize WebRTC manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.webrtc = new WebRTCManager();
});
