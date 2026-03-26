(function renderIndexFull() {
    if (!window.RendererComponents) return;

    const html = `
${window.RendererComponents.mainNav({ includeMyBookings: false, authSlotId: 'navAuth' })}

<section class="hero">
    <div class="hero-content">
        <h1>Online EV Charging Station Booking</h1>
        <p>Reserve your charging slot anytime, anywhere with just a few clicks</p>
        <a href="/frontend/stations" class="btn-primary">Book Now</a>
    </div>
</section>

<section class="features">
    <h2>Why Choose EV Charge?</h2>
    <div class="features-grid">
        <div class="feature-card"><div class="feature-icon">⚡</div><h3>Fast Charging</h3><p>Get your vehicle charged quickly with modern infrastructure.</p></div>
        <div class="feature-card"><div class="feature-icon">📍</div><h3>Strategic Locations</h3><p>Find charging stations across key Maharashtra cities.</p></div>
        <div class="feature-card"><div class="feature-icon">₹</div><h3>Affordable Pricing</h3><p>Competitive pricing for daily EV users.</p></div>
        <div class="feature-card"><div class="feature-icon">🔐</div><h3>Secure Payments</h3><p>UPI, card, wallet and net banking support.</p></div>
        <div class="feature-card"><div class="feature-icon">📱</div><h3>Easy Booking</h3><p>Simple booking flow and instant confirmation.</p></div>
        <div class="feature-card"><div class="feature-icon">🌍</div><h3>Real-time Status</h3><p>Track availability and booking details quickly.</p></div>
    </div>
</section>

<section class="stations-section">
    <h2>Featured Charging Stations</h2>
    <div class="stations-grid" id="stationsContainer"></div>
</section>

${window.RendererComponents.footer()}
`;

    window.RendererComponents.mount('app', html);
})();
