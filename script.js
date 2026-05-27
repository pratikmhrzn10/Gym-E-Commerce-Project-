document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('reg-username').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const messageEl = document.getElementById('reg-message');

    // Validation
    if (!username || !email || !password) {
        showMessage(messageEl, 'All fields are required!', 'error');
        return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showMessage(messageEl, 'Invalid email format', 'error');
        return;
    }
    if (password.length < 6) {
        showMessage(messageEl, 'Password must be at least 6 characters.', 'error');
        return;
    }

    try {
        const res = await fetch('/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        const data = await res.json();

        if (res.ok) {
            showMessage(messageEl, data.message || 'User Registered Successfully', 'success');
            
            // Dispatch Google Analytics signup event
            if (typeof gtag === 'function') {
                gtag('event', 'sign_up', {
                    method: 'email',
                    username: username
                });
            }

            document.getElementById('register-form').reset();
        } else {
            showMessage(messageEl, data.error || 'Registration failed', 'error');
        }
    } catch (err) {
        showMessage(messageEl, 'Server error', 'error');
    }
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('log-email').value;
    const password = document.getElementById('log-password').value;
    const messageEl = document.getElementById('log-message');

    if (!email || !password) {
        showMessage(messageEl, 'All fields are required!', 'error');
        return;
    }

    try {
        const res = await fetch('/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (res.ok) {
            const displayRole = data.role === 'admin' ? 'Admin' : 'User';
            showMessage(messageEl, `Login Successful (${displayRole})`, 'success');
            localStorage.setItem('token', data.token);

            // Dispatch Google Analytics login event
            if (typeof gtag === 'function') {
                gtag('event', 'login', {
                    method: 'email',
                    role: data.role
                });
            }

            setTimeout(() => {
                window.location.href = '/store.html';
            }, 1000);
        } else {
            showMessage(messageEl, data.error || 'Invalid Credentials', 'error');
        }
    } catch (err) {
        showMessage(messageEl, 'Server error', 'error');
    }
});

function showMessage(element, text, type) {
    element.textContent = text;
    element.className = `message ${type}`;
}

function toggleForms() {
    const loginSec = document.getElementById('login-section');
    const regSec = document.getElementById('register-section');
    if (loginSec.style.display === 'none') {
        loginSec.style.display = 'block';
        regSec.style.display = 'none';
        document.getElementById('log-message').textContent = '';
    } else {
        loginSec.style.display = 'none';
        regSec.style.display = 'block';
        document.getElementById('reg-message').textContent = '';
    }
}
