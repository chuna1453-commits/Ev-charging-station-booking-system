(function renderSupportFull() {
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
    <h1>Customer Support</h1>
    <p class="subtitle">Create a support ticket or track existing support using your booking ID.</p>
    <div class="support-grid">
        <div class="support-card">
            <h2>Create Support Ticket</h2>
            <form id="supportForm">
                <label for="supportName">Name</label>
                <input id="supportName" type="text" placeholder="Your name" required>

                <label for="supportEmail">Email</label>
                <input id="supportEmail" type="email" placeholder="you@email.com" required>

                <label for="supportBookingId">Booking ID (optional)</label>
                <input id="supportBookingId" type="text" placeholder="EVXXXXXXXXXX">

                <label for="supportSubject">Subject</label>
                <input id="supportSubject" type="text" placeholder="Payment issue" required>

                <label for="supportMessage">Message</label>
                <textarea id="supportMessage" placeholder="Describe your issue..." required></textarea>

                <button type="submit" id="supportSubmitBtn">Submit Ticket</button>
            </form>
            <div id="supportCreateResult" class="support-output"></div>
        </div>

        <div class="support-card">
            <h2>Track Support by Booking ID</h2>
            <form id="supportLookupForm">
                <label for="lookupBookingId">Booking ID</label>
                <input id="lookupBookingId" type="text" placeholder="EVXXXXXXXXXX" required>
                <button type="submit">Lookup</button>
            </form>
            <div id="supportLookupResult" class="support-output"></div>
        </div>
    </div>
</div>`;
})();
