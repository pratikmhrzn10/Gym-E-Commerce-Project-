console.log("=== GYM STORE FRONTEND JS LOADED (VERSION 6) ===");
// Global product image link
const GLOBAL_PRODUCT_IMAGE = 'https://placehold.co/300x300?text=Product+Image';

// Check if logged in
if (!localStorage.getItem('token')) {
    window.location.href = '/';
}

// Endogenous definitions removed (productExamples) - No longer relevant to user UI

// Mock product details for the lab requirements
const productDetails = {
    "Treadmills": "High-grade running machine for intense cardiovascular training, featuring incline and speed controls.",
    "Elliptical trainer": "Low-impact cross-training machine that targets both upper and lower body muscle groups.",
    "Stationery Bike": "Built for high-intensity interval training, simulating professional cycling indoors.",
    "Squat Racks & Cages": "Heavy-duty power rack for safe and effective barbell squats and heavy lifting.",
    "Barbells & Plates": "A comprehensive set of free weights suitable for deadlifts, presses, and core strength routines.",
    "Adjustable Dumbbells": "Space-saving dumbbell pairs that allow quick weight switching for varying exercises.",
    "Mens: T shirts/Tops": "Breathable, sweat-wicking lightweight shirts designed for intense workouts.",
    "Mens: Shorts": "Flexible, moisture-resistant athletic shorts with reinforced stitching.",
    "Womens: High-waisted leggings": "Premium compression wear that provides excellent core support and flexibility.",
    "Womens: Sports bras": "High-impact sports bras designed specifically to reduce movement and maximize comfort.",
    "Whey Protein Isolate": "Fast-absorbing, low-lactose protein powder critical for immediate post-workout muscle synthesis.",
    "Creatine Monohydrate": "Known to increase strength, power output, and muscle volume by enhancing ATP production.",
    "BCAAs": "Branched-chain amino acid supplement to prevent muscle breakdown during long endurance sessions.",
    "Multivitamin (Animal Pak)": "A comprehensive foundational supplement stack providing daily essential nutrients."
};

// Admin utility functions removed to maintain clean user-facing codebase

// ==== UI View Switcher ====
function switchView(viewId) {
    const views = document.querySelectorAll('.view');
    views.forEach(v => v.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');

    // Refresh data when navigating
    if (viewId === 'view-cart') fetchCart();
    if (viewId === 'view-wishlist') fetchWishlist();
}

function openCategory(categoryName) {
    document.getElementById('search-title').innerText = `Search results for: ${categoryName}`;
    
    // Google Analytics view_item_list tracking
    if (typeof gtag === 'function') {
        gtag('event', 'view_item_list', {
            item_list_name: categoryName
        });
    }

    switchView('view-search');
    renderCategoryProducts(categoryName);
}

document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('token');
    window.location.href = '/';
});

// Administrative addProduct POST logic removed.

let allProducts = [];
let currentCategoryFilter = '';

/**
 * fetchProducts:
 * Core routine that automatically invokes upon login. It downloads the live product
 * catalog from the PostgreSQL backend, verifies the session integrity, and creates
 * algorithmic "Mock Prices" based on character length scaling. 
 */
async function fetchProducts() {
    try {
        const response = await fetch('/api/products', {
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            }
        });

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem('token');
            window.location.href = '/';
            return;
        }

        allProducts = await response.json();

        // Dynamically compute and inject aesthetic random price mapping array elements
        allProducts.forEach(item => {
            const baseMultiplier = item.category === 'Gym Equipment' ? 8000 : (item.category === 'Gym Supplements and Multivitamins' ? 1500 : 800);
            item.mockPrice = baseMultiplier + (item.product.length % 10) * (baseMultiplier / 4);
        });

        // Render some featured products on Home view (first 6 items)
        let htmlFeatured = '';
        allProducts.slice(0, 6).forEach((item) => {
            const price = item.mockPrice;
            htmlFeatured += `
            <div class="product-card" onclick="openProductDetail(${item.product_id}, '${item.product}', ${price}, '${item.category}', '${item.image_url || GLOBAL_PRODUCT_IMAGE}')">
                <div class="img-placeholder" style="background-image: url('${item.image_url || GLOBAL_PRODUCT_IMAGE}'); background-size: contain; background-repeat: no-repeat; background-position: center;"></div>
                <strong>${item.product}</strong>
                <p style="margin: 5px 0;">Rs. ${price.toFixed(2)}</p>
            </div>`;
        });
        document.getElementById('featured-products-grid').innerHTML = htmlFeatured;

    } catch (err) {
        console.error("Failed to fetch products", err);
    }
}

