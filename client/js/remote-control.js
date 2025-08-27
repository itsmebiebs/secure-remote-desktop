/**
 * Remote control module for handling mouse, keyboard, and touch input
 */
class RemoteControl {
    constructor() {
        this.peerConnection = null;
        this.localStream = null;
        this.isSharing = false;
        this.socket = null;
        this.init();
    }

    init() {
        console.log('RemoteControl: Initializing...');
        this.setupSocketConnection();
        this.bindEvents();
        console.log('RemoteControl: Initialization complete');
    }

    setupSocketConnection() {
        try {
            console.log('RemoteControl: Setting up Socket.IO connection...');
            
            // Check if Socket.IO is available
            if (typeof io === 'undefined') {
                console.warn('RemoteControl: Socket.IO not loaded - running in local mode');
                this.updateStatus('Running in local mode - screen sharing will work locally', 'warning');
                return;
            }

            // Connect to Socket.IO server with username
            const username = this.getCurrentUsername();
            console.log('RemoteControl: Connecting as user:', username);
            
            this.socket = io({
                auth: {
                    username: username
                }
            });
            
            this.socket.on('connect', () => {
                console.log('RemoteControl: Connected to server as:', username);
                this.updateStatus('Connected to remote control server', 'success');
            });

            this.socket.on('disconnect', () => {
                console.log('RemoteControl: Disconnected from server');
                this.updateStatus('Disconnected from server', 'warning');
            });

            this.socket.on('connect_error', (error) => {
                console.error('RemoteControl: Connection error:', error);
                this.updateStatus('Connection failed: ' + error.message, 'error');
            });

            // Handle WebRTC signaling
            this.socket.on('webrtc-offer', async (data) => {
                console.log('RemoteControl: Received WebRTC offer:', data);
                await this.handleOffer(data.offer);
            });

            this.socket.on('webrtc-answer', async (data) => {
                console.log('RemoteControl: Received WebRTC answer:', data);
                await this.handleAnswer(data.answer);
            });

            this.socket.on('webrtc-ice-candidate', (data) => {
                console.log('RemoteControl: Received ICE candidate:', data);
                this.handleIceCandidate(data.candidate);
            });

        } catch (error) {
            console.error('RemoteControl: Socket.IO setup failed:', error);
            this.updateStatus('Socket.IO setup failed: ' + error.message, 'error');
        }
    }

    getCurrentUsername() {
        // Get username from the auth manager
        if (window.authManager && window.authManager.currentUser) {
            return window.authManager.currentUser.username;
        }
        return 'anonymous';
    }

    bindEvents() {
        console.log('RemoteControl: Binding events...');
        
        // Bind remote control button events
        const startShareBtn = document.getElementById('startShareBtn');
        if (startShareBtn) {
            console.log('RemoteControl: Found startShareBtn, binding click event');
            startShareBtn.addEventListener('click', () => {
                console.log('RemoteControl: Start Screen Share clicked!');
                this.startScreenShare();
            });
        } else {
            console.error('RemoteControl: startShareBtn not found!');
        }

        const stopShareBtn = document.getElementById('stopShareBtn');
        if (stopShareBtn) {
            console.log('RemoteControl: Found stopShareBtn, binding click event');
            stopShareBtn.addEventListener('click', () => {
                console.log('RemoteControl: Stop Screen Share clicked!');
                this.stopScreenShare();
            });
        } else {
            console.error('RemoteControl: stopShareBtn not found!');
        }

        const screenshotBtn = document.getElementById('screenshotBtn');
        if (screenshotBtn) {
            console.log('RemoteControl: Found screenshotBtn, binding click event');
            screenshotBtn.addEventListener('click', () => {
                console.log('RemoteControl: Take Screenshot clicked!');
                this.takeScreenshot();
            });
        } else {
            console.error('RemoteControl: screenshotBtn not found!');
        }

        const lockBtn = document.getElementById('lockBtn');
        if (lockBtn) {
            console.log('RemoteControl: Found lockBtn, binding click event');
            lockBtn.addEventListener('click', () => {
                console.log('RemoteControl: Lock Computer clicked!');
                this.lockComputer();
            });
        } else {
            console.error('RemoteControl: lockBtn not found!');
        }

        console.log('RemoteControl: Event binding complete');
    }

    async startScreenShare() {
        try {
            console.log('RemoteControl: Starting screen share...');
            this.updateStatus('Starting screen share...', 'info');

            // Check if we're on mobile (where getDisplayMedia isn't supported)
            const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
            
            if (isMobile) {
                console.log('RemoteControl: Mobile device detected - using server-side capture');
                await this.startServerSideScreenShare();
            } else {
                // Desktop browser - use getDisplayMedia
                await this.startClientSideScreenShare();
            }

        } catch (error) {
            console.error('RemoteControl: Screen share failed:', error);
            this.updateStatus(`Screen share failed: ${error.message}`, 'error');
        }
    }

