/**
 * Main application logic for the remote desktop app
 */
class RemoteDesktopApp {
    constructor() {
        this.user = null;
        this.settings = {
            quality: 'auto',
            frameRate: 30,
            enableAudio: false,
            enableKeyboardShortcuts: true
        };
        
        this.init();
    }
    
    async init() {
        try {
            await this.checkAuthentication();
            this.loadSettings();
            this.setupEventListeners();
            this.updateUserInfo();
        } catch (error) {
            console.error('App initialization error:', error);
            this.redirectToLogin();
        }
    }
    
    async checkAuthentication() {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token');
        }
        
        const response = await fetch('/api/auth/me', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Authentication failed');
        }
        
        this.user = await response.json();
    }
    
    setupEventListeners() {
        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.logout());
        }
        
        // Settings button and modal
        const settingsBtn = document.getElementById('settingsBtn');
        const settingsModal = document.getElementById('settingsModal');
        const closeSettingsModal = document.getElementById('closeSettingsModal');
        const saveSettings = document.getElementById('saveSettings');
        
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => this.openSettings());
        }
        
        if (closeSettingsModal) {
            closeSettingsModal.addEventListener('click', () => this.closeSettings());
        }
        
        if (saveSettings) {
            saveSettings.addEventListener('click', () => this.saveSettings());
        }
        
        // Fullscreen toggle
        const fullscreenBtn = document.getElementById('toggleFullscreen');
        if (fullscreenBtn) {
            fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
        }
        
        // Settings form elements
        this.setupSettingsListeners();
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
        
        // Window events
        window.addEventListener('beforeunload', () => this.cleanup());
        window.addEventListener('focus', () => this.onWindowFocus());
        window.addEventListener('blur', () => this.onWindowBlur());
    }
    
    setupSettingsListeners() {
        const qualitySelect = document.getElementById('qualitySelect');
        const frameRateSelect = document.getElementById('frameRateSelect');
        const enableAudio = document.getElementById('enableAudio');
        const enableKeyboardShortcuts = document.getElementById('enableKeyboardShortcuts');
        
        if (qualitySelect) {
            qualitySelect.addEventListener('change', (e) => {
                this.settings.quality = e.target.value;
                this.applyQualitySettings();
            });
        }
        
        if (frameRateSelect) {
            frameRateSelect.addEventListener('change', (e) => {
                this.settings.frameRate = parseInt(e.target.value);
            });
        }
        
        if (enableAudio) {
            enableAudio.addEventListener('change', (e) => {
                this.settings.enableAudio = e.target.checked;
            });
        }
        
        if (enableKeyboardShortcuts) {
            enableKeyboardShortcuts.addEventListener('change', (e) => {
                this.settings.enableKeyboardShortcuts = e.target.checked;
            });
        }
    }
    
    updateUserInfo() {
        const userInfo = document.getElementById('userInfo');
        if (userInfo && this.user) {
            userInfo.textContent = `👤 ${this.user.username}`;
        }
    }
    
    logout() {
        localStorage.removeItem('authToken');
        this.cleanup();
        window.location.href = '/';
    }
    
    redirectToLogin() {
        window.location.href = '/';
    }
    
    openSettings() {
        const modal = document.getElementById('settingsModal');
        if (modal) {
            this.populateSettingsForm();
            modal.classList.remove('hidden');
        }
    }
    
    closeSettings() {
        const modal = document.getElementById('settingsModal');
        if (modal) {
            modal.classList.add('hidden');
        }
    }
    
    populateSettingsForm() {
        const qualitySelect = document.getElementById('qualitySelect');
        const frameRateSelect = document.getElementById('frameRateSelect');
        const enableAudio = document.getElementById('enableAudio');
        const enableKeyboardShortcuts = document.getElementById('enableKeyboardShortcuts');
        
        if (qualitySelect) qualitySelect.value = this.settings.quality;
        if (frameRateSelect) frameRateSelect.value = this.settings.frameRate;
        if (enableAudio) enableAudio.checked = this.settings.enableAudio;
        if (enableKeyboardShortcuts) enableKeyboardShortcuts.checked = this.settings.enableKeyboardShortcuts;
    }
    
    saveSettings() {
        const qualitySelect = document.getElementById('qualitySelect');
        const frameRateSelect = document.getElementById('frameRateSelect');
        const enableAudio = document.getElementById('enableAudio');
        const enableKeyboardShortcuts = document.getElementById('enableKeyboardShortcuts');
        
        if (qualitySelect) this.settings.quality = qualitySelect.value;
        if (frameRateSelect) this.settings.frameRate = parseInt(frameRateSelect.value);
        if (enableAudio) this.settings.enableAudio = enableAudio.checked;
        if (enableKeyboardShortcuts) this.settings.enableKeyboardShortcuts = enableKeyboardShortcuts.checked;
        
        // Save to localStorage
        localStorage.setItem('appSettings', JSON.stringify(this.settings));
        
        // Apply settings
        this.applySettings();
        
        // Close modal
        this.closeSettings();
        
        // Show feedback
        this.showNotification('Settings saved successfully', 'success');
    }
    
    loadSettings() {
        const saved = localStorage.getItem('appSettings');
        if (saved) {
            try {
                this.settings = { ...this.settings, ...JSON.parse(saved) };
            } catch (error) {
                console.error('Error loading settings:', error);
            }
        }
        this.applySettings();
    }
    
    applySettings() {
        this.applyQualitySettings();
        this.updateQualityInfo();
    }
    
    applyQualitySettings() {
        if (window.webrtc) {
            window.webrtc.adjustQuality(this.settings.quality);
        }
    }
    
    updateQualityInfo() {
        const qualityInfo = document.getElementById('qualityInfo');
        if (qualityInfo) {
            const qualityMap = {
                'auto': 'Auto',
                'high': 'High (1080p)',
                'medium': 'Medium (720p)',
                'low': 'Low (480p)'
            };
            qualityInfo.textContent = qualityMap[this.settings.quality] || 'Auto';
        }
    }
    
    toggleFullscreen() {
        const videoContainer = document.getElementById('videoContainer');
        
        if (!document.fullscreenElement) {
            if (videoContainer.requestFullscreen) {
                videoContainer.requestFullscreen();
            } else if (videoContainer.webkitRequestFullscreen) {
                videoContainer.webkitRequestFullscreen();
            } else if (videoContainer.msRequestFullscreen) {
                videoContainer.msRequestFullscreen();
            }
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            } else if (document.msExitFullscreen) {
                document.msExitFullscreen();
            }
        }
    }
    
    handleKeyboardShortcuts(e) {
        if (!this.settings.enableKeyboardShortcuts) return;
        
        // Don't trigger shortcuts if user is typing
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        
        // Don't trigger if remote control is enabled and not in a modal
        if (window.remoteControl && window.remoteControl.isEnabled && !document.querySelector('.modal:not(.hidden)')) {
            return;
        }
        
        switch (e.key) {
            case 'F11':
                e.preventDefault();
                this.toggleFullscreen();
                break;
                
            case 'Escape':
                if (document.fullscreenElement) {
                    this.toggleFullscreen();
                } else if (!document.querySelector('.modal.hidden')) {
                    this.closeSettings();
                }
                break;
                
            case 's':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    this.openSettings();
                }
                break;
                
            case 'r':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    if (window.remoteControl) {
                        window.remoteControl.toggleRemoteControl();
                    }
                }
                break;
        }
    }
    
    onWindowFocus() {
        // Resume any paused operations
        console.log('Window focused');
    }
    
    onWindowBlur() {
        // Pause operations to save resources when window is not visible
        console.log('Window blurred');
    }
    
    cleanup() {
        // Stop screen sharing
        if (window.webrtc) {
            window.webrtc.stopScreenShare();
        }
        
        // Disconnect socket
        if (window.webrtc && window.webrtc.socket) {
            window.webrtc.socket.disconnect();
        }
    }
    
    showNotification(message, type = 'info', duration = 3000) {
        // Create notification element if it doesn't exist
        let notification = document.getElementById('notification');
        if (!notification) {
            notification = document.createElement('div');
            notification.id = 'notification';
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 12px 24px;
                border-radius: 8px;
                color: white;
                font-weight: 600;
                z-index: 2000;
                transform: translateX(100%);
                transition: transform 0.3s ease;
            `;
            document.body.appendChild(notification);
        }
        
        // Set notification style based on type
        const colors = {
            success: '#28a745',
            error: '#dc3545',
            warning: '#ffc107',
            info: '#17a2b8'
        };
        
        notification.style.backgroundColor = colors[type] || colors.info;
        notification.textContent = message;
        
        // Show notification
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 10);
        
        // Hide notification after duration
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
        }, duration);
    }
    
    // Performance monitoring
    startPerformanceMonitoring() {
        setInterval(() => {
            this.checkPerformance();
        }, 5000);
    }
    
    checkPerformance() {
        // Monitor memory usage
        if (performance.memory) {
            const memoryUsage = performance.memory.usedJSHeapSize / 1024 / 1024; // MB
            if (memoryUsage > 100) { // If using more than 100MB
                console.warn('High memory usage detected:', memoryUsage.toFixed(2), 'MB');
            }
        }
        
        // Monitor WebRTC stats
        if (window.webrtc && window.webrtc.peerConnection) {
            window.webrtc.peerConnection.getStats().then(stats => {
                stats.forEach(stat => {
                    if (stat.type === 'inbound-rtp' && stat.mediaType === 'video') {
                        const fps = stat.framesPerSecond || 0;
                        const packetsLost = stat.packetsLost || 0;
                        
                        if (fps < 15) {
                            console.warn('Low FPS detected:', fps);
                        }
                        
                        if (packetsLost > 0) {
                            console.warn('Packet loss detected:', packetsLost);
                        }
                    }
                });
            });
        }
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new RemoteDesktopApp();
});
