/**
 * Remote control module for handling mouse, keyboard, and touch input
 */
class RemoteControl {
    constructor(webrtcManager) {
        this.webrtc = webrtcManager;
        this.isEnabled = false;
        this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        this.currentMode = 'pan'; // pan, click, keyboard, zoom
        this.scale = 1;
        this.panX = 0;
        this.panY = 0;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.setupMobileControls();
    }
    
    setupEventListeners() {
        const enableBtn = document.getElementById('enableRemoteControl');
        const canvas = document.getElementById('controlCanvas');
        const overlay = document.getElementById('remoteControlOverlay');
        
        if (enableBtn) {
            enableBtn.addEventListener('click', () => this.toggleRemoteControl());
        }
        
        if (canvas && overlay) {
            // Mouse events for desktop
            canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
            canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
            canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
            canvas.addEventListener('wheel', (e) => this.handleWheel(e));
            
            // Touch events for mobile
            canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e));
            canvas.addEventListener('touchmove', (e) => this.handleTouchMove(e));
            canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e));
            
            // Prevent context menu
            canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        }
        
        // Keyboard events
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));
    }
    
    setupMobileControls() {
        if (!this.isMobile) return;
        
        const mobileControls = document.getElementById('mobileControls');
        if (mobileControls) {
            mobileControls.classList.remove('hidden');
        }
        
        // Mobile control buttons
        const panBtn = document.getElementById('mobilePanBtn');
        const clickBtn = document.getElementById('mobileClickBtn');
        const keyboardBtn = document.getElementById('mobileKeyboardBtn');
        const zoomBtn = document.getElementById('mobileZoomBtn');
        
        if (panBtn) panBtn.addEventListener('click', () => this.setMobileMode('pan'));
        if (clickBtn) clickBtn.addEventListener('click', () => this.setMobileMode('click'));
        if (keyboardBtn) keyboardBtn.addEventListener('click', () => this.toggleVirtualKeyboard());
        if (zoomBtn) zoomBtn.addEventListener('click', () => this.setMobileMode('zoom'));
    }
    
    toggleRemoteControl() {
        this.isEnabled = !this.isEnabled;
        
        const enableBtn = document.getElementById('enableRemoteControl');
        const overlay = document.getElementById('remoteControlOverlay');
        
        if (enableBtn) {
            enableBtn.textContent = this.isEnabled ? 
                '🖱️ Disable Remote Control' : 
                '🖱️ Enable Remote Control';
            enableBtn.classList.toggle('btn-danger', this.isEnabled);
            enableBtn.classList.toggle('btn-secondary', !this.isEnabled);
        }
        
        if (overlay) {
            overlay.classList.toggle('hidden', !this.isEnabled);
        }
        
        if (this.isEnabled) {
            this.setupCanvas();
        }
        
        console.log('Remote control', this.isEnabled ? 'enabled' : 'disabled');
    }
    
    setupCanvas() {
        const canvas = document.getElementById('controlCanvas');
        const videoElement = document.getElementById('remoteVideo');
        
        if (!canvas || !videoElement) return;
        
        // Match canvas size to video element
        const rect = videoElement.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
        
        // Setup canvas context for drawing (optional, for visual feedback)
        this.ctx = canvas.getContext('2d');
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    }
    
    setMobileMode(mode) {
        this.currentMode = mode;
        
        // Update button states
        document.querySelectorAll('.mobile-control-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        const activeBtn = document.getElementById(`mobile${mode.charAt(0).toUpperCase() + mode.slice(1)}Btn`);
        if (activeBtn) {
            activeBtn.classList.add('active');
        }
        
        // Update cursor style
        const canvas = document.getElementById('controlCanvas');
        if (canvas) {
            const cursors = {
                pan: 'grab',
                click: 'pointer',
                zoom: 'zoom-in'
            };
            canvas.style.cursor = cursors[mode] || 'default';
        }
    }
    
    // Mouse event handlers
    handleMouseDown(e) {
        if (!this.isEnabled || !this.webrtc.dataChannel) return;
        
        e.preventDefault();
        const coords = this.getRelativeCoordinates(e);
        
        if (this.isMobile && this.currentMode === 'pan') {
            this.startPan(coords);
            return;
        }
        
        this.sendControlEvent({
            type: 'mouse-down',
            button: e.button,
            x: coords.x,
            y: coords.y,
            timestamp: Date.now()
        });
    }
    
    handleMouseMove(e) {
        if (!this.isEnabled || !this.webrtc.dataChannel) return;
        
        const coords = this.getRelativeCoordinates(e);
        
        if (this.isPanning) {
            this.updatePan(coords);
            return;
        }
        
        // Throttle mouse move events
        if (!this.mouseMoveThrottle) {
            this.mouseMoveThrottle = setTimeout(() => {
                this.sendControlEvent({
                    type: 'mouse-move',
                    x: coords.x,
                    y: coords.y,
                    timestamp: Date.now()
                });
                this.mouseMoveThrottle = null;
            }, 16); // ~60fps
        }
    }
    
    handleMouseUp(e) {
        if (!this.isEnabled || !this.webrtc.dataChannel) return;
        
        e.preventDefault();
        const coords = this.getRelativeCoordinates(e);
        
        if (this.isPanning) {
            this.endPan();
            return;
        }
        
        this.sendControlEvent({
            type: 'mouse-up',
            button: e.button,
            x: coords.x,
            y: coords.y,
            timestamp: Date.now()
        });
    }
    
    handleWheel(e) {
        if (!this.isEnabled || !this.webrtc.dataChannel) return;
        
        e.preventDefault();
        const coords = this.getRelativeCoordinates(e);
        
        this.sendControlEvent({
            type: 'scroll',
            deltaX: e.deltaX,
            deltaY: e.deltaY,
            deltaZ: e.deltaZ,
            x: coords.x,
            y: coords.y,
            timestamp: Date.now()
        });
    }
    
    // Touch event handlers for mobile
    handleTouchStart(e) {
        if (!this.isEnabled || !this.webrtc.dataChannel) return;
        
        e.preventDefault();
        const touch = e.touches[0];
        const coords = this.getRelativeCoordinates(touch);
        
        if (this.currentMode === 'pan') {
            this.startPan(coords);
        } else if (this.currentMode === 'click') {
            this.sendControlEvent({
                type: 'mouse-down',
                button: 0,
                x: coords.x,
                y: coords.y,
                timestamp: Date.now()
            });
        } else if (this.currentMode === 'zoom') {
            this.handleZoomStart(e);
        }
    }
    
    handleTouchMove(e) {
        if (!this.isEnabled || !this.webrtc.dataChannel) return;
        
        e.preventDefault();
        const touch = e.touches[0];
        const coords = this.getRelativeCoordinates(touch);
        
        if (this.currentMode === 'pan' && this.isPanning) {
            this.updatePan(coords);
        } else if (this.currentMode === 'zoom' && e.touches.length === 2) {
            this.handleZoomMove(e);
        }
    }
    
    handleTouchEnd(e) {
        if (!this.isEnabled || !this.webrtc.dataChannel) return;
        
        e.preventDefault();
        
        if (this.isPanning) {
            this.endPan();
        } else if (this.currentMode === 'click') {
            const coords = this.getRelativeCoordinates(e.changedTouches[0]);
            this.sendControlEvent({
                type: 'mouse-up',
                button: 0,
                x: coords.x,
                y: coords.y,
                timestamp: Date.now()
            });
        }
    }
    
    // Keyboard event handlers
    handleKeyDown(e) {
        if (!this.isEnabled || !this.webrtc.dataChannel) return;
        
        // Don't capture if user is typing in an input field
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        
        // Allow certain keyboard shortcuts for the app itself
        if (e.ctrlKey || e.metaKey) {
            const allowedKeys = ['r', 'f', 'i']; // Refresh, fullscreen, devtools
            if (!allowedKeys.includes(e.key.toLowerCase())) {
                e.preventDefault();
            }
        } else {
            e.preventDefault();
        }
        
        this.sendControlEvent({
            type: 'key-down',
            key: e.key,
            code: e.code,
            ctrlKey: e.ctrlKey,
            altKey: e.altKey,
            shiftKey: e.shiftKey,
            metaKey: e.metaKey,
            timestamp: Date.now()
        });
    }
    
    handleKeyUp(e) {
        if (!this.isEnabled || !this.webrtc.dataChannel) return;
        
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        
        this.sendControlEvent({
            type: 'key-up',
            key: e.key,
            code: e.code,
            ctrlKey: e.ctrlKey,
            altKey: e.altKey,
            shiftKey: e.shiftKey,
            metaKey: e.metaKey,
            timestamp: Date.now()
        });
    }
    
    // Pan/zoom functionality for mobile
    startPan(coords) {
        this.isPanning = true;
        this.lastPanX = coords.x;
        this.lastPanY = coords.y;
        
        const canvas = document.getElementById('controlCanvas');
        if (canvas) {
            canvas.style.cursor = 'grabbing';
        }
    }
    
    updatePan(coords) {
        if (!this.isPanning) return;
        
        const deltaX = coords.x - this.lastPanX;
        const deltaY = coords.y - this.lastPanY;
        
        this.panX += deltaX;
        this.panY += deltaY;
        
        this.lastPanX = coords.x;
        this.lastPanY = coords.y;
        
        // Apply pan transform to video
        const videoElement = document.getElementById('remoteVideo');
        if (videoElement) {
            videoElement.style.transform = `scale(${this.scale}) translate(${this.panX}px, ${this.panY}px)`;
        }
    }
    
    endPan() {
        this.isPanning = false;
        
        const canvas = document.getElementById('controlCanvas');
        if (canvas) {
            canvas.style.cursor = 'grab';
        }
    }
    
    handleZoomStart(e) {
        if (e.touches.length === 2) {
            const touch1 = e.touches[0];
            const touch2 = e.touches[1];
            this.initialPinchDistance = Math.hypot(
                touch2.clientX - touch1.clientX,
                touch2.clientY - touch1.clientY
            );
            this.initialScale = this.scale;
        }
    }
    
    handleZoomMove(e) {
        if (e.touches.length === 2) {
            const touch1 = e.touches[0];
            const touch2 = e.touches[1];
            const currentDistance = Math.hypot(
                touch2.clientX - touch1.clientX,
                touch2.clientY - touch1.clientY
            );
            
            const scaleChange = currentDistance / this.initialPinchDistance;
            this.scale = Math.max(0.5, Math.min(3, this.initialScale * scaleChange));
            
            const videoElement = document.getElementById('remoteVideo');
            if (videoElement) {
                videoElement.style.transform = `scale(${this.scale}) translate(${this.panX}px, ${this.panY}px)`;
            }
        }
    }
    
    // Virtual keyboard for mobile
    toggleVirtualKeyboard() {
        const keyboard = document.getElementById('virtualKeyboard');
        if (!keyboard) {
            this.createVirtualKeyboard();
            return;
        }
        
        keyboard.classList.toggle('hidden');
    }
    
    createVirtualKeyboard() {
        const keyboard = document.getElementById('virtualKeyboard');
        if (!keyboard) return;
        
        const keys = [
            ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
            ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
            ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
            ['z', 'x', 'c', 'v', 'b', 'n', 'm', 'Backspace'],
            ['Space', 'Enter', 'Tab', 'Ctrl', 'Alt']
        ];
        
        const keysContainer = keyboard.querySelector('.keyboard-keys');
        keysContainer.innerHTML = '';
        
        keys.forEach(row => {
            row.forEach(key => {
                const button = document.createElement('button');
                button.className = 'keyboard-key';
                button.textContent = key;
                
                if (key === 'Space' || key === 'Backspace') {
                    button.classList.add('wide');
                }
                
                button.addEventListener('click', () => {
                    this.handleVirtualKeyPress(key);
                });
                
                keysContainer.appendChild(button);
            });
        });
        
        // Close button
        const closeBtn = keyboard.querySelector('#closeKeyboard');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                keyboard.classList.add('hidden');
            });
        }
        
        keyboard.classList.remove('hidden');
    }
    
    handleVirtualKeyPress(key) {
        if (!this.isEnabled || !this.webrtc.dataChannel) return;
        
        let keyCode = key;
        if (key === 'Space') keyCode = ' ';
        if (key === 'Backspace') keyCode = 'Backspace';
        if (key === 'Enter') keyCode = 'Enter';
        if (key === 'Tab') keyCode = 'Tab';
        
        // Send key down and up events
        this.sendControlEvent({
            type: 'key-down',
            key: keyCode,
            timestamp: Date.now()
        });
        
        setTimeout(() => {
            this.sendControlEvent({
                type: 'key-up',
                key: keyCode,
                timestamp: Date.now()
            });
        }, 50);
    }
    
    // Utility methods
    getRelativeCoordinates(event) {
        const canvas = document.getElementById('controlCanvas');
        const rect = canvas.getBoundingClientRect();
        
        return {
            x: (event.clientX - rect.left) / rect.width,
            y: (event.clientY - rect.top) / rect.height
        };
    }
    
    sendControlEvent(event) {
        if (this.webrtc.dataChannel && this.webrtc.dataChannel.readyState === 'open') {
            this.webrtc.dataChannel.send(JSON.stringify(event));
        }
    }
    
    resetTransform() {
        this.scale = 1;
        this.panX = 0;
        this.panY = 0;
        
        const videoElement = document.getElementById('remoteVideo');
        if (videoElement) {
            videoElement.style.transform = '';
        }
    }
}

// Initialize remote control when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Wait for WebRTC manager to be available
    const initRemoteControl = () => {
        if (window.webrtc) {
            window.remoteControl = new RemoteControl(window.webrtc);
        } else {
            setTimeout(initRemoteControl, 100);
        }
    };
    initRemoteControl();
});
