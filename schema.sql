-- ====================================================================
-- LAB 5: DATABASE SCHEMA FOR E-COMMERCE TRANSACTION LOGGING
-- ====================================================================
-- Note: As per assignment requirements ("Do not use database or complex frameworks"), 
-- the runtime implementation is db-less and runs purely on Express server local memory.
-- This schema represents the standard implementation structure for reference.

-- Create Payments / Transactions table to keep track of gateway actions
CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    transaction_uuid VARCHAR(100) UNIQUE NOT NULL, -- Our generated unique transaction identifier
    esewa_reference_code VARCHAR(100),            -- Transaction code returned by eSewa on success
    amount DECIMAL(10, 2) NOT NULL,                -- Payment amount
    status VARCHAR(20) DEFAULT 'PENDING',          -- PENDING, COMPLETED, FAILED, CANCELLED
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ====================================================================
-- EXPLANATION: WHERE TO PLACE ESEWA MERCHANT CODE AND TEST CREDENTIALS
-- ====================================================================
/*
   In a production e-commerce application, security is paramount. Sensitive merchant configurations 
   must never be stored directly in frontend code or raw database tables.

   1. MERCHANT SECRET KEY (e.g., '8gBm/:&EnhH.1/q' for test UAT):
      - MUST be placed in backend server environment variables (e.g., in a `.env` file).
      - Example inside `.env`:
        ESEWA_SECRET_KEY=8gBm/:&EnhH.1/q
      - Read it securely in Node.js using: `process.env.ESEWA_SECRET_KEY`.
      - Crucially, this key is used on the server side to generate/validate signatures, preventing clients from spoofing payments.

   2. MERCHANT PRODUCT CODE / ID (e.g., 'EPAYTEST' for test UAT):
      - Should also be kept in environment variables or a secure configuration file in the backend.
      - Example inside `.env`:
        ESEWA_PRODUCT_CODE=EPAYTEST
      - Read it using: `process.env.ESEWA_PRODUCT_CODE`.

   3. CLIENT REDIRECTS (Success / Failure URLs):
      - Configured in the environment configuration so they point to production domains instead of localhost.
*/
