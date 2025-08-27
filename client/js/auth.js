/**
 * Authentication module for WebAuthn/FIDO2 with Google Titan key support
 */
class AuthManager {
    constructor() {
        this.isAuthenticated = false;
        this.currentUser = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.checkAuthStatus();
    }

    bindEvents() {
        // Registration form
        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => this.handleRegister(e));
        }

        // Login form
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('submit', (e) => this.handleLogout(e));
        }

        // Toggle between login and register
        const toggleForms = document.querySelectorAll('.toggle-form');
        toggleForms.forEach(toggle => {
            toggle.addEventListener('click', (e) => {
                e.preventDefault();
                this.toggleAuthMode();
            });
        });
    }

    async handleRegister(e) {
        e.preventDefault();
        this.showLoading('Creating account...');

        const formData = new FormData(e.target);
        const username = formData.get('username');
        const password = formData.get('password');
        const confirmPassword = formData.get('confirmPassword');

        // Basic validation
        if (password !== confirmPassword) {
            this.hideLoading();
            this.showError('Passwords do not match');
            return;
        }

        if (password.length < 6) {
            this.hideLoading();
            this.showError('Password must be at least 6 characters');
            return;
        }

        try {
            const response = await fetch('/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (response.ok) {
                this.showSuccess('Account created successfully! You can now log in.');
                this.toggleAuthMode(); // Switch to login form
                e.target.reset();
            } else {
                this.showError(data.error || 'Registration failed');
            }
        } catch (error) {
            console.error('Registration error:', error);
            this.showError('Registration failed. Please try again.');
        } finally {
            this.hideLoading();
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        this.showLoading('Logging in...');

        const formData = new FormData(e.target);
        const username = formData.get('username');
        const password = formData.get('password');

        try {
            const response = await fetch('/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (response.ok) {
                this.isAuthenticated = true;
                this.currentUser = data.user;
                this.showSuccess('Login successful!');
                this.onLoginSuccess();
            } else {
                this.showError(data.error || 'Login failed');
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showError('Login failed. Please try again.');
        } finally {
            this.hideLoading();
        }
    }

    handleLogout(e) {
        e.preventDefault();
        this.isAuthenticated = false;
        this.currentUser = null;
        this.onLogout();
        this.showSuccess('Logged out successfully');
    }

    toggleAuthMode() {
        const loginForm = document.getElementById('loginForm');
        const registerForm = document.getElementById('registerForm');
        const toggleText = document.querySelector('.toggle-form');

        if (loginForm.classList.contains('hidden')) {
            // Show login, hide register
            loginForm.classList.remove('hidden');
            registerForm.classList.add('hidden');
            toggleText.textContent = "Don't have an account? Register here";
        } else {
            // Show register, hide login
            registerForm.classList.remove('hidden');
            loginForm.classList.add('hidden');
            toggleText.textContent = "Already have an account? Login here";
        }
    }

    checkAuthStatus() {
        // For now, just check if we have a user in memory
        // In a real app, you'd check for a stored token
        if (this.isAuthenticated && this.currentUser) {
            this.onLoginSuccess();
        }
    }

    onLoginSuccess() {
        // Hide auth forms
        const authContainer = document.getElementById('authContainer');
        if (authContainer) {
            authContainer.classList.add('hidden');
        }

        // Show main app
        const mainApp = document.getElementById('mainApp');
        if (mainApp) {
            mainApp.classList.remove('hidden');
        }

        // Update UI with user info
        const userInfo = document.getElementById('userInfo');
        if (userInfo && this.currentUser) {
            userInfo.textContent = `Welcome, ${this.currentUser.username}!`;
        }

        // Show logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.classList.remove('hidden');
        }
    }

    onLogout() {
        // Show auth forms
        const authContainer = document.getElementById('authContainer');
        if (authContainer) {
            authContainer.classList.remove('hidden');
        }

        // Hide main app
        const mainApp = document.getElementById('mainApp');
        if (mainApp) {
            mainApp.classList.add('hidden');
        }

        // Hide logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.classList.add('hidden');
        }

        // Reset forms
        const forms = document.querySelectorAll('form');
        forms.forEach(form => form.reset());
    }

    // UI Helper methods
    showLoading(text = 'Loading...') {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            const loadingText = loadingOverlay.querySelector('.loading-text');
            if (loadingText) {
                loadingText.textContent = text;
            }
            loadingOverlay.classList.remove('hidden');
        }
    }

    hideLoading() {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.classList.add('hidden');
        }
    }

    showSuccess(message) {
        this.showMessage(message, 'success');
    }

    showError(message) {
        this.showMessage(message, 'error');
    }

    showMessage(message, type = 'info') {
        // Create or update message element
        let messageElement = document.getElementById('message');
        if (!messageElement) {
            messageElement = document.createElement('div');
            messageElement.id = 'message';
            messageElement.className = 'message';
            document.body.appendChild(messageElement);
        }

        messageElement.textContent = message;
        messageElement.className = `message ${type}`;
        messageElement.classList.remove('hidden');

        // Auto-hide after 5 seconds
        setTimeout(() => {
            messageElement.classList.add('hidden');
        }, 5000);
    }
}

// Initialize auth manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.authManager = new AuthManager();
});
