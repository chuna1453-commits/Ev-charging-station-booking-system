document.getElementById('priceRange').addEventListener('input', (e) => {
    document.getElementById('priceValue').textContent = 'Rs ' + e.target.value;
});

function performSearch() {
    const city = document.getElementById('city').value;
    const maxPrice = document.getElementById('priceRange').value;
    const chargingType = document.getElementById('chargingType').value;

    fetch('/api/stations')
        .then((r) => r.json())
        .then((data) => {
            let filtered = data.stations || [];
            filtered = filtered.filter((s) => {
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
                const cityQuery = city.toLowerCase();
                filtered = filtered.filter((s) => {
                    const cityText = String(s.city || '').toLowerCase();
                    const addressText = String(s.address || '').toLowerCase();
                    return cityText.includes(cityQuery) || addressText.includes(cityQuery);
                });
            }
            filtered = filtered.filter((s) => s.price_per_hour <= maxPrice);
            if (chargingType) {
                filtered = filtered.filter((s) => String(s.charging_types || '').toLowerCase().includes(chargingType.toLowerCase()));
            }

            const resultsDiv = document.getElementById('results');
            if (filtered.length > 0) {
                resultsDiv.innerHTML = filtered.map((s) => `
                    <div class="result-card">
                        <h3>${s.name}</h3>
                        <p>${s.address}</p>
                        <p>${s.charging_types}</p>
                        <p><strong>Rs ${s.price_per_hour}/hour</strong> | ${s.total_ports} ports available</p>
                        <div class="result-actions">
                            <button data-action="book" data-station-id="${s.id}">Book Now</button>
                            <button data-action="map" data-lat="${s.latitude}" data-lng="${s.longitude}">View Map</button>
                        </div>
                    </div>
                `).join('');
            } else {
                resultsDiv.innerHTML = '<p style="text-align: center; color: #cbd5e1;">No Maharashtra stations found matching your criteria.</p>';
            }
        });
}

function showMap(lat, lng) {
    const apiKey = (window.APP_CONFIG && window.APP_CONFIG.googleMapsApiKey) || '';
    const latNum = Number(lat);
    const lngNum = Number(lng);

    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
        alert('Unable to open map: invalid location coordinates.');
        return;
    }

    const encodedCoords = encodeURIComponent(`${latNum},${lngNum}`);
    const mapsUrl = apiKey
        ? `https://www.google.com/maps/embed/v1/view?key=${encodeURIComponent(apiKey)}&center=${encodedCoords}&zoom=16&maptype=roadmap`
        : `https://www.google.com/maps/search/?api=1&query=${encodedCoords}`;
    window.open(mapsUrl, '_blank');
}

const searchBtn = document.getElementById('searchBtn');
if (searchBtn) searchBtn.addEventListener('click', performSearch);

document.getElementById('results').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    if (button.dataset.action === 'book') {
        window.location.href = `/frontend/booking?station=${button.dataset.stationId}`;
    }

    if (button.dataset.action === 'map') {
        showMap(button.dataset.lat, button.dataset.lng);
    }
});

performSearch();
