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

