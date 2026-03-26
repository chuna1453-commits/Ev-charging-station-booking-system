(function render_login_full_render() {
    const app = document.getElementById('app');
    if (!app) return;

    app.innerHTML = `
<div class="container">
    <h1>EV Charger Login</h1>

    <form id="loginForm">
        <div class="form-group">
            <label for="email">Email Address</label>
            <input type="email" id="email" placeholder="your@email.com" required>
            <div class="error" id="emailError"></div>
        </div>

        <div class="form-group">
            <label for="password">Password</label>
            <input type="password" id="password" placeholder="Enter your password" required>
            <div class="error" id="passwordError"></div>
        </div>

        <button type="submit" id="submitBtn">Login</button>
        <div class="error" id="generalError"></div>
        <div class="success" id="successMsg"></div>
    </form>

    <div class="links">
        <p>Do not have an account? <a href="/frontend/register">Register here</a></p>
        <p><a href="/frontend/admin-login">Admin login page</a></p>
        <p><a href="/frontend/home">Back to Home</a></p>
    </div>
</div>`;
})();