function renderCategoryProducts(categoryName) {
    currentCategoryFilter = categoryName;
    applyFilters();
}

function applyFilters() {
    let htmlCategory = '';
    let filtered = allProducts.filter(p => p.category === currentCategoryFilter);
    const maxPrice = parseFloat(document.getElementById('maxPrice').value) || 50000;

    filtered = filtered.filter(p => p.mockPrice <= maxPrice);

    if (filtered.length === 0) {
        htmlCategory = '<p>No products found in this category matching the filter.</p>';
    } else {
        filtered.forEach((item) => {
            const price = item.mockPrice;
            htmlCategory += `
            <div class="product-card" onclick="openProductDetail(${item.product_id}, '${item.product}', ${price}, '${item.category}', '${item.image_url || GLOBAL_PRODUCT_IMAGE}')">
                <div class="img-placeholder" style="background-image: url('${item.image_url || GLOBAL_PRODUCT_IMAGE}'); background-size: contain; background-repeat: no-repeat; background-position: center;"></div>
                <strong>${item.product}</strong>
                <p style="margin: 5px 0;">Rs. ${price.toFixed(2)}</p>
                <div style="display: flex; justify-content: space-between; margin-top: 10px;">
                    <button onclick="event.stopPropagation(); saveToWishlist(${item.product_id})" style="background: #e67e22; width: 45%; padding: 5px; font-size: 12px;">Wish</button>
                    <button onclick="event.stopPropagation(); addToCart(${item.product_id})" style="width: 45%; padding: 5px; font-size: 12px;">Cart</button>
                </div>
            </div>`;
        });
    }
    document.getElementById('category-products-grid').innerHTML = htmlCategory;
}

function openProductDetail(id, name, price, category, imageUrl) {
    document.getElementById('detail-title').innerText = name;
    document.getElementById('detail-price').innerText = `Rs. ${price.toFixed(2)}`;
    document.getElementById('detail-desc').innerText = productDetails[name] || `Premium ${category} item tailored for your fitness needs.`;
    document.getElementById('detail-img').style.backgroundImage = `url('${imageUrl || GLOBAL_PRODUCT_IMAGE}')`;

    document.getElementById('detail-wish-btn').onclick = () => saveToWishlist(id);
    document.getElementById('detail-cart-btn').onclick = () => addToCart(id);

    // Google Analytics view_item tracking
    if (typeof gtag === 'function') {
        gtag('event', 'view_item', {
            currency: 'NPR',
            value: price,
            items: [{
                item_id: id.toString(),
                item_name: name,
                item_category: category,
                price: price
            }]
        });
    }

    switchView('view-details');
}

async function fetchProfile() {
    try {
        const response = await fetch('/api/profile', {
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            }
        });
        if (response.ok) {
            const user = await response.json();
            document.getElementById('profileUsername').value = user.username || '';
            document.getElementById('profileEmail').value = user.email || '';
            document.getElementById('profilePhone').value = user.phone_number || '';
            document.getElementById('profileAddress').value = user.address || '';
        }
    } catch (err) {
        console.error("Failed to fetch profile", err);
    }
}

async function toggleEditProfile() {
    const btn = document.getElementById('editProfileBtn');
    const fields = ['profileUsername', 'profileEmail', 'profilePhone', 'profileAddress'];

    if (btn.innerText === "Edit Profile") {
        fields.forEach(id => document.getElementById(id).disabled = false);
        btn.innerText = "Save Profile";
        btn.style.backgroundColor = "#27ae60"; // Green to indicate save ready
    } else {
        // Save the profile
        const username = document.getElementById('profileUsername').value;
        const email = document.getElementById('profileEmail').value;
        const phone_number = document.getElementById('profilePhone').value;
        const address = document.getElementById('profileAddress').value;

        try {
            const response = await fetch('/api/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + localStorage.getItem('token')
                },
                body: JSON.stringify({ username, email, phone_number, address })
            });

            if (response.ok) {
                alert("Profile successfully updated!");
                fields.forEach(id => document.getElementById(id).disabled = true);
                btn.innerText = "Edit Profile";
                btn.style.backgroundColor = "#7f8c8d";
            } else {
                alert("Error updating profile.");
            }
        } catch (err) {
            console.error("Failed to save profile", err);
        }
    }
}

