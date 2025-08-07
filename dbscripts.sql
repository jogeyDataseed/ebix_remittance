-- Create sequence for fx_purpose log if not exists
CREATE SEQUENCE IF NOT EXISTS public.fx_purpose_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.fx_purpose_log_id_seq OWNER TO postgres;

-- Create log table for fx_purpose
CREATE TABLE public.fx_purpose_log (
    log_id BIGINT PRIMARY KEY,
    dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
    log_timestamp TIMESTAMPTZ,
    id UUID,
    name VARCHAR(255),
    code VARCHAR(255),
    is_active BOOLEAN,
    created_by UUID,
    created_at TIMESTAMPTZ,
    updated_by UUID,
    updated_at TIMESTAMPTZ
);

ALTER TABLE public.fx_purpose_log OWNER TO postgres;

-- Create main fx_purpose table
CREATE TABLE public.fx_purpose (
    id UUID PRIMARY KEY NOT NULL DEFAULT public.gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(255) NOT NULL UNIQUE,
    is_active BOOLEAN DEFAULT true,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC'),
    updated_by UUID NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC')
);

ALTER TABLE public.fx_purpose OWNER TO postgres;

-- Trigger to update timestamp
CREATE TRIGGER last_updated
BEFORE UPDATE
ON public.fx_purpose
FOR EACH ROW
EXECUTE PROCEDURE public.last_updated();

-- Trigger for audit log
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE
ON public.fx_purpose
FOR EACH ROW
EXECUTE PROCEDURE public.instarem_audit('public.fx_purpose_log_id_seq');



---//////////////////////////////////////////

-- Create sequence for fx_documents log if not exists
CREATE SEQUENCE IF NOT EXISTS public.fx_documents_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.fx_documents_log_id_seq OWNER TO postgres;

-- Create log table for fx_documents
CREATE TABLE public.fx_documents_log (
    log_id BIGINT PRIMARY KEY,
    dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
    log_timestamp TIMESTAMPTZ,
    id UUID,
    hashed_key UUID,
    name VARCHAR,
    type VARCHAR,
    is_active BOOLEAN,
    fields_required JSON,
    description TEXT,
    is_back_required BOOLEAN,
    created_by UUID,
    created_at TIMESTAMPTZ,
    updated_by UUID,
    updated_at TIMESTAMPTZ
);

ALTER TABLE public.fx_documents_log OWNER TO postgres;

-- Create main fx_documents table
CREATE TABLE public.fx_documents (
    id UUID PRIMARY KEY DEFAULT public.gen_random_uuid(),
    hashed_key UUID UNIQUE NOT NULL DEFAULT public.gen_random_uuid(),
    name VARCHAR,
    type VARCHAR,
    is_active BOOLEAN DEFAULT true,
    fields_required JSON,
    description TEXT,
    is_back_required BOOLEAN DEFAULT false,
    created_by UUID,
    created_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC'),
    updated_by UUID,
    updated_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC')
);

ALTER TABLE public.fx_documents OWNER TO postgres;

-- Trigger to update timestamp
CREATE TRIGGER last_updated
BEFORE UPDATE
ON public.fx_documents
FOR EACH ROW
EXECUTE PROCEDURE public.last_updated();

-- Trigger for audit log
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE
ON public.fx_documents
FOR EACH ROW
EXECUTE PROCEDURE public.instarem_audit('public.fx_documents_log_id_seq');



--/////////////////////////////////////////

-- Create sequence for fx_purpose_documents log if not exists
CREATE SEQUENCE IF NOT EXISTS public.fx_purpose_documents_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.fx_purpose_documents_log_id_seq OWNER TO postgres;

