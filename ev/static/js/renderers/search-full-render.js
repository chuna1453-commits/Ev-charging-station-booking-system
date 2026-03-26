(function renderSearchFull() {
    if (!window.RendererComponents) return;

    const html = `
${window.RendererComponents.backNav('EV Charge', '/frontend/home', 'Back Home')}

<div class="container">
    <h1>Maharashtra Station Search</h1>

    <div class="search-group">
        <label for="city">City</label>
        <select id="city">
            <option value="">All Maharashtra Cities</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Navi Mumbai">Navi Mumbai</option>
            <option value="Pune">Pune</option>
            <option value="Nagpur">Nagpur</option>
            <option value="Nashik">Nashik</option>
            <option value="Chhatrapati Sambhajinagar">Chhatrapati Sambhajinagar</option>
        </select>
    </div>

    <div class="search-group">
        <label for="priceRange">Max Price per Hour (Rs)</label>
        <input type="range" id="priceRange" min="0" max="100" value="100">
        <span id="priceValue">Rs 100</span>
    </div>

    <div class="search-group">
        <label for="chargingType">Charging Type</label>
        <select id="chargingType">
            <option value="">All Types</option>
            <option value="Fast">Fast Charging</option>
            <option value="Standard">Standard Charging</option>
            <option value="Ultra">Ultra Fast Charging</option>
            <option value="Smart">Smart Charging</option>
        </select>
    </div>

    <button id="searchBtn">Search</button>
    <div class="results" id="results"></div>
</div>
`;

    window.RendererComponents.mount('app', html);
})();
