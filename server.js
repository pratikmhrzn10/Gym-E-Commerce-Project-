const express = require('express');
const crypto = require('crypto');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // Middleware to parse form submissions

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../frontend')));

// ==========================================
// CONFIGURATION: Set to false to use real eSewa UAT Sandbox
// ==========================================
const USE_MOCK_PORTAL = true;

// eSewa Sandbox (UAT) Configuration Credentials
const ESEWA_SECRET_KEY = '8gBm/:&EnhH.1/q';
const ESEWA_PRODUCT_CODE = 'EPAYTEST';
const ESEWA_SANDBOX_URL = 'https://rc-epay.esewa.com.np/api/epay/main/v2/form';

const PORT = 3001;

/**
 * Endpoint to initiate eSewa payment
 */
app.post('/api/payment/initiate', (req, res) => {
    try {
        const { amount } = req.body;
        if (!amount || isNaN(amount)) {
            return res.status(400).json({ error: 'Valid amount is required' });
        }

        const formattedAmount = parseFloat(amount).toFixed(2);
        const transactionUuid = `TXN-${Date.now()}`;

        const paymentParams = {
            amount: formattedAmount,
            tax_amount: '0.00',
            total_amount: formattedAmount,
            transaction_uuid: transactionUuid,
            product_code: ESEWA_PRODUCT_CODE,
            product_service_charge: '0.00',
            product_delivery_charge: '0.00',
            success_url: `http://localhost:${PORT}/payment-success`,
            failure_url: `http://localhost:${PORT}/payment-failure`,
            signed_field_names: 'total_amount,transaction_uuid,product_code',
        };

        // Construct message string for signature validation
        const signatureMessage = `total_amount=${paymentParams.total_amount},transaction_uuid=${paymentParams.transaction_uuid},product_code=${paymentParams.product_code}`;

        // Generate HMAC-SHA256 signature in Base64
        const signature = crypto
            .createHmac('sha256', ESEWA_SECRET_KEY)
            .update(signatureMessage)
            .digest('base64');

        paymentParams.signature = signature;
        
        // Use local mock portal route if configured, otherwise use real eSewa Sandbox URL
        paymentParams.esewa_url = USE_MOCK_PORTAL ? '/mock-esewa-portal' : ESEWA_SANDBOX_URL;

        res.json(paymentParams);

    } catch (error) {
        console.error('Error initiating payment:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Mock eSewa login and payment portal route
 * Simulates eSewa Sandbox behavior locally.
 */
app.post('/mock-esewa-portal', (req, res) => {
    const {
        total_amount,
        transaction_uuid,
        product_code,
        success_url,
        failure_url,
        signature
    } = req.body;

    // Create success JSON payload structure matching eSewa's response format
    const mockRefCode = `REF-${Math.floor(100000 + Math.random() * 900000)}`;
    const responsePayload = {
        transaction_code: mockRefCode,
        status: 'COMPLETE',
        total_amount: total_amount,
        transaction_uuid: transaction_uuid,
        product_code: product_code,
        signed_field_names: 'total_amount,transaction_uuid,product_code',
        signature: signature // Reuse request signature (since fields are identical)
    };

    // Base64 encode the payload as eSewa does
    const base64Data = Buffer.from(JSON.stringify(responsePayload)).toString('base64');
    const redirectUrl = `${success_url}?data=${base64Data}`;

    // Send a beautifully styled eSewa UAT Simulator login page
    res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>eSewa Merchant Payment Portal (Simulator)</title>
            <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&display=swap" rel="stylesheet">
            <style>
                body {
                    font-family: 'Outfit', sans-serif;
                    background: #f3f4f6;
                    color: #1f2937;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    min-height: 100vh;
                    margin: 0;
                }
                .portal-card {
                    background: white;
                    width: 100%;
                    max-width: 400px;
                    border-radius: 12px;
                    box-shadow: 0 4px 20px rgba(0,0,0,0.08);
                    overflow: hidden;
                    border: 1px solid #e5e7eb;
                }
                .portal-header {
                    background: #60bb46;
                    color: white;
                    padding: 20px;
                    text-align: center;
                }
                .portal-header h2 {
                    margin: 0;
                    font-size: 1.4rem;
                }
                .portal-header p {
                    margin: 5px 0 0 0;
                    font-size: 0.85rem;
                    opacity: 0.9;
                }
                .portal-body {
                    padding: 25px;
                }
                .order-summary {
                    background: #f9fafb;
                    border: 1px solid #f3f4f6;
                    border-radius: 8px;
                    padding: 12px;
                    margin-bottom: 20px;
                    font-size: 0.9rem;
                }
                .summary-row {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 6px;
                }
                .summary-row:last-child {
                    margin-bottom: 0;
                    font-weight: 700;
                    border-top: 1px solid #e5e7eb;
                    padding-top: 6px;
                    color: #60bb46;
                }
                .input-group {
                    margin-bottom: 15px;
                    text-align: left;
                }
                .input-group label {
                    display: block;
                    font-size: 0.85rem;
                    font-weight: 600;
                    margin-bottom: 5px;
                    color: #4b5563;
                }
                .input-group input {
                    width: 100%;
                    padding: 10px;
                    border: 1px solid #d1d5db;
                    border-radius: 6px;
                    box-sizing: border-box;
                    font-family: inherit;
                }
                .pay-btn {
                    width: 100%;
                    background: #60bb46;
                    color: white;
                    border: none;
                    padding: 12px;
                    border-radius: 6px;
                    font-weight: bold;
                    cursor: pointer;
                    font-size: 1rem;
                    transition: background 0.2s;
                }
                .pay-btn:hover {
                    background: #4fa437;
                }
                .cancel-btn {
                    display: block;
                    text-align: center;
                    margin-top: 12px;
                    color: #ef4444;
                    text-decoration: none;
                    font-size: 0.9rem;
                    font-weight: 600;
                }
                .cancel-btn:hover {
                    text-decoration: underline;
                }
                .otp-section {
                    display: none;
                }
            </style>
        </head>
        <body>
            <div class="portal-card">
                <div class="portal-header">
                    <h2>eSewa UAT Sandbox</h2>
                    <p>Local Offline Payment Simulator</p>
                </div>
                <div class="portal-body">
                    <div class="order-summary">
                        <div class="summary-row">
                            <span>Merchant:</span>
                            <span>${product_code}</span>
                        </div>
                        <div class="summary-row">
                            <span>Transaction UUID:</span>
                            <span style="font-family: monospace;">${transaction_uuid}</span>
                        </div>
                        <div class="summary-row">
                            <span>Total Amount:</span>
                            <span>Rs. ${total_amount}</span>
                        </div>
                    </div>

                    <!-- Step 1: Login Form -->
                    <div id="login-section">
                        <div class="input-group">
                            <label>eSewa ID (Mobile Number)</label>
                            <input type="text" id="esewa-id" placeholder="e.g. 9806800001" value="9806800001">
                        </div>
                        <div class="input-group">
                            <label>Password</label>
                            <input type="password" id="esewa-password" placeholder="••••••••" value="Nepal@123">
                        </div>
                        <button class="pay-btn" onclick="showOtp()">Login & Pay</button>
                        <a href="${failure_url}" class="cancel-btn">Cancel Payment</a>
                    </div>

                    <!-- Step 2: OTP Verification Form -->
                    <div id="otp-section" class="otp-section">
                        <p style="font-size: 0.85rem; color: #4b5563; margin-bottom: 15px; text-align: center;">
                            A verification code has been sent to your mobile number. Please enter the OTP to verify.
                        </p>
                        <div class="input-group">
                            <label>One Time Password (OTP)</label>
                            <input type="text" id="otp-val" placeholder="e.g. 123456" value="123456">
                        </div>
                        <button class="pay-btn" onclick="completePayment()">Verify OTP & Confirm</button>
                        <a href="${failure_url}" class="cancel-btn">Cancel Payment</a>
                    </div>
                </div>
            </div>

            <script>
                function showOtp() {
                    const id = document.getElementById('esewa-id').value;
                    const pass = document.getElementById('esewa-password').value;
                    if (!id || !pass) {
                        alert('Please fill out credentials.');
                        return;
                    }
                    document.getElementById('login-section').style.display = 'none';
                    document.getElementById('otp-section').style.display = 'block';
                }

                function completePayment() {
                    const otp = document.getElementById('otp-val').value;
                    if (otp === '123456') {
                        // Redirect to the success URL carrying mock verification base64 payload
                        window.location.href = "${redirectUrl}";
                    } else {
                        alert('Invalid OTP. Please enter 123456 for sandbox testing.');
                    }
                }
            </script>
        </body>
        </html>
    `);
});

/**
 * Redirect route after successful payment verification
 */
app.get('/payment-success', (req, res) => {
    try {
        const { data } = req.query;
        if (!data) {
            return res.redirect('/failure.html?error=Missing+transaction+data');
        }

        const decodedString = Buffer.from(data, 'base64').toString('utf-8');
        const paymentData = JSON.parse(decodedString);

        // Verification validation
        const fields = paymentData.signed_field_names.split(',');
        const messageString = fields
            .map(field => `${field}=${paymentData[field]}`)
            .join(',');

        const expectedSignature = crypto
            .createHmac('sha256', ESEWA_SECRET_KEY)
            .update(messageString)
            .digest('base64');

        if (paymentData.signature === expectedSignature) {
            console.log('Payment Signature Verified Successfully:', paymentData.transaction_uuid);
            res.redirect(`/success.html?uuid=${paymentData.transaction_uuid}&amount=${paymentData.total_amount}&ref=${paymentData.transaction_code}`);
        } else {
            console.warn('Payment signature mismatch! Fraud risk.');
            res.redirect('/failure.html?error=Signature+Verification+Failed');
        }
    } catch (error) {
        console.error('Error handling payment success:', error);
        res.redirect('/failure.html?error=Server+processing+error');
    }
});

/**
 * Redirect route if payment fails
 */
app.get('/payment-failure', (req, res) => {
    res.redirect('/failure.html');
});

// Start server
app.listen(PORT, () => {
    console.log(`Payment gateway backend running on http://localhost:${PORT}`);
});
