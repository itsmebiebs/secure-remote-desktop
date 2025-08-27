/**
 * Main application logic for the landing page
 */
document.addEventListener('DOMContentLoaded', () => {
    // Check WebAuthn support
    if (!window.PublicKeyCredential) {
        showWebAuthnError();
        return;
    }
    
    // Check for HTTPS (required for WebAuthn and screen capture)
    if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
        showHTTPSError();
        return;
    }
    
    // Initialize UI
    initializeUI();
});

function showWebAuthnError() {
    const authContainer = document.getElementById('authContainer');
    if (authContainer) {
        authContainer.innerHTML = `
            <div class="auth-form" style="padding: 2rem; text-align: center;">
                <h2 style="color: #dc3545; margin-bottom: 1rem;">⚠️ Browser Not Supported</h2>
                <p style="margin-bottom: 1rem;">Your browser doesn't support WebAuthn/FIDO2 authentication.</p>
                <p style="color: #666; font-size: 0.9rem;">
                    Please use a modern browser like Chrome, Firefox, Safari, or Edge.
                </p>
                <div style="margin-top: 2rem; padding: 1rem; background: #f8f9fa; border-radius: 8px;">
                    <strong>Supported Browsers:</strong><br>
                    Chrome 67+, Firefox 60+, Safari 14+, Edge 18+
                </div>
            </div>
        `;
    }
}

function showHTTPSError() {
    const authContainer = document.getElementById('authContainer');
    if (authContainer) {
        authContainer.innerHTML = `
            <div class="auth-form" style="padding: 2rem; text-align: center;">
                <h2 style="color: #dc3545; margin-bottom: 1rem;">🔒 HTTPS Required</h2>
                <p style="margin-bottom: 1rem;">Security keys require a secure HTTPS connection.</p>
                <p style="color: #666; font-size: 0.9rem;">
                    Please access this application using HTTPS or run it on localhost for development.
                </p>
                <div style="margin-top: 2rem; padding: 1rem; background: #f8f9fa; border-radius: 8px;">
                    <strong>For Development:</strong><br>
                    Generate self-signed certificates or use localhost
                </div>
            </div>
        `;
    }
}

function initializeUI() {
    // Add smooth scrolling to features section
    const featuresSection = document.querySelector('.features');
    if (featuresSection) {
        // Intersection Observer for fade-in animation
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }
            });
        }, {
            threshold: 0.1
        });
        
        featuresSection.style.opacity = '0';
        featuresSection.style.transform = 'translateY(20px)';
        featuresSection.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        
        observer.observe(featuresSection);
    }
    
    // Add hover effects to feature cards
    const featureCards = document.querySelectorAll('.feature-card');
    featureCards.forEach(card => {
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-5px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'translateY(0) scale(1)';
        });
    });
    
    // Validate input fields
    setupInputValidation();
    
    // Add keyboard shortcuts
    setupKeyboardShortcuts();
}

function setupInputValidation() {
    const inputs = document.querySelectorAll('input[type="text"]');
    
    inputs.forEach(input => {
        input.addEventListener('input', (e) => {
            const value = e.target.value.trim();
            const formGroup = e.target.closest('.form-group');
            
            // Remove existing validation classes
            formGroup.classList.remove('valid', 'invalid');
            
            if (value.length > 0) {
                if (isValidUsername(value)) {
                    formGroup.classList.add('valid');
                } else {
                    formGroup.classList.add('invalid');
                }
            }
        });
        
        input.addEventListener('blur', (e) => {
            const value = e.target.value.trim();
            if (value.length > 0 && !isValidUsername(value)) {
                showValidationError(e.target, 'Username must be 3-20 characters, letters and numbers only');
            } else {
                clearValidationError(e.target);
            }
        });
    });
}

function isValidUsername(username) {
    return /^[a-zA-Z0-9]{3,20}$/.test(username);
}

function showValidationError(input, message) {
    const formGroup = input.closest('.form-group');
    let errorElement = formGroup.querySelector('.validation-error');
    
    if (!errorElement) {
        errorElement = document.createElement('div');
        errorElement.className = 'validation-error';
        errorElement.style.color = '#dc3545';
        errorElement.style.fontSize = '0.8rem';
        errorElement.style.marginTop = '0.25rem';
        formGroup.appendChild(errorElement);
    }
    
    errorElement.textContent = message;
}

function clearValidationError(input) {
    const formGroup = input.closest('.form-group');
    const errorElement = formGroup.querySelector('.validation-error');
    
    if (errorElement) {
        errorElement.remove();
    }
}

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Alt + L for login tab
        if (e.altKey && e.key === 'l') {
            e.preventDefault();
            if (window.auth) {
                window.auth.switchTab('login');
            }
        }
        
        // Alt + R for register tab
        if (e.altKey && e.key === 'r') {
            e.preventDefault();
            if (window.auth) {
                window.auth.switchTab('register');
            }
        }
        
        // Enter key in username field
        if (e.key === 'Enter') {
            const activeTab = document.querySelector('.tab-content.active');
            if (activeTab) {
                const form = activeTab.querySelector('form');
                if (form) {
                    form.dispatchEvent(new Event('submit'));
                }
            }
        }
    });
}

// Utility functions for debugging and development
window.debugUtils = {
    checkWebAuthnSupport: () => {
        console.log('WebAuthn Support:', {
            supported: !!window.PublicKeyCredential,
            conditionalMediation: window.PublicKeyCredential?.isConditionalMediationAvailable?.(),
            userVerifyingPlatformAuthenticator: window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.()
        });
    },
    
    testSecurityKeyDetection: async () => {
        try {
            const available = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
            console.log('Platform authenticator available:', available);
        } catch (error) {
            console.error('Error checking platform authenticator:', error);
        }
    }
};
