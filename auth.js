/**
 * ECORUTA AUTHENTICATION LOGIC
 * Handles Login, Registration, and Validation
 */

document.addEventListener('DOMContentLoaded', () => {
    
    // --- COMMON UTILITIES ---
    
    // Password Visibility Toggle
    const togglePasswordBtn = document.getElementById('toggle-password');
    if (togglePasswordBtn) {
        togglePasswordBtn.addEventListener('click', () => {
            const passwordInput = document.getElementById('password');
            const icon = togglePasswordBtn.querySelector('i');
            
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                icon.setAttribute('data-lucide', 'eye-off');
            } else {
                passwordInput.type = 'password';
                icon.setAttribute('data-lucide', 'eye');
            }
            lucide.createIcons();
        });
    }

    // Show Error Message
    const showError = (errorId, message) => {
        const errorElement = document.getElementById(errorId);
        if (errorElement) {
            const textElement = errorElement.querySelector('span');
            textElement.textContent = message;
            errorElement.classList.add('active');
            
            // Auto hide after 5 seconds
            setTimeout(() => {
                errorElement.classList.remove('active');
            }, 5000);
        }
    };

    // --- LOGIN LOGIC ---
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            
            // 1. Check Hardcoded Default
            if (email === 'test@test.com' && password === '1234') {
                handleLoginSuccess({ name: 'Usuario Test', email });
                return;
            }
            
            // 2. Check localStorage
            const storedUser = JSON.parse(localStorage.getItem('ecoruta_user'));
            if (storedUser && storedUser.email === email && storedUser.password === password) {
                handleLoginSuccess(storedUser);
                return;
            }
            
            showError('login-error', 'Correo electrónico o contraseña incorrectos.');
        });
    }

    const handleLoginSuccess = (user) => {
        // Mark session
        sessionStorage.setItem('ecoruta_session', JSON.stringify({
            ...user,
            isLoggedIn: true,
            loginTime: new Date().getTime()
        }));
        
        // Redirect to home/dashboard
        window.location.href = 'dashboard.html';
    };


    // --- REGISTER LOGIC ---
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        const passwordInput = document.getElementById('password');
        const confirmInput = document.getElementById('confirm-password');
        const rules = {
            length: /.{8,}/,
            upper: /[A-Z]/,
            lower: /[a-z]/,
            number: /[0-9]/,
            special: /[!@#$%^&*(),.?":{}|<>_+\-=\[\]\\|~`]/
        };

        // Real-time password validation
        passwordInput.addEventListener('input', () => {
            const val = passwordInput.value;
            Object.keys(rules).forEach(rule => {
                const element = document.querySelector(`[data-rule="${rule}"]`);
                if (!element) return;

                const isCorrect = rules[rule].test(val);
                
                // Update text color
                if (isCorrect) {
                    element.classList.add('valid');
                } else {
                    element.classList.remove('valid');
                }

                // Correctly update Lucide icon regardless of SVG replacement
                const iconElement = element.querySelector('i, svg');
                if (iconElement) {
                    const newIconName = isCorrect ? 'check-circle' : 'circle';
                    // Replace the existing icon (i or svg) with a fresh i tag for Lucide
                    const newIcon = document.createElement('i');
                    newIcon.setAttribute('data-lucide', newIconName);
                    iconElement.replaceWith(newIcon);
                }
            });
            // Re-render only the modified icons
            lucide.createIcons();
        });

        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const name = document.getElementById('fullname').value;
            const email = document.getElementById('email').value;
            const password = passwordInput.value;
            const confirm = confirmInput.value;
            
            // Validate all rules
            const allValid = Object.values(rules).every(re => re.test(password));
            if (!allValid) {
                showError('register-error', 'La contraseña no cumple con los requisitos de seguridad.');
                return;
            }
            
            // Check confirm match
            if (password !== confirm) {
                showError('register-error', 'Las contraseñas no coinciden.');
                return;
            }
            
            // Save to LocalStorage
            const newUser = {
                name,
                email,
                password, // Note: For real apps, never store plaintext passwords
                ecoTokens: 0,
                scans: 0,
                joinedAt: new Date().toISOString()
            };
            
            localStorage.setItem('ecoruta_user', JSON.stringify(newUser));
            handleLoginSuccess(newUser);
        });
    }
});