    async startServerSideScreenShare() {
        try {
            console.log('RemoteControl: Starting server-side screen capture...');
            this.updateStatus('Starting server-side screen capture...', 'info');

            // Start the screen capture service on the server
            const response = await fetch('/remote/start-capture', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('Failed to start server-side capture');
            }

            const result = await response.json();
            console.log('RemoteControl: Server-side capture started:', result);
            
            // Start polling for screen updates
            this.startScreenPolling();
            
            this.isSharing = true;
            this.updateScreenPreview();
            this.updateControlButtons();
            
            this.updateStatus('Server-side screen capture active', 'success');

        } catch (error) {
            console.error('RemoteControl: Server-side capture failed:', error);
            this.updateStatus(`Server-side capture failed: ${error.message}`, 'error');
        }
    }

    async startClientSideScreenShare() {
        try {
            console.log('RemoteControl: Starting client-side screen capture...');
            
            // Check if getDisplayMedia is supported
            if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
                throw new Error('Screen sharing not supported in this browser');
            }

            console.log('RemoteControl: Requesting screen capture permission...');
            
            // Get screen capture stream
            this.localStream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    cursor: 'always',
                    displaySurface: 'monitor'
                },
                audio: false
            });

            console.log('RemoteControl: Screen capture started successfully:', this.localStream);
            this.updateStatus('Screen capture active', 'success');

            // Display the local stream
            this.displayLocalStream(this.localStream);
            this.isSharing = true;
            this.updateScreenPreview();
            this.updateControlButtons();

            // Handle stream end
            this.localStream.getVideoTracks()[0].onended = () => {
                console.log('RemoteControl: Screen capture ended by user');
                this.stopScreenShare();
            };

        } catch (error) {
            console.error('RemoteControl: Client-side capture failed:', error);
            throw error; // Re-throw to be handled by the main method
        }
    }

    startScreenPolling() {
        console.log('RemoteControl: Starting screen polling...');
        
        // Poll for screen updates every 1000ms (1 FPS) to avoid rate limiting
        this.screenPollInterval = setInterval(async () => {
            try {
                console.log('RemoteControl: Requesting screen frame...');
                const response = await fetch('/remote/screen-frame');
                
                if (response.ok) {
                    const data = await response.json();
                    
                    if (data.success && data.imageData) {
                        console.log('RemoteControl: Received base64 image data, size:', data.size, 'bytes');
                        this.updateScreenPreviewWithBase64(data.imageData);
                    } else {
                        console.error('RemoteControl: Invalid response format:', data);
                        this.updateStatus('Invalid image data received', 'error');
                    }
                    
                } else if (response.status === 429) {
                    // Rate limited - wait longer
                    console.log('RemoteControl: Rate limited, waiting...');
                    this.updateStatus('Rate limited - waiting...', 'warning');
                } else {
                    console.error('RemoteControl: Screen frame request failed:', response.status);
                    this.updateStatus(`Screen frame failed: ${response.status}`, 'error');
                }
            } catch (error) {
                console.error('RemoteControl: Screen polling error:', error);
                this.updateStatus(`Polling error: ${error.message}`, 'error');
            }
        }, 1000); // Changed from 100ms to 1000ms
    }

    updateScreenPreviewWithBase64(base64DataUrl) {
        const screenPreview = document.getElementById('screenPreview');
        if (screenPreview) {
            console.log('RemoteControl: Updating screen preview with base64 image');
            
            // Clear the preview area
            screenPreview.innerHTML = '';
            
            // Create image element to show the screen
            const img = document.createElement('img');
            img.src = base64DataUrl;
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.objectFit = 'contain';
            img.style.border = '1px solid #ccc';
            img.style.backgroundColor = '#f0f0f0';
            
            // Add error handling
            img.onerror = () => {
                console.error('RemoteControl: Failed to load base64 image');
                screenPreview.innerHTML = '<div style="color: red; padding: 20px;">Failed to load screen image</div>';
            };
            
            // Add load success handling
            img.onload = () => {
                console.log('RemoteControl: Base64 screen image loaded successfully');
                this.updateStatus('Screen updated', 'success');
            };
            
            screenPreview.appendChild(img);
            
            // Update status
            this.updateStatus('Screen updated', 'success');
        } else {
            console.error('RemoteControl: Screen preview element not found');
        }
    }

    async stopScreenShare() {
        try {
            console.log('RemoteControl: Stopping screen share...');
            
            // Stop screen polling if active
            if (this.screenPollInterval) {
                clearInterval(this.screenPollInterval);
                this.screenPollInterval = null;
                console.log('RemoteControl: Screen polling stopped');
            }
            
            if (this.localStream) {
                this.localStream.getTracks().forEach(track => track.stop());
                this.localStream = null;
            }

            if (this.peerConnection) {
                this.peerConnection.close();
                this.peerConnection = null;
            }

            this.isSharing = false;
            this.updateStatus('Screen share stopped', 'info');
            this.updateScreenPreview();
            this.updateControlButtons();

        } catch (error) {
            console.error('RemoteControl: Error stopping screen share:', error);
        }
    }

    async handleOffer(offer) {
        try {
            console.log('Received offer:', offer);
            
            // Create peer connection for receiving
            this.peerConnection = new RTCPeerConnection({
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' }
                ]
            });

            // Handle incoming stream
            this.peerConnection.ontrack = (event) => {
                console.log('Received remote stream:', event.streams[0]);
                this.displayRemoteStream(event.streams[0]);
            };

            // Set remote description
            await this.peerConnection.setRemoteDescription(offer);
            
            // Create and send answer
            const answer = await this.peerConnection.createAnswer();
            await this.peerConnection.setLocalDescription(answer);
            
            this.socket.emit('answer', answer);

        } catch (error) {
            console.error('Error handling offer:', error);
        }
    }

    handleIceCandidate(candidate) {
        if (this.peerConnection) {
            this.peerConnection.addIceCandidate(candidate);
        }
    }

    async handleAnswer(answer) {
        try {
            if (this.peerConnection) {
                await this.peerConnection.setRemoteDescription(answer);
                console.log('Remote description set successfully');
            }
        } catch (error) {
            console.error('Error handling answer:', error);
        }
    }

    displayRemoteStream(stream) {
        const screenPreview = document.getElementById('screenPreview');
        if (screenPreview) {
            // Clear the preview area
            screenPreview.innerHTML = '';
            
            // Create video element
            const video = document.createElement('video');
            video.srcObject = stream;
            video.autoplay = true;
            video.controls = false;
            video.style.width = '100%';
            video.style.height = '100%';
            video.style.objectFit = 'contain';
            
            screenPreview.appendChild(video);
        }
    }

    displayLocalStream(stream) {
        const screenPreview = document.getElementById('screenPreview');
        if (screenPreview) {
            // Clear the preview area
            screenPreview.innerHTML = '';
            
            // Create video element to show the local stream
            const video = document.createElement('video');
            video.srcObject = stream;
            video.autoplay = true;
            video.controls = false;
            video.style.width = '100%';
            video.style.height = '100%';
            video.style.objectFit = 'contain';
            
            screenPreview.appendChild(video);
            
            console.log('RemoteControl: Local stream displayed in preview');
        }
    }

    updateScreenPreview() {
        const screenPreview = document.getElementById('screenPreview');
        if (screenPreview) {
            if (this.isSharing) {
                screenPreview.innerHTML = `
                    <div style="text-align: center; padding: 20px;">
                        <div style="font-size: 48px; margin-bottom: 10px;">📺</div>
                        <div>Screen sharing active</div>
                        <div style="font-size: 12px; margin-top: 10px; opacity: 0.7;">
                            Your screen is being shared
                        </div>
                    </div>
                `;
            } else {
                screenPreview.innerHTML = `
                    <div style="text-align: center; padding: 20px;">
                        <div style="font-size: 48px; margin-bottom: 10px;">🖥️</div>
                        <div>Click "Start Screen Share" to begin</div>
                        <div style="font-size: 12px; margin-top: 10px; opacity: 0.7;">
                            Share your screen securely
                        </div>
                    </div>
                `;
            }
        }
    }

    updateControlButtons() {
        const startShareBtn = document.getElementById('startShareBtn');
        const stopShareBtn = document.getElementById('stopShareBtn');
        
        if (startShareBtn && stopShareBtn) {
            if (this.isSharing) {
                startShareBtn.style.display = 'none';
                stopShareBtn.style.display = 'inline-block';
            } else {
                startShareBtn.style.display = 'inline-block';
                stopShareBtn.style.display = 'none';
            }
        }
    }

    async takeScreenshot() {
        try {
            this.updateStatus('Taking screenshot...', 'info');
            
            // Send screenshot command to server
            const response = await fetch('/remote/screenshot', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();
                this.updateStatus(`Screenshot saved: ${result.filename}`, 'success');
            } else {
                throw new Error('Failed to take screenshot');
            }
            
        } catch (error) {
            console.error('Screenshot failed:', error);
            this.updateStatus(`Screenshot failed: ${error.message}`, 'error');
        }
    }

    async lockComputer() {
        try {
            this.updateStatus('Locking computer...', 'info');
            
            // Send lock command to server
            const response = await fetch('/remote/lock', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                this.updateStatus('Computer locked successfully!', 'success');
            } else {
                throw new Error('Failed to lock computer');
            }
            
        } catch (error) {
            console.error('Lock failed:', error);
            this.updateStatus(`Lock failed: ${error.message}`, 'error');
        }
    }

    updateStatus(message, type = 'info') {
        // Create or update status message
        let statusElement = document.getElementById('status');
        if (!statusElement) {
            statusElement = document.createElement('div');
            statusElement.id = 'status';
            statusElement.className = 'status';
            document.body.appendChild(statusElement);
        }

        statusElement.textContent = message;
        statusElement.className = `status ${type}`;
        statusElement.classList.remove('hidden');

        // Auto-hide after 5 seconds
        setTimeout(() => {
            statusElement.classList.add('hidden');
        }, 5000);
    }
}

// Initialize remote control when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.remoteControl = new RemoteControl();
});