// Fetch on initial load
fetchProfile();
fetchProducts();
fetchCart();
fetchOrders();
fetchWishlist();

async function processCheckout() {
    const confirmation = confirm("Are you sure you want to proceed to secure payment with eSewa?");
    if (!confirmation) return;

    // Google Analytics begin_checkout tracking
    if (typeof gtag === 'function') {
        const totalAmount = parseFloat(document.getElementById('cart-total-price').innerText) || 0;
        gtag('event', 'begin_checkout', {
            currency: 'NPR',
            value: totalAmount
        });
    }

    try {
        // 1. Fetch secure signature and parameters from backend
        const response = await fetch('/api/payment/initiate', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token'),
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || 'Failed to initiate eSewa payment');
        }

        const paymentData = await response.json();

        // 2. Programmatically generate a hidden form pointing to eSewa Sandbox URL
        const form = document.createElement('form');
        form.setAttribute('method', 'POST');
        form.setAttribute('action', paymentData.esewa_url);

        const fields = [
            'amount', 'tax_amount', 'total_amount', 'transaction_uuid',
            'product_code', 'product_service_charge', 'product_delivery_charge',
            'success_url', 'failure_url', 'signed_field_names', 'signature'
        ];

        fields.forEach(fieldName => {
            const hiddenField = document.createElement('input');
            hiddenField.setAttribute('type', 'hidden');
            hiddenField.setAttribute('name', fieldName);
            hiddenField.setAttribute('value', paymentData[fieldName]);
            form.appendChild(hiddenField);
        });

        // 3. Submit form to redirect user
        document.body.appendChild(form);
        form.submit();

    } catch (err) {
        console.error("Payment checkout error:", err);
        alert(err.message || "An error occurred while communicating with the payment server.");
    }
}

// Programmatic checkout button event binder
const checkoutTriggerBtn = document.getElementById('checkout-trigger-btn');
if (checkoutTriggerBtn) {
    checkoutTriggerBtn.addEventListener('click', processCheckout);
}

async function fetchOrders() {
    try {
        const response = await fetch('/api/orders', {
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            }
        });

        if (!response.ok) return;

        const orders = await response.json();

        let html = '';
        if (orders.length === 0) {
            html = '<p>No approved orders yet.</p>';
        } else {
            orders.forEach(order => {
                const date = new Date(order.order_date).toLocaleString();
                html += `<li style="margin-bottom: 5px;">✅ Confirmed: ${order.product} (Qty: ${order.quantity}) - <small>${date}</small></li>`;
            });
        }
        document.getElementById('orderList').innerHTML = `<ul>${html}</ul>`;
    } catch (err) {
        console.error("Failed to fetch orders", err);
        document.getElementById('orderList').innerHTML = '<p>Error loading orders.</p>';
    }
}

async function addToCart(productId) {
    try {
        const response = await fetch('/api/cart', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            },
            body: JSON.stringify({ product_id: productId })
        });

        if (response.ok) {
            alert("Success! Item added to cart.");
            
            // Google Analytics add_to_cart tracking
            if (typeof gtag === 'function') {
                const item = allProducts.find(p => p.product_id === productId);
                if (item) {
                    gtag('event', 'add_to_cart', {
                        currency: 'NPR',
                        value: item.mockPrice,
                        items: [{
                            item_id: productId.toString(),
                            item_name: item.product,
                            item_category: item.category,
                            price: item.mockPrice,
                            quantity: 1
                        }]
                    });
                }
            }

            fetchCart();
        } else {
            console.error("Error adding to cart");
        }
    } catch (err) {
        console.error(err);
    }
}

