(function initPaymentFull() {
    const form = document.getElementById('paymentForm');
    if (!form) return;

    const lastBooking = JSON.parse(localStorage.getItem('lastBooking') || '{}');
    const amountDisplay = document.getElementById('amountDisplay');
    const bookingRef = document.getElementById('bookingRef');
    const qrImage = document.getElementById('qrImage');

    if (amountDisplay) {
        const amount = Number(lastBooking.total_price || 0);
        amountDisplay.textContent = `Rs ${amount.toFixed(2)}`;
    }

    if (bookingRef && lastBooking.booking_id) {
        bookingRef.textContent = `Booking: ${lastBooking.booking_id}`;
    }

    if (qrImage && lastBooking.booking_id) {
        qrImage.src = `/api/qr/${encodeURIComponent(lastBooking.booking_id)}`;
    }

    const showError = (message) => {
        const error = document.getElementById('errorMsg');
        const success = document.getElementById('successMsg');
        if (success) success.textContent = '';
        if (error) error.textContent = message || '';
    };

    const showSuccess = (message) => {
        const error = document.getElementById('errorMsg');
        const success = document.getElementById('successMsg');
        if (error) error.textContent = '';
        if (success) success.textContent = message || '';
    };

    const getSelectedMethod = () => {
        const selected = document.querySelector('input[name="paymentMethod"]:checked');
        return selected ? selected.value : 'card';
    };

    const setSelectedMethod = (method) => {
        const radio = document.querySelector(`input[name="paymentMethod"][value="${method}"]`);
        if (!radio) return false;
        radio.checked = true;
        selectMethod(radio);
        return true;
    };

    const selectMethod = (radio) => {
        const selectedMethod = radio ? radio.value : getSelectedMethod();

        document.querySelectorAll('.method-card').forEach((card) => {
            card.classList.remove('active');
            const input = card.querySelector('input[name="paymentMethod"]');
            if (input && input.value === selectedMethod) {
                card.classList.add('active');
            }
        });

        const cardFields = document.getElementById('cardFields');
        const upiFields = document.getElementById('upiFields');
        const altFields = document.getElementById('altFields');
        const altMethodHint = document.getElementById('altMethodHint');
        const qrFields = document.getElementById('qrFields');

        if (cardFields) cardFields.style.display = selectedMethod === 'card' ? 'block' : 'none';
        if (upiFields) upiFields.style.display = selectedMethod === 'upi' ? 'block' : 'none';
        if (altFields) {
            const useAlt = selectedMethod === 'wallet' || selectedMethod === 'netbanking';
            altFields.style.display = useAlt ? 'block' : 'none';
            if (altMethodHint) {
                altMethodHint.textContent = selectedMethod === 'wallet'
                    ? 'You selected Digital Wallet. Click "Pay Now" to complete wallet payment.'
                    : selectedMethod === 'netbanking'
                        ? 'You selected Net Banking. Click "Pay Now" to continue.'
                        : '';
            }
        }
        if (qrFields) qrFields.style.display = selectedMethod === 'qr' ? 'block' : 'none';
    };

    const validatePaymentDetails = () => {
        const selectedMethod = getSelectedMethod();

        if (selectedMethod === 'card') {
            const cardNumber = (document.getElementById('cardNumber')?.value || '').replace(/\s+/g, '');
            const cardExpiry = (document.getElementById('cardExpiry')?.value || '').trim();
            const cardCvv = (document.getElementById('cardCvv')?.value || '').trim();

            if (!/^\d{12,19}$/.test(cardNumber)) {
                showError('Enter a valid card number.');
                return false;
            }
            if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
                showError('Enter expiry in MM/YY format.');
                return false;
            }
            if (!/^\d{3}$/.test(cardCvv)) {
                showError('Enter a valid 3-digit CVV.');
                return false;
            }
        }

        if (selectedMethod === 'upi') {
            const upiId = (document.getElementById('upiId')?.value || '').trim();
            if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upiId)) {
                showError('Enter a valid UPI ID.');
                return false;
            }
        }

        return true;
    };

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        showError('');
        if (!lastBooking.payment_id) {
            showError('Payment reference missing. Please create booking again.');
            return;
        }

        if (!validatePaymentDetails()) return;

        const payBtn = document.getElementById('payBtn');
        const selectedMethod = getSelectedMethod();
        if (payBtn) {
            payBtn.disabled = true;
            payBtn.textContent = 'Processing...';
        }

        try {
            const response = await fetch('/api/payments/process', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    payment_id: lastBooking.payment_id,
                    amount: lastBooking.total_price,
                    payment_method: selectedMethod
                })
            });

            const data = await response.json();

            if (data.success) {
                showSuccess('Payment successful! Redirecting to your bookings...');
                setTimeout(() => {
                    window.location.href = '/frontend/bookings';
                }, 1500);
            } else {
                showError(data.message || 'Payment failed');
            }
        } catch (err) {
            showError('Connection error. Please try again.');
        } finally {
            if (payBtn) {
                payBtn.disabled = false;
                payBtn.textContent = 'Pay Now';
            }
        }
    });

    document.querySelectorAll('input[name="paymentMethod"]').forEach((radio) => {
        radio.addEventListener('change', () => selectMethod(radio));
        const card = radio.closest('.method-card');
        if (card) {
            card.addEventListener('click', () => {
                radio.checked = true;
                selectMethod(radio);
            });
        }
    });

    const preferredMethod = String(lastBooking.payment_method || '').trim().toLowerCase();
    if (!setSelectedMethod(preferredMethod)) {
        selectMethod(document.querySelector('input[name="paymentMethod"]:checked'));
    }
})();

