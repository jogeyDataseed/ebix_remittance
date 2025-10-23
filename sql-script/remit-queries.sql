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
