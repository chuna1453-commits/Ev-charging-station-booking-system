(function render_admin_full_render() {
    const app = document.getElementById('app');
    if (!app) return;
    const navHtml = (window.RendererComponents && window.RendererComponents.backNav)
        ? window.RendererComponents.backNav('EV Charge - Admin', '/frontend/home', 'Back to Home')
        : `
<nav>
    <div style="font-size: 1.5rem; font-weight: bold;">EV Charge - Admin</div>
    <a href="/frontend/home" style="color: white; text-decoration: none;">Back to Home</a>
</nav>`;

    app.innerHTML = `
${navHtml}

<div class="container">
    <h1>Admin Control Panel</h1>

    <div class="tabs">
        <button class="tab-btn active" data-tab="dashboard">Dashboard</button>
        <button class="tab-btn" data-tab="stations">Stations</button>
        <button class="tab-btn" data-tab="slots">Slots</button>
        <button class="tab-btn" data-tab="bookings">Bookings</button>
        <button class="tab-btn" data-tab="users">Users</button>
        <button class="tab-btn" data-tab="reports">Reports</button>
        <button class="tab-btn" data-tab="support">Support</button>
    </div>

    <div id="dashboard" class="tab-content active">
        <div class="stats-grid" id="statsGrid">
            <div class="stat-card">
                <div class="stat-icon">₹</div>
                <div class="stat-value" id="totalRevenue">₹0</div>
                <div class="stat-label">Total Revenue</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">📅</div>
                <div class="stat-value" id="totalBookings">0</div>
                <div class="stat-label">Total Bookings</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">👥</div>
                <div class="stat-value" id="totalUsers">0</div>
                <div class="stat-label">Registered Users</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">⚡</div>
                <div class="stat-value" id="totalStations">0</div>
                <div class="stat-label">Active Stations</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">🎫</div>
                <div class="stat-value" id="openSupportTickets">0</div>
                <div class="stat-label">Open Support Tickets</div>
            </div>
        </div>
    </div>

    <div id="stations" class="tab-content">
        <div class="form-section">
            <h2>Add New Charging Station</h2>
            <form id="stationForm">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                    <div class="form-group">
                        <label>Station Name</label>
                        <input type="text" id="stationName" required>
                    </div>
                    <div class="form-group">
                        <label>City</label>
                        <input type="text" id="stationCity" required>
                    </div>
                    <div class="form-group">
                        <label>Address</label>
                        <textarea id="stationAddress" required></textarea>
                    </div>
                    <div class="form-group">
                        <label>Pincode</label>
                        <input type="text" id="stationPincode" required>
                    </div>
                    <div class="form-group">
                        <label>Latitude</label>
                        <input type="number" id="stationLat" step="0.0001" required>
                    </div>
                    <div class="form-group">
                        <label>Longitude</label>
                        <input type="number" id="stationLng" step="0.0001" required>
                    </div>
                    <div class="form-group">
                        <label>Number of Ports</label>
                        <input type="number" id="stationPorts" min="1" required>
                    </div>
                    <div class="form-group">
                        <label>Charging Types</label>
                        <input type="text" id="stationTypes" placeholder="e.g., DC Fast Charging">
                    </div>
                    <div class="form-group">
                        <label>Price per Hour (₹)</label>
                        <input type="number" id="stationPrice" min="0" required>
                    </div>
                    <div class="form-group">
                        <label>Image URL</label>
                        <input type="url" id="stationImage" placeholder="/static/images/station-placeholder.svg">
                    </div>
                </div>
                <button type="submit">Add Station</button>
                <div id="stationMsg" class="message" style="display:none;"></div>
            </form>
        </div>

        <div class="form-section">
            <div style="display:flex; justify-content: space-between; align-items:center; gap: 1rem;">
                <h2>All Stations</h2>
                <button type="button" id="stationsRefreshBtn">Refresh</button>
            </div>
            <div id="stationsMsg" class="message" style="display:none;"></div>
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>City</th>
                        <th>Ports</th>
                        <th>Price/hr</th>
                        <th>Active</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="stationsBody">
                    <tr><td colspan="7">Loading...</td></tr>
                </tbody>
            </table>
        </div>
    </div>

    <div id="slots" class="tab-content">
        <div class="form-section">
            <h2>Manage Charging Slots (Block Dates)</h2>
            <form id="blockoutForm">
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                    <div class="form-group">
                        <label>Station</label>
                        <select id="blockoutStation" required></select>
                    </div>
                    <div class="form-group">
                        <label>Date</label>
                        <input type="date" id="blockoutDate" required>
                    </div>
                    <div class="form-group" style="grid-column: 1 / -1;">
                        <label>Reason (optional)</label>
                        <input type="text" id="blockoutReason" placeholder="Maintenance, holiday, etc.">
                    </div>
                </div>
                <button type="submit">Block This Date</button>
                <div id="blockoutMsg" class="message" style="display:none;"></div>
            </form>
        </div>

        <div class="form-section">
            <div style="display:flex; justify-content: space-between; align-items:center; gap: 1rem;">
                <h2>Existing Blockouts</h2>
                <button type="button" id="blockoutsRefreshBtn">Refresh</button>
            </div>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1rem;">
                <div class="form-group">
                    <label>Filter Station</label>
                    <select id="blockoutsFilterStation"></select>
                </div>
                <div class="form-group">
                    <label>Filter Date</label>
                    <input type="date" id="blockoutsFilterDate">
                </div>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Station</th>
                        <th>Reason</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="blockoutsBody">
                    <tr><td colspan="4">Loading...</td></tr>
                </tbody>
            </table>
        </div>
    </div>

    <div id="bookings" class="tab-content">
        <div class="form-section">
            <div style="display:flex; justify-content: space-between; align-items:center; gap: 1rem;">
                <h2>All Bookings</h2>
                <button type="button" id="bookingsRefreshBtn">Refresh</button>
            </div>
            <div id="bookingsMsg" class="message" style="display:none;"></div>
            <table id="bookingsTable">
                <thead>
                    <tr>
                        <th>Booking ID</th>
                        <th>User</th>
                        <th>Station</th>
                        <th>Date</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Payment</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="bookingsBody">
                    <tr><td colspan="8">Loading...</td></tr>
                </tbody>
            </table>
        </div>
    </div>

    <div id="users" class="tab-content">
        <div class="form-section">
            <div style="display:flex; justify-content: space-between; align-items:center; gap: 1rem;">
                <h2>Manage Users</h2>
                <button type="button" id="usersRefreshBtn">Refresh</button>
            </div>
            <div id="usersMsg" class="message" style="display:none;"></div>
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Bookings</th>
                        <th>Admin</th>
                        <th>Active</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="usersBody">
                    <tr><td colspan="7">Loading...</td></tr>
                </tbody>
            </table>
        </div>
    </div>

    <div id="reports" class="tab-content">
        <div class="form-section">
            <h2>Generate Reports</h2>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div class="form-group">
                    <label>From</label>
                    <input type="date" id="reportFrom" required>
                </div>
                <div class="form-group">
                    <label>To</label>
                    <input type="date" id="reportTo" required>
                </div>
            </div>
            <div style="display:flex; gap: 1rem; flex-wrap: wrap;">
                <button type="button" id="reportGenerateBtn">Generate Summary</button>
                <button type="button" id="reportDownloadBtn">Download Bookings CSV</button>
            </div>
            <div id="reportMsg" class="message" style="display:none;"></div>
            <div id="reportOutput" style="margin-top: 1rem;"></div>
        </div>
    </div>

    <div id="support" class="tab-content">
        <div class="form-section">
            <div style="display:flex; justify-content: space-between; align-items:center; gap: 1rem;">
                <h2>Support Tickets</h2>
                <button type="button" id="supportRefreshBtn">Refresh</button>
            </div>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1rem;">
                <div class="form-group">
                    <label>Status</label>
                    <select id="supportStatusFilter">
                        <option value="">All</option>
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                    </select>
                </div>
            </div>
            <div id="supportMsg" class="message" style="display:none;"></div>
            <table>
                <thead>
                    <tr>
                        <th>Ticket</th>
                        <th>Booking</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Subject</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="supportBody">
                    <tr><td colspan="7">Loading...</td></tr>
                </tbody>
            </table>
        </div>
    </div>
</div>`;
})();
