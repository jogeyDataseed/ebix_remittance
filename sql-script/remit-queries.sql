CREATE TABLE rem_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE rem_users
ADD COLUMN product_types TEXT[],
ADD COLUMN phone_number VARCHAR;
ADD COLUMN address_city VARCHAR;
ADD COLUMN address_state VARCHAR;
ADD COLUMN address_branch VARCHAR;
ADD COLUMN full_name VARCHAR;


ALTER TABLE rem_users
ADD COLUMN is_blocked BOOLEAN NOT NULL DEFAULT FALSE;



INSERT INTO rem_users (id, created_at, email, password, is_active)
VALUES (
  '03576faa-ffb9-4dbc-8ee0-261962590f33',
  '2025-09-25T10:08:03.004Z',
  'aniket2@dataseedtech.com',
  '$2a$10$ccQALgFEaWNHC5fRWuz3bOdioNqfTAOccuGYrktobIfSnhTb/7U4.',
  TRUE
);

INSERT INTO rem_users (id, email, password, product_types, phone_number, is_active, created_at)
VALUES (
  gen_random_uuid(),
  'aniket3@dataseedtech.com',
  '$2a$10$ccQALgFEaWNHC5fRWuz3bOdioNqfTAOccuGYrktobIfSnhTb/7U4.',
  ARRAY['Card', 'Currency', 'Remittance'],
  '9876543210',
  true,
  NOW()
);

CREATE TABLE "rem_roles" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_name VARCHAR(255) UNIQUE NOT NULL
);


CREATE TABLE agents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_code VARCHAR(100) NOT NULL UNIQUE,
    agent_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE rem_user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES rem_users(id) ON DELETE CASCADE,
    role_id UUID REFERENCES rem_roles(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, role_id)
);

CREATE TABLE user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    role_id UUID NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES rem_users(id) ON DELETE CASCADE,
    CONSTRAINT fk_role FOREIGN KEY (role_id) REFERENCES rem_roles(id) ON DELETE CASCADE,
    CONSTRAINT uq_user_role UNIQUE (user_id, role_id) -- prevent duplicate role assignment
);


