(function render_register_full_render() {
    const app = document.getElementById('app');
    if (!app) return;

    app.innerHTML = `
<div class="container">
    <h1>EV Charger Registration</h1>
    <p class="subtitle">Join thousands using EV Charge</p>

    <form id="registerForm">
        <div class="form-group">
            <label for="name">Full Name</label>
            <input type="text" id="name" placeholder="John Doe" required>
            <div class="error" id="nameError"></div>
        </div>

        <div class="form-group">
            <label for="email">Email Address</label>
            <input type="email" id="email" placeholder="your@email.com" required>
            <div class="error" id="emailError"></div>
        </div>

        <div class="form-group">
            <label for="phone">Phone Number</label>
            <input type="tel" id="phone" placeholder="+91 9876543210" required>
            <div class="error" id="phoneError"></div>
        </div>

        <div class="form-group">
            <label for="password">Password</label>
            <input type="password" id="password" placeholder="At least 6 characters" required>
            <div class="error" id="passwordError"></div>
        </div>

        <button type="submit" id="submitBtn">Create Account</button>
        <div class="error" id="generalError"></div>
        <div class="success" id="successMsg"></div>
    </form>

    <div class="links">
        <p>Already have an account? <a href="/frontend/login">Login here</a></p>
        <p><a href="/frontend/home">Back to Home</a></p>
    </div>
</div>`;
})();
