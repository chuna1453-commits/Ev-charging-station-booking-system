(function render_payment_full_render() {
    const app = document.getElementById('app');
    if (!app) return;
    app.innerHTML = `
<div class="container">
    <div class="payment-header">
        <h1>Secure Payment</h1>
        <p>Complete your booking payment</p>
        <div class="payment-amount" id="amountDisplay">Rs 0</div>
        <p id="bookingRef" style="color: #cbd5e1; font-size: 0.9rem;"></p>
    </div>

    <form id="paymentForm">
        <div class="form-group">
            <label>Select Payment Method</label>
            <div class="payment-methods">
                <label class="method-card" data-method="card">
                    <input type="radio" name="paymentMethod" value="card" checked>
                    <div class="method-icon">💳</div>
                    <div class="method-name">Credit or Debit</div>
                </label>
                <label class="method-card" data-method="upi">
                    <input type="radio" name="paymentMethod" value="upi">
                    <div class="method-icon">📱</div>
                    <div class="method-name">UPI ID</div>
                </label>
                <label class="method-card" data-method="wallet">
                    <input type="radio" name="paymentMethod" value="wallet">
                    <div class="method-icon">👛</div>
                    <div class="method-name">Digital Wallet</div>
                </label>
                <label class="method-card" data-method="netbanking">
                    <input type="radio" name="paymentMethod" value="netbanking">
                    <div class="method-icon">🏦</div>
                    <div class="method-name">Net Banking</div>
                </label>
                <label class="method-card" data-method="qr">
                    <input type="radio" name="paymentMethod" value="qr">
                    <div class="method-icon">🔳</div>
                    <div class="method-name">Scan and Pay</div>
                </label>
            </div>
        </div>

        <div id="cardFields" class="form-group">
            <label for="cardNumber">Card Number</label>
            <input id="cardNumber" type="text" placeholder="1234 5678 9012 3456" maxlength="19">
            <label for="cardExpiry" style="margin-top: 1rem;">Expiry (MM/YY)</label>
            <input id="cardExpiry" type="text" placeholder="12/30" maxlength="5">
            <label for="cardCvv" style="margin-top: 1rem;">CVV</label>
            <input id="cardCvv" type="text" placeholder="123" maxlength="3">
        </div>

        <div id="upiFields" class="form-group" style="display: none;">
            <label for="upiId">UPI ID</label>
            <input id="upiId" type="text" placeholder="yourname@bank">
        </div>

        <div id="altFields" class="form-group" style="display: none;">
            <p id="altMethodHint" style="color: #cbd5e1;"></p>
        </div>

        <div id="qrFields" class="form-group" style="display: none;">
            <label>Scan This QR to Pay</label>
            <img id="qrImage" alt="Payment QR" style="max-width: 220px; width: 100%; border-radius: 8px; border: 1px solid rgba(14, 165, 233, 0.25); margin-top: 0.5rem;">
            <p style="margin-top: 0.75rem; color: #cbd5e1;">After scanning, click "Pay Now" to confirm.</p>
        </div>

        <button type="submit" class="btn-pay" id="payBtn">Pay Now</button>
        <div class="error" id="errorMsg"></div>
        <div class="success" id="successMsg"></div>
    </form>

    <div class="security-badge">
        Secure payment gateway | Your data is encrypted
    </div>
</div>`;
})();