CREATE TABLE agent_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id UUID NOT NULL,
    user_id UUID NOT NULL,
    role_id UUID NOT NULL,

    CONSTRAINT fk_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
    CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES rem_users(id) ON DELETE CASCADE,
    CONSTRAINT fk_role FOREIGN KEY (role_id) REFERENCES rem_roles(id) ON DELETE CASCADE,
    CONSTRAINT uq_agent_user_role UNIQUE (agent_id, user_id, role_id) -- prevent duplicates
);

 CREATE TABLE super_checker_mapping (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    super_checker_id UUID NOT NULL,
    agent_id UUID NOT NULL,
    CONSTRAINT fk_super_checker_mapping_user
        FOREIGN KEY(super_checker_id) REFERENCES rem_users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_super_checker_mapping_agent
        FOREIGN KEY(agent_id) REFERENCES agents(id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- Add new columns (keeping timestamps)
ALTER TABLE agents 
ADD COLUMN email VARCHAR(255),
ADD COLUMN phone_number VARCHAR(255),
ADD COLUMN agent_type VARCHAR(255),
ADD COLUMN agent_branch_city VARCHAR(255),
ADD COLUMN agent_ho_branch_state VARCHAR(255),
ADD COLUMN rm_name VARCHAR(255),
ADD COLUMN rm_branch_name VARCHAR(255),
ADD COLUMN system_code VARCHAR(255),
ADD COLUMN status VARCHAR(255),
ADD COLUMN monthly_credit_limit DECIMAL(18,2),
ADD COLUMN total_credit_days INTEGER,
ADD COLUMN company_details JSONB,
ADD COLUMN finance_details JSONB,
ADD COLUMN documents JSONB,
ADD COLUMN product_purpose JSONB,
ADD COLUMN rate_margin JSONB,
ADD COLUMN commission JSONB,
ADD COLUMN corporate_onboarding JSONB;


ALTER TABLE bank_accounts
ADD COLUMN owner_id UUID,
ADD COLUMN owner_type VARCHAR(50);


CREATE TABLE agent_corporate (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_name VARCHAR(255) NOT NULL,
    pan_number VARCHAR(50) NOT NULL,
    date_of_incorporation DATE NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    cin VARCHAR(50) NOT NULL,
    address TEXT NOT NULL,
    created_by UUID NULL,
    updated_by UUID NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    owner_id UUID NULL,
    owner_type VARCHAR(50) NULL
);

ALTER TABLE agents
ADD COLUMN agent_eon_code VARCHAR(255),

ALTER TABLE agents
ADD COLUMN agent_category TEXT[],

ALTER TABLE rem-users
ADD COLUMN user_type VARCHAR(255),

ALTER TABLE public.agent_users
ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "agent_users"
ADD COLUMN checker_list UUID[];


CREATE TABLE currency_rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    currency_code VARCHAR(10) NOT NULL,
    card_buy_rate NUMERIC(12, 6) NOT NULL,
    card_sell_rate NUMERIC(12, 6) NOT NULL,
    holiday_margin NUMERIC(12, 6) DEFAULT 0,
    time_wise_margin JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);


INSERT INTO currency_rates (currency_code, card_buy_rate, card_sell_rate)
VALUES
('BND', 67.9396, 67.9998),
('KRW', 0.062, 0.0621),
('RUB', 1.0822, 1.083),
('PLN', 24.1896, 24.201),
('TRY', 2.0967, 2.0978),
('VND', 0.0033, 0.0034),
('IDR', 0.0053, 0.0053),
('USD', 87.975, 87.985),
('EUR', 102.8146, 102.8281),
('AED', 23.9466, 23.9552),
('THB', 2.6896, 2.6908),
('GBP', 118.1971, 118.221),
('AUD', 57.1072, 57.1137),
('CAD', 62.6866, 62.7),
('KWD', 287.2653, 288.3431),
('CHF', 111.1399, 111.1666),
('DKK', 13.7632, 13.7691),
('ZAR', 5.0578, 5.06),
('HKD', 11.3262, 11.3276),
('BHD', 231.8915, 234.9023),
('JPY', 0.5855049999999999, 0.585634),
('NOK', 8.7445, 8.7484),
('NZD', 50.4273, 50.4726),
('SAR', 23.4275, 23.4896),
('SEK', 9.3039, 9.3072),
('SGD', 67.9606, 67.9736),
('MYR', 20.7674, 20.849),
('LKR', 0.2902, 0.2905),
('OMR', 228.3879, 228.5325),
('CNY', 12.351, 12.3541),
('QAR', 24.0264, 24.2249);

CREATE TABLE holidays (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    holiday_name VARCHAR(255) NOT NULL,
    date DATE NOT NULL,
    year INTEGER NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);


ALTER TABLE agents
ADD COLUMN entity_name VARCHAR(255),
ADD COLUMN pan_no VARCHAR(255),
ADD COLUMN date_of_incorporation VARCHAR(255),



CREATE TYPE document_type AS ENUM (
    'PAN_CARD', 
    'AADHAAR', 
    'PASSPORT', 
    'VISA', 
    'EDUCATION_LOAN_DOCS', 
    'PREVIOUS_TRANSACTION_PROOF', 
    'INCOME_PROOF', 
    'ADDRESS_PROOF', 
    'OTHER'
);


CREATE TABLE deal_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    temp_id VARCHAR(255) NOT NULL,
    transaction_id VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'PAYMENT_PENDING', 'PAYMENT_COMPLETED', 'PAYMENT_FAILED', 'COMPLETED', 'CANCELLED')),
    booking_status VARCHAR(255) NOT NULL DEFAULT 'draft',
    transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN ('REMITTANCE', 'CARD', 'CURRENCY')),
    kyc_status VARCHAR(50) NOT NULL DEFAULT 'PENDING' CHECK (kyc_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
    
    -- Deal Details
    settlement_rate DECIMAL(18,4),
    customer_rate DECIMAL(18,4),
    fx_amount DECIMAL(18,2),
    fx_currency VARCHAR(255),
    margin DECIMAL(18,2),
    max_margin DECIMAL(18,2),
    
    -- KYC Details
    applicant_name VARCHAR(255),
    applicant_mobile VARCHAR(255),
    applicant_pan VARCHAR(255),
    applicant_dob DATE,
    applicant_email VARCHAR(255),
    payee_pan VARCHAR(255),
    payee_dob DATE,
    payee_name VARCHAR(255),
    purpose VARCHAR(255),
    source_of_funds VARCHAR(255),
    paid_by VARCHAR(255),
    
    -- Financial Details
    declared_education_loan_amount DECIMAL(18,2),
    previous_transaction_amount DECIMAL(18,2),
    declared_previous_amount DECIMAL(18,2),
    total_transaction_amount_tcs DECIMAL(18,2),
    remittance_charges DECIMAL(18,2),
    retro_charges DECIMAL(18,2),
    other_charges DECIMAL(18,2),
    transaction_amount DECIMAL(18,2),
    total_gst_amount DECIMAL(18,2),
    total_inr_amount DECIMAL(18,2),
    tcs DECIMAL(18,2),
    total_payable_amount DECIMAL(18,2),
    beneficiary_amount DECIMAL(18,2),
    valuation_date DATE,
    nostro_charges_type VARCHAR(255),
    nostro_charges_amount DECIMAL(18,2),
    
    -- Payment Details
    payment_status VARCHAR(50) DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED')),
    payment_reference VARCHAR(255),
    payment_date DATE,
    
    -- Audit Fields
    created_by VARCHAR(255) NOT NULL,
    approved_by VARCHAR(255),
    approved_at TIMESTAMP,
    rejection_reason TEXT,
    
    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE TABLE deal_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_booking_id UUID NOT NULL,
    document_type document_type NOT NULL,
    document_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(255),
    file_size INTEGER,
    remarks TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Foreign key constraint
    CONSTRAINT fk_deal_documents_booking 
        FOREIGN KEY (deal_booking_id) 
        REFERENCES deal_bookings(id) 
        ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX idx_deal_documents_booking_id ON deal_documents(deal_booking_id);
CREATE INDEX idx_deal_documents_document_type ON deal_documents(document_type);
CREATE INDEX idx_deal_documents_created_at ON deal_documents(created_at);

CREATE TYPE audit_action AS ENUM (
    'CREATED',
    'UPDATED',
    'SUBMITTED',
    'APPROVED',
    'REJECTED',
    'PAYMENT_INITIATED',
    'PAYMENT_SUCCESS',
    'PAYMENT_FAILED',
    'CANCELLED'
);

CREATE TABLE deal_audit_trails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_booking_id UUID NOT NULL,
    action audit_action NOT NULL,
    performed_by VARCHAR(255) NOT NULL,
    remarks TEXT,
    old_values JSONB,
    new_values JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Foreign key constraint
    CONSTRAINT fk_deal_audit_trails_booking 
        FOREIGN KEY (deal_booking_id) 
        REFERENCES deal_bookings(id) 
        ON DELETE CASCADE
);