-- Create log table for fx_purpose_documents
CREATE TABLE public.fx_purpose_documents_log (
    log_id BIGINT PRIMARY KEY,
    dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
    log_timestamp TIMESTAMPTZ,
    id UUID,
    purpose_id UUID,
    document_id UUID,
    is_back_required BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

ALTER TABLE public.fx_purpose_documents_log OWNER TO postgres;

-- Create main fx_purpose_documents table
CREATE TABLE public.fx_purpose_documents (
    id UUID PRIMARY KEY DEFAULT public.gen_random_uuid(),
    purpose_id UUID REFERENCES public.fx_purpose(id) ON DELETE CASCADE,
    document_id UUID REFERENCES public.fx_documents(id) ON DELETE CASCADE,
    is_back_required BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC'),
    updated_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC')
);

ALTER TABLE public.fx_purpose_documents OWNER TO postgres;

-- Trigger to update timestamp
CREATE TRIGGER last_updated
BEFORE UPDATE
ON public.fx_purpose_documents
FOR EACH ROW
EXECUTE PROCEDURE public.last_updated();

-- Trigger for audit log
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE
ON public.fx_purpose_documents
FOR EACH ROW
EXECUTE PROCEDURE public.instarem_audit('public.fx_purpose_documents_log_id_seq');

--///

-- Create sequence for fx_orders log if not exists
CREATE SEQUENCE IF NOT EXISTS public.fx_orders_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.fx_orders_log_id_seq OWNER TO postgres;

-- Create log table for fx_orders
CREATE TABLE public.fx_orders_log (
    log_id BIGINT PRIMARY KEY,
    dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
    log_timestamp TIMESTAMPTZ,
    id UUID,
    hashed_key UUID,
    partner_id VARCHAR(255),
    partner_order_id VARCHAR(255),
    purpose_type UUID,
    is_esign_required BOOLEAN,
    is_v_kyc_required BOOLEAN,
    customer_name VARCHAR(255),
    customer_email VARCHAR(255),
    customer_phone VARCHAR(255),
    customer_pan VARCHAR(255),
    order_status VARCHAR(255),
    e_sign_status VARCHAR(255),
    e_sign_link VARCHAR(255),
    e_sign_link_status VARCHAR(255),
    e_sign_link_expires TIMESTAMPTZ,
    e_sign_completed_by_customer BOOLEAN,
    e_sign_customer_completion_date TIMESTAMPTZ,
    e_sign_doc_comments VARCHAR(255),
    v_kyc_status VARCHAR(255),
    v_kyc_link VARCHAR(255),
    v_kyc_link_status VARCHAR(255),
    v_kyc_link_expires TIMESTAMPTZ,
    v_kyc_completed_by_customer BOOLEAN,
    v_kyc_customer_completion_date TIMESTAMPTZ,
    v_kyc_comments VARCHAR(255),
    is_esign_regenerated BOOLEAN,
    is_esign_regenerated_details JSONB,
    is_video_kyc_link_regenerated BOOLEAN,
    is_video_kyc_link_regenerated_details JSONB,
    checker_id UUID,
    merged_document JSONB,
    e_sign_link_doc_id VARCHAR(255),
    e_sign_link_request_id VARCHAR(255),
    v_kyc_reference_id VARCHAR(255),
    v_kyc_profile_id VARCHAR(255),
    incident_status BOOLEAN,
    incident_checker_comments VARCHAR(255),
    nium_order_id VARCHAR(255),
    nium_invoice_number VARCHAR(255),
    date_of_departure DATE,
    incident_completion_date DATE,
    partner_hashed_api_key VARCHAR(255),
    partner_hashed_key VARCHAR(255),
    serial_number SERIAL,
    created_by UUID,
    created_at TIMESTAMPTZ,
    updated_by UUID,
    updated_at TIMESTAMPTZ,
    transaction_type UUID
);

ALTER TABLE public.fx_orders_log OWNER TO postgres;

-- Create main fx_orders table
CREATE TABLE public.fx_orders (
    id UUID DEFAULT public.gen_random_uuid() NOT NULL,
    hashed_key UUID DEFAULT public.gen_random_uuid() NOT NULL,
    partner_id VARCHAR(255) NOT NULL,
    partner_order_id VARCHAR(255) NOT NULL,
    purpose_type UUID,
    is_esign_required BOOLEAN DEFAULT false NOT NULL,
    is_v_kyc_required BOOLEAN DEFAULT false NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(255) NOT NULL,
    customer_pan VARCHAR(255) NOT NULL,
    order_status VARCHAR(255),
    e_sign_status VARCHAR(255),
    e_sign_link VARCHAR(255),
    e_sign_link_status VARCHAR(255),
    e_sign_link_expires TIMESTAMPTZ,
    e_sign_completed_by_customer BOOLEAN,
    e_sign_customer_completion_date TIMESTAMPTZ,
    e_sign_doc_comments VARCHAR(255),
    v_kyc_status VARCHAR(255),
    v_kyc_link VARCHAR(255),
    v_kyc_link_status VARCHAR(255),
    v_kyc_link_expires TIMESTAMPTZ,
    v_kyc_completed_by_customer BOOLEAN,
    v_kyc_customer_completion_date TIMESTAMPTZ,
    v_kyc_comments VARCHAR(255),
    is_esign_regenerated BOOLEAN DEFAULT false,
    is_esign_regenerated_details JSONB,
    is_video_kyc_link_regenerated BOOLEAN DEFAULT false,
    is_video_kyc_link_regenerated_details JSONB,
    checker_id UUID,
    merged_document JSONB,
    e_sign_link_doc_id VARCHAR(255),
    e_sign_link_request_id VARCHAR(255),
    v_kyc_reference_id VARCHAR(255),
    v_kyc_profile_id VARCHAR(255),
    incident_status BOOLEAN,
    incident_checker_comments VARCHAR(255),
    nium_order_id VARCHAR(255),
    nium_invoice_number VARCHAR(255),
    date_of_departure DATE,
    incident_completion_date DATE,
    partner_hashed_api_key VARCHAR(255),
    partner_hashed_key VARCHAR(255),
    serial_number SERIAL NOT NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC'),
    updated_by UUID NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC'),
    transaction_type UUID,
    CONSTRAINT fx_orders_hashed_key_key UNIQUE (hashed_key),
    CONSTRAINT fx_orders_partner_order_id_key UNIQUE (partner_order_id),
    CONSTRAINT fx_orders_pkey PRIMARY KEY (id)
);

ALTER TABLE public.fx_orders OWNER TO postgres;

-- Trigger to update timestamp
CREATE TRIGGER last_updated
BEFORE UPDATE
ON public.fx_orders
FOR EACH ROW
EXECUTE PROCEDURE public.last_updated();

-- Trigger for audit log
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE
ON public.fx_orders
FOR EACH ROW
EXECUTE PROCEDURE public.instarem_audit('public.fx_orders_log_id_seq');


--////////////////////////

-- Create sequence for fx_transaction_purpose_map log if not exists
CREATE SEQUENCE IF NOT EXISTS public.fx_transaction_purpose_map_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.fx_transaction_purpose_map_log_id_seq OWNER TO postgres;

-- Create log table for fx_transaction_purpose_map
CREATE TABLE public.fx_transaction_purpose_map_log (
    log_id BIGINT PRIMARY KEY,
    dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
    log_timestamp TIMESTAMPTZ,
    id UUID,
    transaction_type_id UUID,
    purpose_id UUID,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

ALTER TABLE public.fx_transaction_purpose_map_log OWNER TO postgres;

-- Create main fx_transaction_purpose_map table
CREATE TABLE public.fx_transaction_purpose_map (
    id UUID PRIMARY KEY DEFAULT public.gen_random_uuid(),
    transaction_type_id UUID NOT NULL REFERENCES public.transaction_type(id) ON DELETE CASCADE,
    purpose_id UUID NOT NULL REFERENCES public.fx_purposes(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC'),
    updated_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC'),
    created_by UUID,
    updated_by UUID
);

ALTER TABLE public.fx_transaction_purpose_map OWNER TO postgres;

-- Trigger to update timestamp
CREATE TRIGGER last_updated
BEFORE UPDATE
ON public.fx_transaction_purpose_map
FOR EACH ROW
EXECUTE PROCEDURE public.last_updated();

-- Trigger for audit log
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE
ON public.fx_transaction_purpose_map
FOR EACH ROW
EXECUTE PROCEDURE public.instarem_audit('public.fx_transaction_purpose_map_log_id_seq');

--///////////////////////////////

-- Create sequence for fx_transaction_purpose_document_map log if not exists
CREATE SEQUENCE IF NOT EXISTS public.fx_transaction_purpose_document_map_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.fx_transaction_purpose_document_map_log_id_seq OWNER TO postgres;

-- Create log table for fx_transaction_purpose_document_map
CREATE TABLE public.fx_transaction_purpose_document_map_log (
    log_id BIGINT PRIMARY KEY,
    dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
    log_timestamp TIMESTAMPTZ,
    id UUID,
    transaction_purpose_map_id UUID,
    document_id UUID,
    is_mandatory BOOLEAN,
    is_back_required BOOLEAN,
    created_by UUID,
    created_at TIMESTAMPTZ,
    updated_by UUID,
    updated_at TIMESTAMPTZ
);

ALTER TABLE public.fx_transaction_purpose_document_map_log OWNER TO postgres;

-- Create main fx_transaction_purpose_document_map table
CREATE TABLE public.fx_transaction_purpose_document_map (
    id UUID PRIMARY KEY DEFAULT public.gen_random_uuid(),
    transaction_purpose_map_id UUID NOT NULL REFERENCES public.fx_transaction_purpose_map(id) ON DELETE CASCADE,
    document_id UUID NOT NULL REFERENCES public.fx_documents(id) ON DELETE CASCADE,
    is_mandatory BOOLEAN DEFAULT true,
    is_back_required BOOLEAN DEFAULT false,
    created_by UUID,
    created_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC'),
    updated_by UUID,
    updated_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC')
);

ALTER TABLE public.fx_transaction_purpose_document_map OWNER TO postgres;

-- Trigger to update timestamp
CREATE TRIGGER last_updated
BEFORE UPDATE
ON public.fx_transaction_purpose_document_map
FOR EACH ROW
EXECUTE PROCEDURE public.last_updated();

-- Trigger for audit log
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE
ON public.fx_transaction_purpose_document_map
FOR EACH ROW
EXECUTE PROCEDURE public.instarem_audit('public.fx_transaction_purpose_document_map_log_id_seq');

--////////////////////////////
-- Create sequence for esigns log if not exists
CREATE SEQUENCE IF NOT EXISTS public.esigns_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.esigns_log_id_seq OWNER TO postgres;

-- Create log table for esigns
CREATE TABLE public.esigns_log (
    log_id BIGINT PRIMARY KEY,
    dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
    log_timestamp TIMESTAMPTZ,
    id UUID,
    hashed_key UUID,
    partner_order_id VARCHAR(255),
    order_id UUID,
    attempt_number INTEGER,
    task_id VARCHAR(255),
    group_id VARCHAR(255),
    esign_file_details JSONB,
    esign_stamp_details JSONB,
    esign_invitees JSONB,
    esign_details JSONB,
    esign_doc_id VARCHAR(255),
    status VARCHAR(255),
    request_id VARCHAR(255),
    completed_at DATE,
    esign_expiry DATE,
    active BOOLEAN,
    expired BOOLEAN,
    rejected BOOLEAN,
    result JSONB,
    esigners JSONB,
    file_details JSONB,
    request_details JSONB,
    esign_irn VARCHAR(255),
    esign_folder VARCHAR(255),
    esign_type VARCHAR(255),
    esign_url VARCHAR(255),
    esigner_email VARCHAR(255),
    esigner_phone VARCHAR(255),
    is_signed BOOLEAN,
    type VARCHAR(255),
    created_by UUID,
    created_at TIMESTAMPTZ,
    updated_by UUID,
    updated_at TIMESTAMPTZ
);

ALTER TABLE public.esigns_log OWNER TO postgres;

-- Create main esigns table
CREATE TABLE public.esigns (
    id UUID PRIMARY KEY DEFAULT public.gen_random_uuid(),
    hashed_key UUID UNIQUE NOT NULL DEFAULT public.gen_random_uuid(),
    partner_order_id VARCHAR(255) NOT NULL,
    order_id UUID NOT NULL REFERENCES public.fx_orders(id),
    attempt_number INTEGER NOT NULL,
    task_id VARCHAR(255) NOT NULL,
    group_id VARCHAR(255) NOT NULL,
    esign_file_details JSONB NOT NULL,
    esign_stamp_details JSONB NOT NULL,
    esign_invitees JSONB NOT NULL,
    esign_details JSONB,
    esign_doc_id VARCHAR(255),
    status VARCHAR(255),
    request_id VARCHAR(255),
    completed_at DATE,
    esign_expiry DATE,
    active BOOLEAN DEFAULT false NOT NULL,
    expired BOOLEAN DEFAULT false NOT NULL,
    rejected BOOLEAN DEFAULT false NOT NULL,
    result JSONB,
    esigners JSONB,
    file_details JSONB,
    request_details JSONB,
    esign_irn VARCHAR(255),
    esign_folder VARCHAR(255),
    esign_type VARCHAR(255),
    esign_url VARCHAR(255),
    esigner_email VARCHAR(255),
    esigner_phone VARCHAR(255),
    is_signed BOOLEAN DEFAULT false NOT NULL,
    type VARCHAR(255),
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC'),
    updated_by UUID NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC')
);

ALTER TABLE public.esigns OWNER TO postgres;

-- Trigger to update timestamp
CREATE TRIGGER last_updated
BEFORE UPDATE
ON public.esigns
FOR EACH ROW
EXECUTE PROCEDURE public.last_updated();

-- Trigger for audit log
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE
ON public.esigns
FOR EACH ROW
EXECUTE PROCEDURE public.instarem_audit('public.esigns_log_id_seq');

---/////////////////////////////////////

-- Create sequence for vkycs log if not exists
CREATE SEQUENCE IF NOT EXISTS public.vkycs_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.vkycs_log_id_seq OWNER TO postgres;

-- Create log table for vkycs
CREATE TABLE public.vkycs_log (
    log_id BIGINT PRIMARY KEY,
    dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
    log_timestamp TIMESTAMPTZ,
    id UUID,
    hashed_key UUID,
    partner_order_id VARCHAR(255),
    order_id UUID,
    attempt_number INTEGER,
    reference_id VARCHAR(255),
    profile_id VARCHAR(255),
    v_kyc_link VARCHAR(255),
    v_kyc_link_expires DATE,
    v_kyc_link_status VARCHAR(255),
    v_kyc_comments TEXT,
    v_kyc_doc_completion_date DATE,
    device_info JSONB,
    profile_data JSONB,
    performed_by JSONB,
    resources_documents JSONB,
    resources_images JSONB,
    resources_videos JSONB,
    resources_text JSONB,
    location_info JSONB,
    first_name VARCHAR(255),
    reviewer_action TEXT,
    tasks JSONB,
    status VARCHAR(255),
    status_description JSONB,
    status_detail TEXT,
    resources_documents_files JSONB,
    resources_images_files JSONB,
    resources_videos_files JSONB,
    created_by UUID,
    created_at TIMESTAMPTZ,
    updated_by UUID,
    updated_at TIMESTAMPTZ
);

ALTER TABLE public.vkycs_log OWNER TO postgres;

-- Create main vkycs table
CREATE TABLE public.vkycs (
    id UUID PRIMARY KEY DEFAULT public.gen_random_uuid(),
    hashed_key UUID UNIQUE NOT NULL DEFAULT public.gen_random_uuid(),
    partner_order_id VARCHAR(255) NOT NULL,
    order_id UUID NOT NULL REFERENCES public.fx_orders(id),
    attempt_number INTEGER NOT NULL,
    reference_id VARCHAR(255),
    profile_id VARCHAR(255) NOT NULL,
    v_kyc_link VARCHAR(255) NOT NULL,
    v_kyc_link_expires DATE,
    v_kyc_link_status VARCHAR(255) NOT NULL,
    v_kyc_comments TEXT,
    v_kyc_doc_completion_date DATE,
    device_info JSONB,
    profile_data JSONB,
    performed_by JSONB,
    resources_documents JSONB,
    resources_images JSONB,
    resources_videos JSONB,
    resources_text JSONB,
    location_info JSONB,
    first_name VARCHAR(255),
    reviewer_action TEXT,
    tasks JSONB,
    status VARCHAR(255),
    status_description JSONB,
    status_detail TEXT,
    resources_documents_files JSONB DEFAULT '[]'::jsonb,
    resources_images_files JSONB DEFAULT '[]'::jsonb,
    resources_videos_files JSONB DEFAULT '[]'::jsonb,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC'),
    updated_by UUID NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC')
);

ALTER TABLE public.vkycs OWNER TO postgres;

-- Trigger to update timestamp
CREATE TRIGGER last_updated
BEFORE UPDATE
ON public.vkycs
FOR EACH ROW
EXECUTE PROCEDURE public.last_updated();

-- Trigger for audit log
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE
ON public.vkycs
FOR EACH ROW
EXECUTE PROCEDURE public.instarem_audit('public.vkycs_log_id_seq');



--===========================ALTER--
ALTER TABLE public.fx_documents
ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE;

ALTER TABLE public.fx_documents_log
ADD COLUMN is_deleted BOOLEAN;

ALTER TABLE public.fx_orders
ADD CONSTRAINT fx_orders_id_pk PRIMARY KEY (id);

ALTER TABLE public.fx_orders
ADD COLUMN paid_by VARCHAR(50)
CHECK (paid_by IN ('self', 'father', 'mother', 'brother', 'sister'));

ALTER TABLE public.fx_orders_log
ADD COLUMN paid_by VARCHAR(50);

CREATE SEQUENCE public.nium_order_seq START 1;

ALTER SEQUENCE public.nium_order_seq OWNER TO postgres;





