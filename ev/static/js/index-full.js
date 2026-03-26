const STATION_IMAGE_FALLBACK = '/static/images/station-placeholder.svg';

function safeImage(url) {
    const value = String(url || '').trim();
    return value || STATION_IMAGE_FALLBACK;
}

function renderFeaturedStations(stations) {
    const container = document.getElementById('stationsContainer');
    if (!container) return;

    if (!Array.isArray(stations) || !stations.length) {
        container.innerHTML = '<div class="loading">Featured stations will appear here soon.</div>';
        return;
    }

    container.innerHTML = stations.map((station) => `
        <div class="station-card">
            <img src="${safeImage(station.image_url)}" alt="${station.name}" onerror="this.onerror=null;this.src='${STATION_IMAGE_FALLBACK}'">
            <div class="station-info">
                <h3>${station.name}</h3>
                <p>${station.city}, ${station.pincode}</p>
                <p>${station.charging_types}</p>
                <div class="station-price">Rs ${station.price_per_hour}/hour</div>
                <button class="book-btn" data-station-id="${station.id}">Book Now</button>
            </div>
        </div>
    `).join('');
}

function loadUserStatus() {
    fetch('/api/user/profile')
        .then((r) => r.json())
        .then((data) => {
            const navAuth = document.getElementById('navAuth');
            if (!navAuth) return;
            if (data.success && data.user) {
                navAuth.innerHTML = `
                    <div class="user-menu">
                        <a href="#" class="nav-btn">${data.user.name}</a>
                        <ul class="user-menu-items">
                            <li><a href="/frontend/bookings">My Bookings</a></li>
                            ${data.user.is_admin ? '<li><a href="/frontend/admin">Admin Panel</a></li>' : ''}
                            <li><a href="#" data-action="logout">Logout</a></li>
                        </ul>
                    </div>
                `;
            } else {
                navAuth.innerHTML = `
                    <a href="/frontend/login" class="nav-btn">Login</a>
                    <a href="/frontend/register" style="color:white; text-decoration:none;">Register</a>
                `;
            }
        })
        .catch(() => {
            const navAuth = document.getElementById('navAuth');
            if (!navAuth) return;
            navAuth.innerHTML = `
                <a href="/frontend/login" class="nav-btn">Login</a>
                <a href="/frontend/register" style="color:white; text-decoration:none;">Register</a>
            `;
        });
}

function loadStations() {
    fetch('/api/stations')
        .then((r) => r.json())
        .then((data) => {
            if (data.success && Array.isArray(data.stations) && data.stations.length > 0) {
                renderFeaturedStations(data.stations.slice(0, 6));
                return;
            }
            renderFeaturedStations(window.INITIAL_FEATURED_STATIONS || []);
        })
        .catch(() => {
            renderFeaturedStations(window.INITIAL_FEATURED_STATIONS || []);
        });
}

function bookStation(stationId) {
    if (confirm('Redirect to booking page?')) {
        window.location.href = '/frontend/booking?station=' + stationId;
    }
}

function logout() {
    fetch('/api/logout', { method: 'POST' })
        .then(() => {
            window.location.href = '/frontend/home';
        });
}

document.addEventListener('click', (event) => {
    const logoutLink = event.target.closest('[data-action="logout"]');
    if (logoutLink) {
        event.preventDefault();
        logout();
        return;
    }

    const bookButton = event.target.closest('.book-btn[data-station-id]');
    if (bookButton) {
        bookStation(bookButton.dataset.stationId);
    }
});

loadUserStatus();
loadStations();
