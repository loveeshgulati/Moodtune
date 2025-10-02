// ===== AUTHENTICATION ENHANCEMENT SCRIPT =====

// DOM Elements
const loginForm = document.getElementById('loginForm');
const togglePassword = document.getElementById('togglePassword');
const passwordInput = document.getElementById('password');
const emailInput = document.getElementById('email');
const loadingIcon = document.querySelector('.loading-icon');
const btnText = document.querySelector('.btn-text');
const toastContainer = document.getElementById('toastContainer');

// State management
let isSubmitting = false;

// ===== UTILITY FUNCTIONS =====
function showToast(message, type = 'info', duration = 5000) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas fa-${getIconForType(type)}"></i>
            <span>${message}</span>
        </div>
    `;
    
    toastContainer.appendChild(toast);
    
    // Fade in
    setTimeout(() => toast.classList.add('show'), 100);
    
    // Remove after duration
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toastContainer.contains(toast)) {
                toastContainer.removeChild(toast);
            }
        }, 300);
    }, duration);
}

function getIconForType(type) {
    const icons = {
        success: 'check-circle',
        error: 'exclamation-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };
    return icons[type] || 'info-circle';
}

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validatePassword(password) {
    // At least 6 characters for now (can be enhanced)
    return password.length >= 6;
}

function setSubmitState(submitting) {
    isSubmitting = submitting;
    const submitBtn = document.querySelector('.auth-btn.primary');
    
    if (submitting) {
        submitBtn.disabled = true;
        btnText.style.display = 'none';
        loadingIcon.style.display = 'inline-block';
        submitBtn.style.cursor = 'not-allowed';
    } else {
        submitBtn.disabled = false;
        btnText.style.display = 'inline';
        loadingIcon.style.display = 'none';
        submitBtn.style.cursor = 'pointer';
    }
}

function addInputValidation() {
    // Real-time validation for email
    emailInput.addEventListener('input', function() {
        const email = this.value.trim();
        const isValid = email === '' || validateEmail(email);
        
        if (isValid) {
            this.style.borderColor = 'rgba(255, 255, 255, 0.1)';
        } else {
            this.style.borderColor = '#ef476f';
        }
    });

    // Real-time validation for password
    passwordInput.addEventListener('input', function() {
        const password = this.value;
        const isValid = password === '' || validatePassword(password);
        
        if (isValid) {
            this.style.borderColor = 'rgba(255, 255, 255, 0.1)';
        } else {
            this.style.borderColor = '#ef476f';
        }
    });
}

// ===== PASSWORD VISIBILITY TOGGLE =====
function setupPasswordToggle() {
    if (togglePassword && passwordInput) {
        togglePassword.addEventListener('click', function() {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            
            const icon = this.querySelector('i');
            if (type === 'password') {
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            } else {
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            }
        });
    }
}

// ===== FORM SUBMISSION =====
function setupFormSubmission() {
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            if (isSubmitting) return;
            
            const email = emailInput.value.trim();
            const password = passwordInput.value;
            
            // Validation
            let hasErrors = false;
            
            if (!email) {
                showToast('Please enter your email address', 'error');
                emailInput.focus();
                hasErrors = true;
            } else if (!validateEmail(email)) {
                showToast('Please enter a valid email address', 'error');
                emailInput.focus();
                hasErrors = true;
            }
            
            if (!password && !hasErrors) {
                showToast('Please enter your password', 'error');
                passwordInput.focus();
                hasErrors = true;
            } else if (!validatePassword(password) && !hasErrors) {
                showToast('Password must be at least 6 characters long', 'error');
                passwordInput.focus();
                hasErrors = true;
            }
            
            if (hasErrors) return;
            
            // Set loading state
            setSubmitState(true);
            
            try {
                const response = await fetch('/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ email, password })
                });
                
                const data = await response.json();
                
                if (response.ok && data.success) {
                    showToast('Login successful! Redirecting...', 'success');
                    
                    // Clear form
                    loginForm.reset();
                    
                    // Redirect after a short delay
                    setTimeout(() => {
                        if (data.redirect) {
                            window.location.href = data.redirect;
                        } else {
                            window.location.href = '/';
                        }
                    }, 1500);
                    
                } else {
                    // Handle specific error messages
                    const errorMessage = data.error || 'Login failed. Please check your credentials.';
                    showToast(errorMessage, 'error');
                    
                    // Clear password field on error
                    passwordInput.value = '';
                    passwordInput.focus();
                }
                
            } catch (error) {
                console.error('Login error:', error);
                showToast('Connection error. Please try again.', 'error');
                
            } finally {
                setSubmitState(false);
            }
        });
    }
}

// ===== KEYBOARD SHORTCUTS =====
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Enter key on form elements
        if (e.key === 'Enter') {
            if (e.target === emailInput) {
                passwordInput.focus();
            } else if (e.target === passwordInput && !isSubmitting) {
                loginForm.dispatchEvent(new Event('submit'));
            }
        }
        
        // Escape key to clear form
        if (e.key === 'Escape') {
            if (document.activeElement === emailInput || document.activeElement === passwordInput) {
                document.activeElement.blur();
            }
        }
    });
}

// ===== VISUAL ENHANCEMENTS =====
function setupVisualEnhancements() {
    // Add focus animations
    const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="password"]');
    
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            this.parentElement.style.transform = 'translateY(-2px)';
            this.parentElement.style.transition = 'transform 0.2s ease';
        });
        
        input.addEventListener('blur', function() {
            this.parentElement.style.transform = 'translateY(0)';
        });
    });
    
    // Add button hover effects
    const buttons = document.querySelectorAll('.auth-btn');
    buttons.forEach(button => {
        button.addEventListener('mouseenter', function() {
            if (!this.disabled) {
                this.style.transform = 'translateY(-2px)';
            }
        });
        
        button.addEventListener('mouseleave', function() {
            if (!this.disabled) {
                this.style.transform = 'translateY(0)';
            }
        });
    });
}

// ===== AUTO-FILL DETECTION =====
function setupAutoFillDetection() {
    // Detect browser autofill and style accordingly
    const inputs = document.querySelectorAll('input');
    
    function checkAutoFill() {
        inputs.forEach(input => {
            if (input.matches(':-webkit-autofill')) {
                input.style.backgroundColor = 'rgba(0, 212, 255, 0.1)';
                input.style.borderColor = '#00d4ff';
            }
        });
    }
    
    // Check periodically for autofill
    setInterval(checkAutoFill, 500);
}

// ===== REMEMBER ME FUNCTIONALITY =====
function setupRememberMe() {
    const rememberCheckbox = document.getElementById('remember');
    const emailInput = document.getElementById('email');
    
    if (rememberCheckbox && emailInput) {
        // Load saved email on page load
        const savedEmail = localStorage.getItem('moodtunes_email');
        if (savedEmail) {
            emailInput.value = savedEmail;
            rememberCheckbox.checked = true;
        }
        
        // Save email when form is submitted successfully
        loginForm.addEventListener('submit', function() {
            if (rememberCheckbox.checked && validateEmail(emailInput.value)) {
                localStorage.setItem('moodtunes_email', emailInput.value);
            } else {
                localStorage.removeItem('moodtunes_email');
            }
        });
    }
}

// ===== INITIALIZATION =====
function initializeAuth() {
    // Setup all functionality
    setupPasswordToggle();
    setupFormSubmission();
    setupKeyboardShortcuts();
    setupVisualEnhancements();
    setupAutoFillDetection();
    setupRememberMe();
    addInputValidation();
    
    // Show welcome message
    setTimeout(() => {
        showToast('Welcome to MoodTunes! Please sign in to continue.', 'info', 3000);
    }, 500);
    
    console.log('🎵 MoodTunes Authentication Enhanced - Ready!');
}

// ===== START THE APPLICATION =====
document.addEventListener('DOMContentLoaded', initializeAuth);

// ===== ACCESSIBILITY ENHANCEMENTS =====
function setupAccessibility() {
    // Add proper ARIA labels
    const inputs = document.querySelectorAll('input');
    inputs.forEach(input => {
        if (!input.getAttribute('aria-label')) {
            const label = input.previousElementSibling;
            if (label && label.tagName === 'LABEL') {
                input.setAttribute('aria-label', label.textContent);
            }
        }
    });
    
    // Add proper focus management
    const firstInput = document.querySelector('input[type="email"]');
    if (firstInput) {
        firstInput.focus();
    }
}

// Initialize accessibility features
document.addEventListener('DOMContentLoaded', setupAccessibility);
