let stationsCache = [];

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function setMessage(targetId, type, text) {
    const el = document.getElementById(targetId);
    if (!el) return;
    if (!text) {
        el.style.display = 'none';
        return;
    }
    el.style.display = 'block';
    el.className = `message ${type === 'success' ? 'success' : 'error'}`;
    el.textContent = text;
}

async function apiJson(url, options) {
    const response = await fetch(url, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) {
        const message = data.message || `Request failed (${response.status})`;
        throw new Error(message);
    }
    return data;
}

async function fetchStations() {
    const data = await apiJson('/api/admin/stations?include_inactive=1');
    stationsCache = data.stations || [];
    return stationsCache;
}

function switchTab(tabName, buttonEl) {
    document.querySelectorAll('.tab-content').forEach((tab) => tab.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach((btn) => btn.classList.remove('active'));

    const tab = document.getElementById(tabName);
    if (tab) tab.classList.add('active');
    if (buttonEl) buttonEl.classList.add('active');

    if (tabName === 'dashboard') loadDashboard();
    if (tabName === 'stations') loadStationsAdmin();
    if (tabName === 'slots') {
        const load = stationsCache.length ? Promise.resolve(stationsCache) : fetchStations().catch(() => []);
        load.finally(() => {
            ensureStationDropdowns();
            loadBlockouts();
        });
    }
    if (tabName === 'bookings') loadAllBookings();
    if (tabName === 'users') loadUsers();
    if (tabName === 'reports') initReportDefaults();
    if (tabName === 'support') loadSupportTickets();
}

async function loadDashboard() {
    try {
        const data = await apiJson('/api/admin/dashboard');
        document.getElementById('totalRevenue').textContent = '₹' + (data.stats.total_revenue ?? 0);
        document.getElementById('totalBookings').textContent = data.stats.total_bookings ?? 0;
        document.getElementById('totalUsers').textContent = data.stats.total_users ?? 0;
        document.getElementById('totalStations').textContent = data.stats.total_stations ?? 0;
        const support = document.getElementById('openSupportTickets');
        if (support) support.textContent = data.stats.open_support_tickets ?? 0;
    } catch (err) {
        // No visible message on dashboard by default
    }
}

async function loadStationsAdmin() {
    setMessage('stationsMsg', null, null);
    const tbody = document.getElementById('stationsBody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="7">Loading...</td></tr>';

    try {
        await fetchStations();
        renderStationsTable(stationsCache);
        ensureStationDropdowns();
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="7">Failed to load stations</td></tr>';
        setMessage('stationsMsg', 'error', err.message);
    }
}

function renderStationsTable(stations) {
    const tbody = document.getElementById('stationsBody');
    if (!tbody) return;
    if (!stations.length) {
        tbody.innerHTML = '<tr><td colspan="7">No stations found</td></tr>';
        return;
    }

    tbody.innerHTML = stations.map((s) => `
        <tr data-station-id="${s.id}">
            <td>${s.id}</td>
            <td><input type="text" class="station-name" value="${escapeHtml(s.name)}"></td>
            <td><input type="text" class="station-city" value="${escapeHtml(s.city)}"></td>
            <td><input type="number" min="1" class="station-ports" value="${s.total_ports ?? 1}"></td>
            <td><input type="number" min="0" step="0.01" class="station-price" value="${s.price_per_hour ?? 0}"></td>
            <td style="text-align:center;">
                <input type="checkbox" class="station-active" ${s.is_active ? 'checked' : ''}>
            </td>
            <td><button type="button" class="station-save-btn">Save</button></td>
        </tr>
    `).join('');
}

async function updateStationFromRow(row) {
    const stationId = row.dataset.stationId;
    const name = row.querySelector('.station-name')?.value;
    const city = row.querySelector('.station-city')?.value;
    const ports = row.querySelector('.station-ports')?.value;
    const price = row.querySelector('.station-price')?.value;
    const active = row.querySelector('.station-active')?.checked;

    await apiJson(`/api/admin/stations/${stationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name,
            city,
            total_ports: Number(ports),
            price_per_hour: Number(price),
            is_active: Boolean(active)
        })
    });
}

function ensureStationDropdowns() {
    const selects = [
        document.getElementById('blockoutStation'),
        document.getElementById('blockoutsFilterStation')
    ].filter(Boolean);

    if (!selects.length) return;

    if (!stationsCache.length) {
        selects.forEach((sel) => {
            const includeAll = sel.id === 'blockoutsFilterStation';
            sel.innerHTML = includeAll
                ? '<option value="">All stations</option>'
                : '<option value="" disabled selected>No stations found</option>';
        });
        return;
    }

    const options = stationsCache.map((s) => `<option value="${s.id}">${s.name} (${s.city})</option>`).join('');
    selects.forEach((sel) => {
        const includeAll = sel.id === 'blockoutsFilterStation';
        sel.innerHTML = (includeAll ? '<option value="">All stations</option>' : '<option value="" disabled selected>Select station</option>') + options;
    });
}

async function loadAllBookings() {
    setMessage('bookingsMsg', null, null);
    const tbody = document.getElementById('bookingsBody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="8">Loading...</td></tr>';

    try {
        const data = await apiJson('/api/admin/bookings');
        renderBookingsTable(data.bookings || []);
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="8">Failed to load bookings</td></tr>';
        setMessage('bookingsMsg', 'error', err.message);
    }
}

function renderBookingsTable(bookings) {
    const tbody = document.getElementById('bookingsBody');
    if (!tbody) return;
    if (!bookings.length) {
        tbody.innerHTML = '<tr><td colspan="8">No bookings found</td></tr>';
        return;
    }

    const statusOptions = (current) => ['confirmed', 'completed', 'cancelled'].map((s) => `<option value="${s}" ${s === current ? 'selected' : ''}>${s}</option>`).join('');
    const paymentOptions = (current) => ['pending', 'completed', 'refunded'].map((s) => `<option value="${s}" ${s === current ? 'selected' : ''}>${s}</option>`).join('');

    tbody.innerHTML = bookings.map((b) => `
        <tr data-booking-id="${b.booking_id}">
            <td>${b.booking_id}</td>
            <td>${b.user_name}</td>
            <td>${b.station_name}</td>
            <td>${b.booking_date}</td>
            <td>₹${b.total_price}</td>
            <td>
                <select class="booking-status">${statusOptions(String(b.status || '').toLowerCase())}</select>
            </td>
            <td>
                <select class="booking-payment">${paymentOptions(String(b.payment_status || '').toLowerCase())}</select>
            </td>
            <td><button type="button" class="booking-save-btn">Save</button></td>
        </tr>
    `).join('');
}

async function updateBookingFromRow(row) {
    const bookingId = row.dataset.bookingId;
    const status = row.querySelector('.booking-status')?.value;
    const payment_status = row.querySelector('.booking-payment')?.value;
    await apiJson(`/api/admin/bookings/${encodeURIComponent(bookingId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, payment_status })
    });
}

async function loadUsers() {
    setMessage('usersMsg', null, null);
    const tbody = document.getElementById('usersBody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="7">Loading...</td></tr>';

    try {
        const data = await apiJson('/api/admin/users');
        renderUsersTable(data.users || []);
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="7">Failed to load users</td></tr>';
        setMessage('usersMsg', 'error', err.message);
    }
}

function renderUsersTable(users) {
    const tbody = document.getElementById('usersBody');
    if (!tbody) return;
    if (!users.length) {
        tbody.innerHTML = '<tr><td colspan="7">No users found</td></tr>';
        return;
    }

    tbody.innerHTML = users.map((u) => `
        <tr data-user-id="${u.id}">
            <td>${u.id}</td>
            <td>${u.name}</td>
            <td>${u.email}</td>
            <td>${u.bookings_count ?? 0}</td>
            <td style="text-align:center;"><input type="checkbox" class="user-admin" ${u.is_admin ? 'checked' : ''}></td>
            <td style="text-align:center;"><input type="checkbox" class="user-active" ${u.is_active ? 'checked' : ''}></td>
            <td><button type="button" class="user-save-btn">Save</button></td>
        </tr>
    `).join('');
}

async function updateUserFromRow(row) {
    const userId = row.dataset.userId;
    const is_admin = row.querySelector('.user-admin')?.checked;
    const is_active = row.querySelector('.user-active')?.checked;
    await apiJson(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_admin, is_active })
    });
}

