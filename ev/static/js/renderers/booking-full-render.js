(function render_booking_full_render() {
    const app = document.getElementById('app');
    if (!app) return;
    app.innerHTML = `
<div class="header">
    <h1>Complete Your Booking</h1>
</div>

<div class="container">
    <div class="info-box" id="stationInfo">
        <h3>Station Details</h3>
        <p id="stationName">Loading...</p>
        <p id="stationDetails"></p>
    </div>

    <form id="bookingForm">
        <div class="form-group">
            <label>Booking Date</label>
            <input type="date" id="bookingDate" required>
        </div>

        <div class="form-group">
            <label>Start Time</label>
            <input type="time" id="startTime" required>
        </div>

        <div class="form-group">
            <label>Duration (hours)</label>
            <select id="duration">
                <option value="1">1 hour</option>
                <option value="2">2 hours</option>
                <option value="4">4 hours</option>
                <option value="6">6 hours</option>
                <option value="8">8 hours</option>
            </select>
        </div>

        <div class="form-group">
            <label>Payment Method</label>
            <select id="paymentMethod">
                <option value="card">Credit Card</option>
                <option value="upi">UPI</option>
                <option value="wallet">Digital Wallet</option>
                <option value="netbanking">Net Banking</option>
            </select>
        </div>

        <div class="price-summary">
            <h3>Price Summary</h3>
            <div class="price-row">
                <span>Base Price:</span>
                <span id="basePrice">Rs 50</span>
            </div>
            <div class="price-row">
                <span>Duration Charges:</span>
                <span id="durationCost">Rs 0</span>
            </div>
            <div class="price-total">
                Total: <span id="totalPrice">Rs 50</span>
            </div>
        </div>

        <div id="errorMsg" class="error"></div>

        <div class="button-group">
            <button type="submit" class="btn-submit">Proceed to Payment</button>
            <button type="button" class="btn-cancel" id="cancelBtn">Cancel</button>
        </div>
    </form>
</div>`;
})();
