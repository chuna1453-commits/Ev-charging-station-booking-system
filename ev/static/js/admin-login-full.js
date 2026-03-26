(function initAdminLoginFull() {
    const form = document.getElementById('adminLoginForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email = (document.getElementById('email')?.value || '').trim();
        const password = document.getElementById('password')?.value || '';
        const submitBtn = document.getElementById('submitBtn');

        const emailError = document.getElementById('emailError');
        const passwordError = document.getElementById('passwordError');
        const generalError = document.getElementById('generalError');
        const successMsg = document.getElementById('successMsg');

        if (emailError) emailError.textContent = '';
        if (passwordError) passwordError.textContent = '';
        if (generalError) generalError.textContent = '';
        if (successMsg) successMsg.textContent = '';

        if (!email) {
            if (emailError) emailError.textContent = 'Email is required.';
            return;
        }

        if (!password) {
            if (passwordError) passwordError.textContent = 'Password is required.';
            return;
        }

        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Logging in...';
        }

        try {
            const response = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();
            if (data.success) {
                if (successMsg) successMsg.textContent = 'Login successful! Redirecting...';
                setTimeout(() => (window.location.href = '/frontend/admin'), 900);
                return;
            }
            if (generalError) generalError.textContent = data.message || 'Login failed';
        } catch (err) {
            if (generalError) generalError.textContent = 'Connection error. Please try again.';
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Login';
            }
        }
    });
})();