async function loadBlockouts() {
    setMessage('blockoutMsg', null, null);
    const tbody = document.getElementById('blockoutsBody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="4">Loading...</td></tr>';

    // Ensure dropdowns are populated even if the user opens Slots first.
    if (!stationsCache.length) {
        try {
            await fetchStations();
        } catch (err) {
            // Continue; blockouts can still load without station list.
        }
        ensureStationDropdowns();
    }

    const stationId = document.getElementById('blockoutsFilterStation')?.value || '';
    const date = document.getElementById('blockoutsFilterDate')?.value || '';
    const params = new URLSearchParams();
    if (stationId) params.set('station_id', stationId);
    if (date) params.set('date', date);

    try {
        const data = await apiJson(`/api/admin/blockouts?${params.toString()}`);
        renderBlockoutsTable(data.blockouts || []);
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="4">Failed to load blockouts</td></tr>';
        setMessage('blockoutMsg', 'error', err.message);
    }
}

function renderBlockoutsTable(blockouts) {
    const tbody = document.getElementById('blockoutsBody');
    if (!tbody) return;
    if (!blockouts.length) {
        tbody.innerHTML = '<tr><td colspan="4">No blockouts found</td></tr>';
        return;
    }

    tbody.innerHTML = blockouts.map((b) => `
        <tr data-blockout-id="${b.id}">
            <td>${b.block_date}</td>
            <td>${b.station_name}</td>
            <td>${b.reason || ''}</td>
            <td><button type="button" class="blockout-delete-btn">Delete</button></td>
        </tr>
    `).join('');
}

async function deleteBlockoutFromRow(row) {
    const id = row.dataset.blockoutId;
    await apiJson(`/api/admin/blockouts/${id}`, { method: 'DELETE' });
}

function initReportDefaults() {
    const fromEl = document.getElementById('reportFrom');
    const toEl = document.getElementById('reportTo');
    if (!fromEl || !toEl) return;

    if (fromEl.value && toEl.value) return;

    const today = new Date();
    const to = today.toISOString().slice(0, 10);
    const fromDate = new Date(today.getTime() - 29 * 24 * 60 * 60 * 1000);
    const from = fromDate.toISOString().slice(0, 10);
    fromEl.value = from;
    toEl.value = to;
}

async function generateReportSummary() {
    setMessage('reportMsg', null, null);
    const from = document.getElementById('reportFrom')?.value;
    const to = document.getElementById('reportTo')?.value;
    const out = document.getElementById('reportOutput');
    if (out) out.innerHTML = '';
    if (!from || !to) {
        setMessage('reportMsg', 'error', 'Please select a date range');
        return;
    }

    try {
        const data = await apiJson(`/api/admin/reports/summary?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
        if (!out) return;
        out.innerHTML = `
            <div class="form-section" style="margin-bottom:0;">
                <h3>Summary (${data.range.from} to ${data.range.to})</h3>
                <p><strong>Total bookings:</strong> ${data.summary.total_bookings}</p>
                <p><strong>Cancelled bookings:</strong> ${data.summary.cancelled_bookings}</p>
                <p><strong>Revenue:</strong> ₹${data.summary.revenue_total}</p>
            </div>
            <div class="form-section">
                <h3>Top Stations (by revenue)</h3>
                <table>
                    <thead><tr><th>Station</th><th>Bookings</th><th>Revenue</th></tr></thead>
                    <tbody>
                        ${(data.by_station || []).map((s) => `<tr><td>${s.station_name}</td><td>${s.bookings}</td><td>₹${s.revenue}</td></tr>`).join('') || '<tr><td colspan="3">No data</td></tr>'}
                    </tbody>
                </table>
            </div>
            <div class="form-section">
                <h3>By Day</h3>
                <table>
                    <thead><tr><th>Date</th><th>Bookings</th><th>Revenue</th></tr></thead>
                    <tbody>
                        ${(data.by_day || []).map((d) => `<tr><td>${d.day}</td><td>${d.bookings}</td><td>₹${d.revenue}</td></tr>`).join('') || '<tr><td colspan="3">No data</td></tr>'}
                    </tbody>
                </table>
            </div>
        `;
        setMessage('reportMsg', 'success', 'Report generated');
    } catch (err) {
        setMessage('reportMsg', 'error', err.message);
    }
}

function downloadBookingsCsv() {
    setMessage('reportMsg', null, null);
    const from = document.getElementById('reportFrom')?.value;
    const to = document.getElementById('reportTo')?.value;
    if (!from || !to) {
        setMessage('reportMsg', 'error', 'Please select a date range');
        return;
    }
    window.location.href = `/api/admin/reports/bookings.csv?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
}

async function loadSupportTickets() {
    setMessage('supportMsg', null, null);
    const tbody = document.getElementById('supportBody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="7">Loading...</td></tr>';

    const status = document.getElementById('supportStatusFilter')?.value || '';
    const url = status ? `/api/admin/support/tickets?status=${encodeURIComponent(status)}` : '/api/admin/support/tickets';

    try {
        const data = await apiJson(url);
        renderSupportTickets(data.tickets || []);
    } catch (err) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="7">Failed to load tickets</td></tr>';
        setMessage('supportMsg', 'error', err.message);
    }
}

function renderSupportTickets(tickets) {
    const tbody = document.getElementById('supportBody');
    if (!tbody) return;
    if (!tickets.length) {
        tbody.innerHTML = '<tr><td colspan="7">No tickets found</td></tr>';
        return;
    }

    const statusOptions = (current) => ['open', 'in_progress', 'resolved', 'closed'].map((s) => `<option value="${s}" ${s === current ? 'selected' : ''}>${s}</option>`).join('');

    tbody.innerHTML = tickets.map((t) => `
        <tr data-ticket-id="${t.ticket_id}">
            <td>${t.ticket_id}</td>
            <td>${t.booking_id || ''}</td>
            <td>${t.name}</td>
            <td>${t.email}</td>
            <td>${t.subject}</td>
            <td><select class="ticket-status">${statusOptions(String(t.status || '').toLowerCase())}</select></td>
            <td><button type="button" class="ticket-save-btn">Save</button></td>
        </tr>
    `).join('');
}

async function updateTicketFromRow(row) {
    const ticketId = row.dataset.ticketId;
    const status = row.querySelector('.ticket-status')?.value;
    await apiJson(`/api/admin/support/tickets/${encodeURIComponent(ticketId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
    });
}

// Event wiring
document.querySelectorAll('.tab-btn[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab, btn));
});

const stationForm = document.getElementById('stationForm');
if (stationForm) {
    stationForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        setMessage('stationMsg', null, null);

        const stationData = {
            name: document.getElementById('stationName').value,
            address: document.getElementById('stationAddress').value,
            city: document.getElementById('stationCity').value,
            pincode: document.getElementById('stationPincode').value,
            latitude: parseFloat(document.getElementById('stationLat').value),
            longitude: parseFloat(document.getElementById('stationLng').value),
            total_ports: parseInt(document.getElementById('stationPorts').value, 10),
            charging_types: document.getElementById('stationTypes').value,
            price_per_hour: parseFloat(document.getElementById('stationPrice').value),
            image_url: document.getElementById('stationImage').value
        };

        try {
            await apiJson('/api/admin/stations', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(stationData)
            });
            setMessage('stationMsg', 'success', 'Station added successfully');
            stationForm.reset();
            await loadStationsAdmin();
        } catch (err) {
            setMessage('stationMsg', 'error', err.message);
        }
    });
}

document.getElementById('stationsRefreshBtn')?.addEventListener('click', loadStationsAdmin);
document.getElementById('bookingsRefreshBtn')?.addEventListener('click', loadAllBookings);
document.getElementById('usersRefreshBtn')?.addEventListener('click', loadUsers);
document.getElementById('blockoutsRefreshBtn')?.addEventListener('click', loadBlockouts);
document.getElementById('supportRefreshBtn')?.addEventListener('click', loadSupportTickets);
document.getElementById('supportStatusFilter')?.addEventListener('change', loadSupportTickets);
document.getElementById('blockoutsFilterStation')?.addEventListener('change', loadBlockouts);
document.getElementById('blockoutsFilterDate')?.addEventListener('change', loadBlockouts);
document.getElementById('reportGenerateBtn')?.addEventListener('click', generateReportSummary);
document.getElementById('reportDownloadBtn')?.addEventListener('click', downloadBookingsCsv);

document.getElementById('stationsBody')?.addEventListener('click', async (event) => {
    const btn = event.target.closest('.station-save-btn');
    if (!btn) return;
    const row = btn.closest('tr');
    if (!row) return;
    try {
        await updateStationFromRow(row);
        setMessage('stationsMsg', 'success', 'Station updated');
        await loadStationsAdmin();
        loadDashboard();
    } catch (err) {
        setMessage('stationsMsg', 'error', err.message);
    }
});

document.getElementById('bookingsBody')?.addEventListener('click', async (event) => {
    const btn = event.target.closest('.booking-save-btn');
    if (!btn) return;
    const row = btn.closest('tr');
    if (!row) return;
    try {
        await updateBookingFromRow(row);
        setMessage('bookingsMsg', 'success', 'Booking updated');
        await loadAllBookings();
        loadDashboard();
    } catch (err) {
        setMessage('bookingsMsg', 'error', err.message);
    }
});

document.getElementById('usersBody')?.addEventListener('click', async (event) => {
    const btn = event.target.closest('.user-save-btn');
    if (!btn) return;
    const row = btn.closest('tr');
    if (!row) return;
    try {
        await updateUserFromRow(row);
        setMessage('usersMsg', 'success', 'User updated');
        await loadUsers();
        loadDashboard();
    } catch (err) {
        setMessage('usersMsg', 'error', err.message);
    }
});

const blockoutForm = document.getElementById('blockoutForm');
if (blockoutForm) {
    blockoutForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        setMessage('blockoutMsg', null, null);

        const station_id = document.getElementById('blockoutStation')?.value;
        const block_date = document.getElementById('blockoutDate')?.value;
        const reason = document.getElementById('blockoutReason')?.value;

        try {
            await apiJson('/api/admin/blockouts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ station_id: Number(station_id), block_date, reason })
            });
            setMessage('blockoutMsg', 'success', 'Date blocked');
            blockoutForm.reset();
            await loadBlockouts();
        } catch (err) {
            setMessage('blockoutMsg', 'error', err.message);
        }
    });
}

document.getElementById('blockoutsBody')?.addEventListener('click', async (event) => {
    const btn = event.target.closest('.blockout-delete-btn');
    if (!btn) return;
    const row = btn.closest('tr');
    if (!row) return;
    try {
        await deleteBlockoutFromRow(row);
        setMessage('blockoutMsg', 'success', 'Blockout deleted');
        await loadBlockouts();
    } catch (err) {
        setMessage('blockoutMsg', 'error', err.message);
    }
});

document.getElementById('supportBody')?.addEventListener('click', async (event) => {
    const btn = event.target.closest('.ticket-save-btn');
    if (!btn) return;
    const row = btn.closest('tr');
    if (!row) return;
    try {
        await updateTicketFromRow(row);
        setMessage('supportMsg', 'success', 'Ticket updated');
        await loadSupportTickets();
        loadDashboard();
    } catch (err) {
        setMessage('supportMsg', 'error', err.message);
    }
});

// Initial load
loadDashboard();
loadStationsAdmin();
