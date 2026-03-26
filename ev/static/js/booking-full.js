let stationId = new URLSearchParams(window.location.search).get('station');
let stationPrice = 50;

if (stationId) {
    fetch(`/api/stations/${stationId}`)
        .then((r) => r.json())
        .then((data) => {
            if (!data.success) return;
            const s = data.station;
            stationPrice = s.price_per_hour;
            document.getElementById('stationName').textContent = s.name;
            document.getElementById('stationDetails').innerHTML = `
                <p>${s.address}</p>
                <p>${s.charging_types}</p>
                <p><strong>Rs ${s.price_per_hour}/hour</strong></p>
            `;
            document.getElementById('basePrice').textContent = 'Rs ' + stationPrice;
            document.getElementById('totalPrice').textContent = 'Rs ' + stationPrice;
        });
}

document.getElementById('bookingDate').min = new Date().toISOString().split('T')[0];

function calculatePrice() {
    const duration = parseInt(document.getElementById('duration').value, 10);
    const durationCost = stationPrice * (duration - 1);
    const total = stationPrice + durationCost;

    document.getElementById('durationCost').textContent = 'Rs ' + durationCost;
    document.getElementById('totalPrice').textContent = 'Rs ' + total;
}

document.getElementById('duration').addEventListener('change', calculatePrice);

const cancelBtn = document.getElementById('cancelBtn');
if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
        window.history.back();
    });
}

document.getElementById('bookingForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const bookingDate = document.getElementById('bookingDate').value;
    const startTime = document.getElementById('startTime').value;
    const duration = document.getElementById('duration').value;
    const paymentMethod = document.getElementById('paymentMethod').value;

    try {
        const response = await fetch('/api/bookings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                station_id: stationId,
                booking_date: bookingDate,
                start_time: startTime,
                duration: duration,
                payment_method: paymentMethod
            })
        });

        const data = await response.json();

        if (data.success) {
            localStorage.setItem('lastBooking', JSON.stringify({
                booking_id: data.booking.booking_id,
                payment_id: data.booking.payment_id,
                total_price: data.booking.total_price,
                payment_method: paymentMethod
            }));
            window.location.href = '/frontend/payment';
        } else {
            document.getElementById('errorMsg').textContent = data.message || 'Booking failed';
        }
    } catch (err) {
        document.getElementById('errorMsg').textContent = 'Connection error';
    }
});
