/**
 * Authentication module for WebAuthn/FIDO2 with Google Titan key support
 */
class Auth {
    constructor() {
        this.baseURL = window.location.origin;
        this.token = localStorage.getItem('authToken');
        this.user = null;
        
        this.init();
    }
    
    init() {
        // Check if already authenticated
        if (this.token) {
            this.verifyToken();
        }
        
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });
        
        // Form submissions
        const loginForm = document.getElementById('loginForm');
        const registerForm = document.getElementById('registerForm');
        
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleLogin();
            });
        }
        
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleRegister();
            });
        }
    }
    
    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-button').forEach(button => {
            button.classList.toggle('active', button.dataset.tab === tabName);
        });
        
        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `${tabName}Tab`);
        });
    }
    
    async handleRegister() {
        const username = document.getElementById('registerUsername').value.trim();
        
        if (!username) {
            this.showError('Please enter a username');
            return;
        }
        
        try {
            this.showLoading('Preparing registration...');
            
            // Step 1: Get registration options from server
            const optionsResponse = await fetch(`${this.baseURL}/api/auth/register/begin`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username })
            });
            
            if (!optionsResponse.ok) {
                throw new Error('Failed to get registration options');
            }
            
            const options = await optionsResponse.json();
            
            this.updateLoadingText('Insert your Google Titan key and touch it when it blinks...');
            
            // Step 2: Create credential with WebAuthn
            const credential = await navigator.credentials.create({
                publicKey: {
                    ...options,
                    challenge: this.base64ToArrayBuffer(options.challenge),
                    user: {
                        ...options.user,
                        id: this.base64ToArrayBuffer(options.user.id)
                    }
                }
            });
            
            this.updateLoadingText('Verifying registration...');
            
            // Step 3: Send credential to server for verification
            const verificationResponse = await fetch(`${this.baseURL}/api/auth/register/complete`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username,
                    credential: {
                        id: credential.id,
                        rawId: this.arrayBufferToBase64(credential.rawId),
                        response: {
                            clientDataJSON: this.arrayBufferToBase64(credential.response.clientDataJSON),
                            attestationObject: this.arrayBufferToBase64(credential.response.attestationObject)
                        },
                        type: credential.type
                    }
                })
            });
            
            const result = await verificationResponse.json();
            
            if (result.verified) {
                this.token = result.token;
                this.user = result.user;
                localStorage.setItem('authToken', this.token);
                
                this.showSuccess('Registration successful! Redirecting...');
                setTimeout(() => {
                    window.location.href = '/app';
                }, 1500);
            } else {
                throw new Error(result.error || 'Registration verification failed');
            }
            
        } catch (error) {
            console.error('Registration error:', error);
            
            let errorMessage = 'Registration failed. ';
            if (error.name === 'NotAllowedError') {
                errorMessage += 'Operation was cancelled or timed out. Please try again.';
            } else if (error.name === 'SecurityError') {
                errorMessage += 'Security error. Make sure you\'re using HTTPS.';
            } else if (error.name === 'NotSupportedError') {
                errorMessage += 'Your browser doesn\'t support WebAuthn.';
            } else {
                errorMessage += error.message || 'Please try again.';
            }
            
            this.showError(errorMessage);
        } finally {
            this.hideLoading();
        }
    }
    
    async handleLogin() {
        const username = document.getElementById('loginUsername').value.trim();
        
        if (!username) {
            this.showError('Please enter a username');
            return;
        }
        
        try {
            this.showLoading('Preparing authentication...');
            
            // Step 1: Get authentication options from server
            const optionsResponse = await fetch(`${this.baseURL}/api/auth/login/begin`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username })
            });
            
            if (!optionsResponse.ok) {
                throw new Error('User not found or no security keys registered');
            }
            
            const options = await optionsResponse.json();
            
            this.updateLoadingText('Insert your Google Titan key and touch it when it blinks...');
            
            // Step 2: Get assertion with WebAuthn
            const assertion = await navigator.credentials.get({
                publicKey: {
                    ...options,
                    challenge: this.base64ToArrayBuffer(options.challenge),
                    allowCredentials: options.allowCredentials.map(cred => ({
                        ...cred,
                        id: this.base64ToArrayBuffer(cred.id)
                    }))
                }
            });
            
            this.updateLoadingText('Verifying authentication...');
            
            // Step 3: Send assertion to server for verification
            const verificationResponse = await fetch(`${this.baseURL}/api/auth/login/complete`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username,
                    credential: {
                        id: assertion.id,
                        rawId: this.arrayBufferToBase64(assertion.rawId),
                        response: {
                            clientDataJSON: this.arrayBufferToBase64(assertion.response.clientDataJSON),
                            authenticatorData: this.arrayBufferToBase64(assertion.response.authenticatorData),
                            signature: this.arrayBufferToBase64(assertion.response.signature),
                            userHandle: assertion.response.userHandle ? this.arrayBufferToBase64(assertion.response.userHandle) : null
                        },
                        type: assertion.type
                    }
                })
            });
            
            const result = await verificationResponse.json();
            
            if (result.verified) {
                this.token = result.token;
                this.user = result.user;
                localStorage.setItem('authToken', this.token);
                
                this.showSuccess('Authentication successful! Redirecting...');
                setTimeout(() => {
                    window.location.href = '/app';
                }, 1500);
            } else {
                throw new Error(result.error || 'Authentication verification failed');
            }
            
        } catch (error) {
            console.error('Login error:', error);
            
            let errorMessage = 'Authentication failed. ';
            if (error.name === 'NotAllowedError') {
                errorMessage += 'Operation was cancelled or timed out. Please try again.';
            } else if (error.name === 'SecurityError') {
                errorMessage += 'Security error. Make sure you\'re using HTTPS.';
            } else if (error.name === 'NotSupportedError') {
                errorMessage += 'Your browser doesn\'t support WebAuthn.';
            } else {
                errorMessage += error.message || 'Please try again.';
            }
            
            this.showError(errorMessage);
        } finally {
            this.hideLoading();
        }
    }
    
    async verifyToken() {
        try {
            const response = await fetch(`${this.baseURL}/api/auth/me`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });
            
            if (response.ok) {
                this.user = await response.json();
                // If we're on the login page and already authenticated, redirect to app
                if (window.location.pathname === '/') {
                    window.location.href = '/app';
                }
            } else {
                // Token is invalid, clear it
                this.logout();
            }
        } catch (error) {
            console.error('Token verification error:', error);
            this.logout();
        }
    }
    
    logout() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('authToken');
        
        if (window.location.pathname !== '/') {
            window.location.href = '/';
        }
    }
    
    // Utility methods for base64 and ArrayBuffer conversion
    base64ToArrayBuffer(base64) {
        const binaryString = atob(base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes.buffer;
    }
    
    arrayBufferToBase64(arrayBuffer) {
        const bytes = new Uint8Array(arrayBuffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    }
    
    // UI Helper methods
    showLoading(text = 'Loading...') {
        const overlay = document.getElementById('loadingOverlay');
        const loadingText = document.getElementById('loadingText');
        
        if (loadingText) {
            loadingText.textContent = text;
        }
        
        if (overlay) {
            overlay.classList.remove('hidden');
        }
    }
    
    updateLoadingText(text) {
        const loadingText = document.getElementById('loadingText');
        if (loadingText) {
            loadingText.textContent = text;
        }
    }
    
    hideLoading() {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.classList.add('hidden');
        }
    }
    
    showError(message) {
        this.updateStatus(message, 'error');
        console.error(message);
    }
    
    showSuccess(message) {
        this.updateStatus(message, 'success');
    }
    
    updateStatus(message, type = 'info') {
        const statusBar = document.getElementById('statusBar');
        const statusText = document.getElementById('statusText');
        
        if (statusText) {
            statusText.textContent = message;
        }
        
        if (statusBar) {
            statusBar.className = 'status-bar';
            if (type === 'error') {
                statusBar.classList.add('text-error');
            } else if (type === 'success') {
                statusBar.classList.add('text-success');
            }
        }
        
        // Clear status after 5 seconds
        setTimeout(() => {
            if (statusText) {
                statusText.textContent = 'Ready to connect';
            }
            if (statusBar) {
                statusBar.className = 'status-bar';
            }
        }, 5000);
    }
}

// Initialize authentication when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.auth = new Auth();
});