async function fetchCart() {
    try {
        const response = await fetch('/api/cart', {
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            }
        });

        if (response.status === 401 || response.status === 403) return;

        const cartItems = await response.json();

        let html = '';
        let total = 0;
        if (cartItems.length === 0) {
            html = '<p style="padding: 20px; text-align: center;">Cart is empty</p>';
            document.getElementById('cart-total-price').innerText = '0.00';
        } else {
            cartItems.forEach((item) => {
                const globalItem = allProducts.find(p => p.product === item.product);
                const price = globalItem ? globalItem.mockPrice : 99.99;
                const subtotal = price * item.quantity;
                total += subtotal;

                html += `
                <div style="display: flex; align-items: center; border-bottom: 1px dashed #ccc; padding: 10px 0;">
                    <div style="flex: 2; display: flex; align-items: center; gap: 10px;">
                        <div style="width: 50px; height: 50px; background: #eaeaea url('${item.image_url || GLOBAL_PRODUCT_IMAGE}'); background-size: contain; background-repeat: no-repeat; background-position: center; border: 1px solid #ccc;"></div>
                        <div>
                            <strong>${item.product}</strong><br>
                            <span style="font-size: 12px; color: #7f8c8d;">Rs. ${price.toFixed(2)}</span>
                        </div>
                    </div>
                    <div style="flex: 1; text-align: center;">Rs. ${price.toFixed(2)}</div>
                    <div style="flex: 1; text-align: right; font-weight: bold; position: relative;">
                        Rs. ${subtotal.toFixed(2)}<br>
                        <small style="color: #e74c3c; cursor: pointer; text-decoration: underline; font-weight: normal;" onclick="removeFromCart(${item.cart_id})">Delete</small>
                    </div>
                </div>`;
            });
            document.getElementById('cart-total-price').innerText = total.toFixed(2);
        }
        document.getElementById('cartList').innerHTML = html;
    } catch (err) {
        console.error("Failed to fetch cart", err);
        document.getElementById('cartList').innerHTML = '<p>Error loading cart.</p>';
    }
}

async function removeFromCart(cartId) {
    try {
        const response = await fetch('/api/cart/' + cartId, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            }
        });
        if (response.ok) {
            fetchCart();
        }
    } catch (err) {
        console.error("Failed to remove item", err);
    }
}

async function saveToWishlist(productId) {
    try {
        const response = await fetch('/api/wishlist', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            },
            body: JSON.stringify({ product_id: productId })
        });

        if (response.ok) {
            alert("Saved to your Wishlist!");

            // Google Analytics add_to_wishlist tracking
            if (typeof gtag === 'function') {
                const item = allProducts.find(p => p.product_id === productId);
                if (item) {
                    gtag('event', 'add_to_wishlist', {
                        currency: 'NPR',
                        value: item.mockPrice,
                        items: [{
                            item_id: productId.toString(),
                            item_name: item.product,
                            item_category: item.category,
                            price: item.mockPrice
                        }]
                    });
                }
            }

            fetchWishlist();
        } else {
            console.error("Error adding to wishlist");
        }
    } catch (err) {
        console.error(err);
    }
}

async function fetchWishlist() {
    try {
        const response = await fetch('/api/wishlist', {
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            }
        });

        if (!response.ok) return;

        const items = await response.json();

        let html = '';
        if (items.length === 0) {
            html = '<p style="padding: 20px; text-align: center;">Your wishlist is empty. Pick a favorite!</p>';
        } else {
            items.forEach((item) => {
                const globalItem = allProducts.find(p => p.product === item.product);
                const price = globalItem ? globalItem.mockPrice : 89.99;
                html += `
                <div style="display: flex; align-items: center; border: 1px solid #ccc; background: white; padding: 10px; margin-bottom: 10px; border-radius: 4px;">
                    <div style="width: 80px; height: 80px; background: #eaeaea url('${item.image_url || GLOBAL_PRODUCT_IMAGE}'); background-size: contain; background-repeat: no-repeat; background-position: center; border: 1px solid #ddd; margin-right: 15px;"></div>
                    <div style="flex: 1;">
                        <strong>${item.product}</strong><br>
                        <span style="font-size: 14px; color: #e67e22; font-weight: bold;">Rs. ${price.toFixed(2)}</span>
                    </div>
                    <div style="display: flex; gap: 10px;">
                        <button onclick="addToCart(${item.product_id})" style="width: auto; padding: 8px 15px;">Add to Cart</button>
                        <button onclick="removeFromWishlist(${item.product_id})" style="width: auto; padding: 8px 15px; background-color: #e74c3c;">Remove</button>
                    </div>
                </div>`;
            });
        }
        document.getElementById('wishlistList').innerHTML = html;
    } catch (err) {
        console.error("Failed to fetch wishlist", err);
        document.getElementById('wishlistList').innerHTML = '<p>Error loading wishlist.</p>';
    }
}

