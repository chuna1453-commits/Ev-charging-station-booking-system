(function initBookingsPage() {
    const bookingsContainer = document.getElementById('bookingsContainer');
    if (!bookingsContainer) return;

    let allBookings = [];

    function setContainerMessage(message) {
        bookingsContainer.innerHTML = `
            <div class="empty-state">
                <p>${message}</p>
            </div>
        `;
    }

    function loadBookings() {
        fetch('/api/bookings')
            .then((r) => r.json())
            .then((data) => {
                if (data.success) {
                    allBookings = data.bookings || [];
                    displayBookings('all');
                    return;
                }
                setContainerMessage('Failed to load bookings. Please login.');
            })
            .catch(() => {
                setContainerMessage('Connection error. Please try again.');
            });
    }

    function filterBookings(status, buttonEl) {
        document.querySelectorAll('.filters button').forEach((btn) => btn.classList.remove('active'));
        if (buttonEl) buttonEl.classList.add('active');
        displayBookings(status);
    }

    function displayBookings(status) {
        let filtered = allBookings;
        if (status !== 'all') filtered = allBookings.filter((b) => b.status === status);

        if (filtered.length === 0) {
            bookingsContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">No bookings</div>
                    <p>No ${status === 'all' ? '' : status} bookings found</p>
                </div>
            `;
            return;
        }

        bookingsContainer.innerHTML = filtered.map((booking) => `
            <div class="booking-card">
                <div class="booking-header">
                    <div class="booking-id">Booking ID: ${booking.booking_id}</div>
                    <div class="booking-status ${booking.status === 'confirmed' ? 'status-confirmed' : 'status-cancelled'}">
                        ${booking.status.toUpperCase()}
                    </div>
                </div>

                <div class="booking-details">
                    <div class="detail-item"><div class="detail-label">Station</div><div class="detail-value">${booking.station_name}</div></div>
                    <div class="detail-item"><div class="detail-label">Date</div><div class="detail-value">${booking.booking_date}</div></div>
                    <div class="detail-item"><div class="detail-label">Time</div><div class="detail-value">${booking.start_time}</div></div>
                    <div class="detail-item"><div class="detail-label">Duration</div><div class="detail-value">${booking.duration} hours</div></div>
                    <div class="detail-item"><div class="detail-label">Total Amount</div><div class="detail-value" style="color: #22c55e;">Rs ${booking.total_price}</div></div>
                    <div class="detail-item"><div class="detail-label">Payment Status</div><div class="detail-value">${booking.payment_status}</div></div>
                </div>

                <div class="booking-actions">
                    <button class="btn-view-qr" data-action="view-qr" data-booking-id="${booking.booking_id}">View QR Code</button>
                    ${booking.status === 'confirmed' ? `<button class="btn-cancel" data-action="cancel-booking" data-booking-id="${booking.booking_id}">Cancel Booking</button>` : ''}
                </div>
            </div>
        `).join('');
    }

    function viewQR(bookingId) {
        const img = document.createElement('img');
        img.src = `/api/qr/${bookingId}`;
        img.style.maxWidth = '300px';
        const modal = window.open('', '', 'width=420,height=520');
        if (!modal) return;
        modal.document.write('<html><body style="background:#0f172a;display:flex;align-items:center;justify-content:center;">');
        modal.document.write(img.outerHTML);
        modal.document.write('</body></html>');
    }

    function cancelBooking(bookingId) {
        if (!confirm('Are you sure you want to cancel this booking?')) return;

        fetch(`/api/bookings/${bookingId}/cancel`, { method: 'POST' })
            .then((r) => r.json())
            .then((data) => {
                if (data.success) {
                    alert('Booking cancelled successfully');
                    loadBookings();
                } else {
                    alert(data.message || 'Failed to cancel booking');
                }
            })
            .catch(() => {
                alert('Unable to cancel booking right now.');
            });
    }

    document.querySelectorAll('.filters button[data-filter]').forEach((btn) => {
        btn.addEventListener('click', () => filterBookings(btn.dataset.filter, btn));
    });

    bookingsContainer.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-action]');
        if (!button) return;

        const bookingId = button.dataset.bookingId;
        if (button.dataset.action === 'view-qr') viewQR(bookingId);
        if (button.dataset.action === 'cancel-booking') cancelBooking(bookingId);
    });

    loadBookings();
})();
