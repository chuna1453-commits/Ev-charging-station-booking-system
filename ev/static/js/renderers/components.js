(function initRendererComponents() {
    function mount(targetId, html) {
        const target = document.getElementById(targetId);
        if (!target) return;
        target.innerHTML = html;
    }

    function decodeBase64Html(value) {
        return decodeURIComponent(escape(atob(value)));
    }

    function mountEncoded(targetId, encodedHtml) {
        mount(targetId, decodeBase64Html(encodedHtml));
    }

    function mainNav(options) {
        const cfg = options || {};
        const includeMyBookings = cfg.includeMyBookings !== false;
        const includeSupport = cfg.includeSupport !== false;
        const authSlot = cfg.authSlotId || '';
        return `
<nav>
    <div class="logo">EV Charge</div>
    <ul>
        <li><a href="/frontend/home">Home</a></li>
        <li><a href="/frontend/stations">Stations</a></li>
        <li><a href="/frontend/search">Search</a></li>
        ${includeMyBookings ? '<li><a href="/frontend/bookings">My Bookings</a></li>' : ''}
        ${includeSupport ? '<li><a href="/frontend/support">Support</a></li>' : ''}
        ${authSlot ? `<li id="${authSlot}"></li>` : ''}
    </ul>
</nav>`;
    }

    function backNav(title, backHref, backLabel) {
        return `
<nav>
    <div style="font-size: 1.5rem; font-weight: bold;">${title || 'EV Charge'}</div>
    <a href="${backHref || '/frontend/home'}" style="color: white; text-decoration: none;">${backLabel || 'Back to Home'}</a>
</nav>`;
    }

    function footer() {
        return `
<footer>
    <p>&copy; 2026 EV Charge. All rights reserved.</p>
    <p>Making EV charging accessible across India</p>
</footer>`;
    }

    window.RendererComponents = {
        mount,
        mountEncoded,
        mainNav,
        backNav,
        footer
    };
})();
