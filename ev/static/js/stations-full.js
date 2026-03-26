const STATION_IMAGE_FALLBACK = '/static/images/station-placeholder.svg';

function safeImage(url) {
    const value = String(url || '').trim();
    return value || STATION_IMAGE_FALLBACK;
}

function getStationsGrid() {
    return document.getElementById('stationsGrid');
}

function filterStations(rawStations, city = '', pincode = '') {
    let stations = Array.isArray(rawStations) ? rawStations.slice() : [];
    stations = stations.filter((s) => {
        const cityText = String(s.city || '').toLowerCase();
        const addressText = String(s.address || '').toLowerCase();
        return cityText.includes('mumbai') ||
            cityText.includes('pune') ||
            cityText.includes('nagpur') ||
            cityText.includes('nashik') ||
            cityText.includes('sambhajinagar') ||
            addressText.includes('maharashtra');
    });

    if (city) {
        stations = stations.filter((s) => String(s.city || '').toLowerCase().includes(city.toLowerCase()));
    }
    if (pincode) {
        stations = stations.filter((s) => String(s.pincode || '').includes(pincode));
    }

    return stations;
}

function renderStations(stations, emptyMessage) {
    const grid = getStationsGrid();
    if (!grid) return;

    if (!stations.length) {
        grid.innerHTML = `<div class="loading">${emptyMessage}</div>`;
        return;
    }

    grid.innerHTML = stations.map((s) => `
        <div class="station-card">
            <img src="${safeImage(s.image_url)}" alt="${s.name}" onerror="this.onerror=null;this.src='${STATION_IMAGE_FALLBACK}'">
            <div class="station-info">
                <h3>${s.name}</h3>
                <p>${s.address}, ${s.city}</p>
                <p style="color:#e2e8f0;">${s.charging_types}</p>
                <div class="station-details">
                    <div class="detail-item"><div class="detail-label">Ports</div><div class="detail-value">${s.total_ports}</div></div>
                    <div class="detail-item"><div class="detail-label">Available</div><div class="detail-value">Check</div></div>
                </div>
                <div class="price">Rs ${s.price_per_hour}/hour</div>
                <button class="book-station-btn" data-station-id="${s.id}" data-station-name="${s.name}">Book Now</button>
            </div>
        </div>
    `).join('');
}

function renderFromInitialData(city = '', pincode = '') {
    const stations = filterStations(window.INITIAL_STATIONS || [], city, pincode);
    renderStations(stations, 'No stations found. Try different filters.');
}

function loadStations(city = '', pincode = '') {
    fetch('/api/stations')
        .then((r) => r.json())
        .then((data) => {
            if (!data.success || !Array.isArray(data.stations)) {
                renderFromInitialData(city, pincode);
                return;
            }

            const stations = filterStations(data.stations, city, pincode);
            renderStations(stations, 'No Maharashtra stations found. Try different filters.');
        })
        .catch(() => {
            renderFromInitialData(city, pincode);
        });
}

function searchStations() {
    const city = document.getElementById('cityFilter')?.value || '';
    const pincode = document.getElementById('pincodeFilter')?.value || '';
    loadStations(city, pincode);
}

function clearFilters() {
    const city = document.getElementById('cityFilter');
    const pincode = document.getElementById('pincodeFilter');
    if (city) city.value = '';
    if (pincode) pincode.value = '';
    loadStations();
}

function bookStation(stationId) {
    window.location.href = `/frontend/booking?station=${stationId}`;
}

const logo = document.getElementById('navLogo');
if (logo) {
    logo.addEventListener('click', () => {
        window.location.href = '/frontend/home';
    });
}

const searchBtn = document.getElementById('searchBtn');
if (searchBtn) searchBtn.addEventListener('click', searchStations);

const clearBtn = document.getElementById('clearBtn');
if (clearBtn) clearBtn.addEventListener('click', clearFilters);

const grid = getStationsGrid();
if (grid) {
    grid.addEventListener('click', (event) => {
        const button = event.target.closest('.book-station-btn');
        if (!button) return;
        bookStation(button.dataset.stationId);
    });
}

loadStations();
