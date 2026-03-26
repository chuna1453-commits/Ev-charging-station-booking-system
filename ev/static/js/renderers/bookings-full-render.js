(function renderBookingsFull() {
    const app = document.getElementById('app');
    if (!app) return;

    const nav = (window.RendererComponents && window.RendererComponents.backNav)
        ? window.RendererComponents.backNav('EV Charge', '/frontend/home', 'Back to Home')
        : `
<nav>
    <div style="font-size: 1.5rem; font-weight: bold;">EV Charge</div>
    <a href="/frontend/home" style="color: white; text-decoration: none;">Back to Home</a>
</nav>`;

    app.innerHTML = `
${nav}
<div class="container">
    <h1>My Bookings</h1>
    <p style="margin-bottom: 1rem; color: #cbd5e1;">Need help? <a href="/frontend/support" style="color: #06b6d4;">Open Customer Support</a></p>
    <div class="filters">
        <button class="active" data-filter="all">All</button>
        <button data-filter="confirmed">Confirmed</button>
        <button data-filter="cancelled">Cancelled</button>
    </div>
    <div id="bookingsContainer">
        <div class="empty-state">
            <div class="empty-icon">...</div>
            <p>Loading your bookings...</p>
        </div>
    </div>
</div>`;
})();