async function removeFromWishlist(productId) {
    try {
        const response = await fetch('/api/wishlist/' + productId, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token')
            }
        });
        if (response.ok) {
            fetchWishlist();
        }
    } catch (err) {
        console.error("Failed to remove item", err);
    }
}

// eSewa Callback Verification Listener
function checkPaymentCallbacks() {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get('payment');

    if (paymentStatus === 'success') {
        const uuid = urlParams.get('uuid');
        const amount = urlParams.get('amount');
        const ref = urlParams.get('ref');

        // Google Analytics purchase tracking
        if (typeof gtag === 'function') {
            gtag('event', 'purchase', {
                transaction_id: uuid,
                value: parseFloat(amount) || 0,
                currency: 'NPR',
                tax: 0.00,
                shipping: 0.00,
                reference_code: ref
            });
        }

        // Render premium success modal dynamically
        const modalHtml = `
            <div id="payment-success-modal" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(11, 15, 25, 0.9); display: flex; justify-content: center; align-items: center; z-index: 9999; backdrop-filter: blur(8px);">
                <div style="background: #1e293b; width: 100%; max-width: 450px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.08); padding: 30px; text-align: center; color: white; box-shadow: 0 20px 40px rgba(0,0,0,0.5); font-family: 'Outfit', sans-serif;">
                    <div style="width: 70px; height: 70px; background: rgba(96, 187, 70, 0.1); border-radius: 50%; display: flex; justify-content: center; align-items: center; margin: 0 auto 20px auto; border: 2px solid #60bb46;">
                        <span style="font-size: 2.5rem; color: #60bb46;">✓</span>
                    </div>
                    <h2 style="font-size: 1.6rem; font-weight: 800; margin-bottom: 8px;">Order Placed Successfully!</h2>
                    <p style="color: #94a3b8; font-size: 0.9rem; margin-bottom: 25px;">Your secure eSewa payment has been verified.</p>
                    
                    <div style="background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.05); border-radius: 12px; padding: 16px; margin-bottom: 25px; text-align: left; font-size: 0.85rem; line-height: 1.6;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
                            <span style="color: #94a3b8;">Transaction ID:</span>
                            <span style="font-family: monospace; font-weight: bold;">${uuid}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
                            <span style="color: #94a3b8;">Reference Code:</span>
                            <span style="font-family: monospace; font-weight: bold; color: #60bb46;">${ref}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 8px; margin-top: 8px;">
                            <span style="color: #94a3b8; font-weight: bold;">Amount Paid:</span>
                            <span style="font-weight: bold; color: #60bb46; font-size: 1rem;">Rs. ${parseFloat(amount).toFixed(2)}</span>
                        </div>
                    </div>
                    
                    <button onclick="closeSuccessModal()" style="width: 100%; background: #60bb46; border: none; padding: 14px; border-radius: 10px; color: white; font-weight: bold; font-size: 1rem; cursor: pointer; transition: background 0.2s;">
                        Continue Shopping
                    </button>
                </div>
            </div>
        `;
        
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = modalHtml;
        document.body.appendChild(modalContainer.firstElementChild);

        setTimeout(() => {
            switchView('view-cart');
        }, 100);

        window.closeSuccessModal = function() {
            const modal = document.getElementById('payment-success-modal');
            if (modal) modal.remove();
            window.history.replaceState({}, document.title, window.location.pathname);
        };

    } else if (paymentStatus === 'failure') {
        const errorMsg = urlParams.get('error') || 'Payment was cancelled or failed.';
        alert('❌ eSewa Payment Failed: ' + errorMsg);
        window.history.replaceState({}, document.title, window.location.pathname);
    }
}

// Execute listener
setTimeout(checkPaymentCallbacks, 300);

