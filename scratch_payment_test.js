const http = require('http');

const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

// Helper function to make HTTP requests
function request(path, method, headers = {}, body = null) {
    return new Promise((resolve, reject) => {
        const url = `${BASE_URL}${path}`;
        const options = {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                ...headers
            }
        };

        const req = http.request(url, options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve({
                        statusCode: res.statusCode,
                        headers: res.headers,
                        body: data ? JSON.parse(data) : null
                    });
                } catch (e) {
                    console.error("Non-JSON output from: ", path, " data: ", data.slice(0, 200));
                    reject(e);
                }
            });
        });

        req.on('error', err => reject(err));

        if (body) {
            req.write(JSON.stringify(body));
        }
        req.end();
    });
}

// Helper to make standard GET requests returning text/redirects
function requestGetRedirect(urlPath) {
    return new Promise((resolve, reject) => {
        http.get(`${BASE_URL}${urlPath}`, (res) => {
            resolve({
                statusCode: res.statusCode,
                headers: res.headers
            });
        }).on('error', err => reject(err));
    });
}

async function runTest() {
    console.log('==================================================');
    console.log('STARTING PROGRAMMATIC ESEWA INTEGRATION INTEGRITY TEST');
    console.log('==================================================\n');

    try {
        const rand = Date.now();
        const username = `testuser_${rand}`;
        const email = `testemail_${rand}@example.com`;
        const password = 'password123';

        // 1. Register a new user
        console.log('Step 1: Registering a new test user...');
        const regRes = await request('/register', 'POST', {}, { username, email, password });
        if (regRes.statusCode !== 201) {
            throw new Error(`Registration failed: ${JSON.stringify(regRes.body)}`);
        }
        console.log('   [PASS] User registered successfully.\n');

        // 2. Login to get JWT Token
        console.log('Step 2: Logging in test user...');
        const loginRes = await request('/login', 'POST', {}, { email, password });
        if (loginRes.statusCode !== 200 || !loginRes.body.token) {
            throw new Error(`Login failed: ${JSON.stringify(loginRes.body)}`);
        }
        const token = loginRes.body.token;
        const authHeader = { 'Authorization': `Bearer ${token}` };
        console.log('   [PASS] Login successful. JWT token received.\n');

        // 3. Fetch products to get a valid product ID
        console.log('Step 3: Fetching products catalog...');
        const prodRes = await request('/api/products', 'GET', authHeader);
        if (prodRes.statusCode !== 200 || !Array.isArray(prodRes.body) || prodRes.body.length === 0) {
            throw new Error(`Failed to fetch catalog: ${JSON.stringify(prodRes.body)}`);
        }
        const testProduct = prodRes.body[0];
        console.log(`   [PASS] catalog retrieved. Selected test product: "${testProduct.product}" (ID: ${testProduct.product_id})\n`);

        // 4. Add product to the user's shopping cart
        console.log(`Step 4: Adding "${testProduct.product}" to shopping cart...`);
        const cartRes = await request('/api/cart', 'POST', authHeader, { product_id: testProduct.product_id });
        if (cartRes.statusCode !== 200 && cartRes.statusCode !== 201) {
            throw new Error(`Failed to add to cart: ${JSON.stringify(cartRes.body)}`);
        }
        console.log('   [PASS] Item added to database cart.\n');

        // 5. Initiate eSewa Payment
        console.log('Step 5: Invoking payment initiation endpoint...');
        const initRes = await request('/api/payment/initiate', 'POST', authHeader, {});
        if (initRes.statusCode !== 200) {
            throw new Error(`Initiation failed: ${JSON.stringify(initRes.body)}`);
        }
        
        const paymentParams = initRes.body;
        console.log('   [PASS] Payment initiated successfully.');
        console.log(`   [INFO] Cart Total Computed on Server: Rs. ${paymentParams.total_amount}`);
        console.log(`   [INFO] Cryptographic Signature Generated: "${paymentParams.signature}"`);
        console.log(`   [INFO] Mock eSewa Gateway Redirect URL: "${paymentParams.esewa_url}"\n`);

        // 6. Extract User ID from success URL or simulate redirect callback
        console.log('Step 6: Simulating UAT Sandbox payment success callback...');
        
        // Reconstruct the callback response data structure
        const mockRefCode = `REF-${Math.floor(100000 + Math.random() * 900000)}`;
        const successPayload = {
            transaction_code: mockRefCode,
            status: 'COMPLETE',
            total_amount: paymentParams.total_amount,
            transaction_uuid: paymentParams.transaction_uuid,
            product_code: paymentParams.product_code,
            signed_field_names: 'total_amount,transaction_uuid,product_code',
            signature: paymentParams.signature
        };

        const base64Data = Buffer.from(JSON.stringify(successPayload)).toString('base64');
        
        // Extract userId query parameter from paymentParams.success_url
        const successUrlObj = new URL(paymentParams.success_url);
        const userId = successUrlObj.searchParams.get('userId');

        // Fire request to success callback endpoint
        const callbackPath = `/payment-success?userId=${userId}&data=${base64Data}`;
        const callbackRes = await requestGetRedirect(callbackPath);

        if (callbackRes.statusCode !== 302) {
            throw new Error(`Callback failed with status ${callbackRes.statusCode}`);
        }
        
        const redirectLocation = callbackRes.headers.location;
        console.log('   [PASS] Callback processed successfully.');
        console.log(`   [INFO] Browser redirected to: "${redirectLocation}"\n`);

        // 7. Verify order has been successfully placed and database cart cleared
        console.log('Step 7: Verifying cart cleanups and order persistence...');
        
        // Fetch cart again (should be empty now)
        const checkCartRes = await request('/api/cart', 'GET', authHeader);
        if (checkCartRes.statusCode !== 200 || checkCartRes.body.length !== 0) {
            throw new Error(`Cart was not cleared: ${JSON.stringify(checkCartRes.body)}`);
        }
        console.log('   [PASS] Shopping cart verified empty.');

        // Fetch placed orders (should contain the order)
        const checkOrdersRes = await request('/api/orders', 'GET', authHeader);
        if (checkOrdersRes.statusCode !== 200 || checkOrdersRes.body.length === 0) {
            throw new Error(`Order was not recorded: ${JSON.stringify(checkOrdersRes.body)}`);
        }
        
        const loggedOrder = checkOrdersRes.body[0];
        console.log(`   [PASS] Verified purchase successfully persisted! Placed Order: "${loggedOrder.product}" (Quantity: ${loggedOrder.quantity})`);
        
        console.log('\n==================================================');
        console.log('INTEGRATION TEST COMPLETED SUCCESSFULLY WITH 100% SUCCESS');
        console.log('==================================================');

    } catch (err) {
        console.error('\n❌ TEST SUITE FAILURE:', err.message);
        process.exit(1);
    }
}

runTest();
