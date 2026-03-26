(function renderStationsFull() {
    if (!window.RendererComponents) return;

    const html = `
${window.RendererComponents.mainNav({ includeMyBookings: true })}

<div class="container">
    <h1>Find your city charging station</h1>

    <div class="filters">
        <input type="text" id="cityFilter" placeholder="Search Maharashtra city...">
        <input type="text" id="pincodeFilter" placeholder="Search by pincode...">
        <button id="searchBtn">Search</button>
        <button id="clearBtn">Clear Filters</button>
    </div>

    <div class="stations-grid" id="stationsGrid">
        <div class="loading">Loading stations...</div>
    </div>
</div>
`;

    window.RendererComponents.mount('app', html);

    const logo = document.querySelector('nav .logo');
    if (logo) logo.id = 'navLogo';
})();