CREATE TABLE rem_deal_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    temp_id VARCHAR(255) NOT NULL UNIQUE,
    
    -- Basic Deal Information
    deal_code VARCHAR(100) NOT NULL UNIQUE,
    transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN ('REMITTANCE', 'CARD', 'CURRENCY')),
    
    -- Financial Details
    currency_code VARCHAR(10) NOT NULL,
    deal_amount DECIMAL(18,2) NOT NULL,
    margin_amount DECIMAL(18,2),
    settlement_rate DECIMAL(18,4),
    customer_rate DECIMAL(18,4),
    
   
    booking_status VARCHAR(50) NOT NULL DEFAULT 'draft',
    
   
    
    -- Audit Fields
    created_by VARCHAR(255) NOT NULL,
    approved_by VARCHAR(255),
    approved_at TIMESTAMP,
    rejection_reason TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE rem_deal_bookings
ALTER COLUMN deal_code DROP NOT NULL;


CREATE TABLE rem_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id VARCHAR(255) NOT NULL UNIQUE, -- Final transaction ID
    deal_booking_id UUID NOT NULL REFERENCES rem_deal_bookings(id) ON DELETE CASCADE,
    
    -- Transaction Financials
    fx_amount DECIMAL(18,2) NOT NULL,
    fx_currency VARCHAR(10) NOT NULL,
    transaction_amount DECIMAL(18,2),
    total_payable_amount DECIMAL(18,2),
    beneficiary_amount DECIMAL(18,2),
    
    -- Charges & Taxes
    remittance_charges DECIMAL(18,2),
    other_charges DECIMAL(18,2),
    total_gst_amount DECIMAL(18,2),
    total_inr_amount DECIMAL(18,2),
    tcs DECIMAL(18,2),
    nostro_charges_type VARCHAR(100),
    nostro_charges_amount DECIMAL(18,2),
    
    -- Transaction Status
    transaction_status VARCHAR(50) NOT NULL,
    kyc_status VARCHAR(50) NOT NULL ,
    
    -- Additional Details
    valuation_date DATE,
    purpose VARCHAR(255),
    source_of_funds VARCHAR(100),
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rem_customer_kyc_details (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL,
    
    -- Applicant Details
    applicant_name VARCHAR(255) NOT NULL,
    applicant_email VARCHAR(255),
    applicant_mobile VARCHAR(20) NOT NULL,
    applicant_pan VARCHAR(20),
    applicant_dob DATE,
    
    -- Payee/Beneficiary Details
    payee_name VARCHAR(255),
    payee_pan VARCHAR(20),
    payee_dob DATE,
    
    -- Additional Information
    declared_education_loan_amount DECIMAL(18,2),
    previous_transaction_amount DECIMAL(18,2),
    declared_previous_amount DECIMAL(18,2),
    total_transaction_amount_tcs DECIMAL(18,2),
    paid_by VARCHAR(100),
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rem_transaction_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL ,
    
    document_type VARCHAR(50) NOT NULL CHECK (document_type IN (
        'PAN_CARD', 'AADHAAR', 'PASSPORT', 'VISA', 'EDUCATION_LOAN_DOCS',
        'PREVIOUS_TRANSACTION_PROOF', 'INCOME_PROOF', 'ADDRESS_PROOF', 'OTHER'
    )),
    document_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100),
    file_size INTEGER,
    verification_status VARCHAR(50) DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
    verified_by VARCHAR(255),
    verified_at TIMESTAMP,
    rejection_reason TEXT,
    remarks TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rem_payment_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_booking_id UUID NOT NULL ,
    
    payment_method VARCHAR(50) NOT NULL CHECK (payment_method IN ('UPI', 'QR_CODE', 'BANK_CHALLAN', 'NET_BANKING')),
    payment_reference VARCHAR(255) NOT NULL,
    amount DECIMAL(18,2) NOT NULL,
    payment_status VARCHAR(50) NOT NULL CHECK (payment_status IN ('INITIATED', 'SUCCESS', 'FAILED', 'PENDING_VERIFICATION')),
    
    -- For UPI/QR
    upi_id VARCHAR(255),
    qr_code_data TEXT,
    
    -- For Bank Challan
    bank_name VARCHAR(255),
    branch_name VARCHAR(255),
    challan_number VARCHAR(255),
    challan_date DATE,
    verified_by VARCHAR(255),
    verified_at TIMESTAMP,
    
    payment_gateway_response JSONB,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);