(function initSupportPage() {
    const supportForm = document.getElementById('supportForm');
    const lookupForm = document.getElementById('supportLookupForm');
    if (!supportForm || !lookupForm) return;

    function setSupportResult(id, text) {
        const el = document.getElementById(id);
        if (el) el.textContent = text || '';
    }

    fetch('/api/user/profile')
        .then((r) => r.json())
        .then((data) => {
            if (!data.success || !data.user) return;
            const nameInput = document.getElementById('supportName');
            const emailInput = document.getElementById('supportEmail');
            if (nameInput && !nameInput.value) nameInput.value = data.user.name || '';
            if (emailInput && !emailInput.value) emailInput.value = data.user.email || '';
        })
        .catch(() => {});

    supportForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        setSupportResult('supportCreateResult', '');

        const payload = {
            name: (document.getElementById('supportName')?.value || '').trim(),
            email: (document.getElementById('supportEmail')?.value || '').trim(),
            booking_id: (document.getElementById('supportBookingId')?.value || '').trim(),
            subject: (document.getElementById('supportSubject')?.value || '').trim(),
            message: (document.getElementById('supportMessage')?.value || '').trim()
        };

        try {
            const response = await fetch('/api/support/tickets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await response.json();

            if (data.success && data.ticket) {
                setSupportResult('supportCreateResult', `Ticket created: ${data.ticket.ticket_id}\nStatus: ${data.ticket.status}`);
                supportForm.reset();
            } else {
                setSupportResult('supportCreateResult', data.message || 'Unable to create support ticket.');
            }
        } catch (error) {
            setSupportResult('supportCreateResult', 'Connection error while creating ticket.');
        }
    });

    lookupForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const bookingId = (document.getElementById('lookupBookingId')?.value || '').trim();
        if (!bookingId) {
            setSupportResult('supportLookupResult', 'Enter a booking ID.');
            return;
        }

        try {
            const response = await fetch(`/api/support/lookup?booking_id=${encodeURIComponent(bookingId)}`);
            const data = await response.json();

            if (!data.success) {
                setSupportResult('supportLookupResult', data.message || 'Lookup failed.');
                return;
            }

            if (!data.booking_found) {
                setSupportResult('supportLookupResult', 'No booking found with this ID.');
                return;
            }

            const ticketLines = (data.tickets || []).length
                ? data.tickets.map((t) => `${t.ticket_id} | ${t.status} | ${t.subject}`).join('\n')
                : 'No support tickets yet for this booking.';

            const text = [
                `Booking: ${data.booking.booking_id}`,
                `Station: ${data.booking.station_name} (${data.booking.station_city})`,
                `Booking Status: ${data.booking.status}`,
                `Payment Status: ${data.booking.payment_status}`,
                '',
                'Tickets:',
                ticketLines
            ].join('\n');

            setSupportResult('supportLookupResult', text);
        } catch (error) {
            setSupportResult('supportLookupResult', 'Connection error during lookup.');
        }
    });
})();
