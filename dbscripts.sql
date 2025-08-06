
CREATE TABLE fx_purpose (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hashed_key UUID DEFAULT gen_random_uuid(),
  purpose_name VARCHAR,
  purpose_code VARCHAR,
  is_active BOOLEAN DEFAULT true,
  created_by UUID,
  created_at TIMESTAMP DEFAULT now(),
  updated_by UUID,
  updated_at TIMESTAMP DEFAULT now()
);

CREATE SEQUENCE nium_order_seq START 1;




CREATE TABLE fx_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hashed_key UUID UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  name VARCHAR,
  type VARCHAR,
  is_active BOOLEAN DEFAULT true,
  fields_required JSON,
  description TEXT,
  is_back_required BOOLEAN DEFAULT false,
  created_by UUID,
  created_at TIMESTAMP DEFAULT now(),
  updated_by UUID,
  updated_at TIMESTAMP DEFAULT now()
);




CREATE TABLE fx_purpose_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
   purpose_id UUID REFERENCES fx_purpose(id) ON DELETE CASCADE,
  document_id UUID REFERENCES fx_documents(id) ON DELETE CASCADE, 
  is_back_required BOOLEAN DEFAULT FALSE,
   created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);


CREATE TABLE public.fx_orders (
	id uuid DEFAULT public.gen_random_uuid() NOT NULL,
	hashed_key uuid DEFAULT public.gen_random_uuid() NOT NULL,
	partner_id varchar(255) NOT NULL,
	partner_order_id varchar(255) NOT NULL,
	purpose_type uuid NULL,
	is_esign_required bool DEFAULT false NOT NULL,
	is_v_kyc_required bool DEFAULT false NOT NULL,
	customer_name varchar(255) NOT NULL,
	customer_email varchar(255) NOT NULL,
	customer_phone varchar(255) NOT NULL,
	customer_pan varchar(255) NOT NULL,
	order_status varchar(255) NULL,
	e_sign_status varchar(255) NULL,
	e_sign_link varchar(255) NULL,
	e_sign_link_status varchar(255) NULL,
	e_sign_link_expires timestamptz NULL,
	e_sign_completed_by_customer bool NULL,
	e_sign_customer_completion_date timestamptz NULL,
	e_sign_doc_comments varchar(255) NULL,
	v_kyc_status varchar(255) NULL,
	v_kyc_link varchar(255) NULL,
	v_kyc_link_status varchar(255) NULL,
	v_kyc_link_expires timestamptz NULL,
	v_kyc_completed_by_customer bool NULL,
	v_kyc_customer_completion_date timestamptz NULL,
	v_kyc_comments varchar(255) NULL,
	is_esign_regenerated bool DEFAULT false NULL,
	is_esign_regenerated_details jsonb NULL,
	is_video_kyc_link_regenerated bool DEFAULT false NULL,
	is_video_kyc_link_regenerated_details jsonb NULL,
	checker_id uuid NULL,
	merged_document jsonb NULL,
	e_sign_link_doc_id varchar(255) NULL,
	e_sign_link_request_id varchar(255) NULL,
	v_kyc_reference_id varchar(255) NULL,
	v_kyc_profile_id varchar(255) NULL,
	incident_status bool NULL,
	incident_checker_comments varchar(255) NULL,
	nium_order_id varchar(255) NULL,
	nium_invoice_number varchar(255) NULL,
	date_of_departure date NULL,
	incident_completion_date date NULL,
	partner_hashed_api_key varchar(255) NULL,
	partner_hashed_key varchar(255) NULL,
	serial_number serial4 NOT NULL,
	created_by uuid NOT NULL,
	created_at timestamptz DEFAULT (now() AT TIME ZONE 'UTC'::text) NULL,
	updated_by uuid NOT NULL,
	updated_at timestamptz DEFAULT (now() AT TIME ZONE 'UTC'::text) NULL,
	transaction_type uuid NULL,
	CONSTRAINT fx_orders_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT fx_orders_partner_order_id_key UNIQUE (partner_order_id),
	CONSTRAINT fx_orders_pkey PRIMARY KEY (id)
);


create TABLE fx_transaction_purpose_map (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_type_id UUID NOT NULL REFERENCES transaction_type(id) ON DELETE CASCADE,
  purpose_id UUID NOT NULL REFERENCES fx_purposes(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now(),
  created_by UUID,
  updated_by UUID
);

CREATE TABLE fx_transaction_purpose_document_map (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_purpose_map_id UUID NOT NULL REFERENCES fx_transaction_purpose_map(id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES fx_documents(id) ON DELETE CASCADE,
  is_mandatory BOOLEAN DEFAULT true,
  is_back_required BOOLEAN DEFAULT false,
  created_by UUID,
  created_at TIMESTAMP DEFAULT now(),
  updated_by UUID,
  updated_at TIMESTAMP DEFAULT now()
);


ALTER TABLE fx_orders
ADD COLUMN paid_by VARCHAR(50)
CHECK (paid_by IN ('self', 'father', 'mother', 'brother', 'sister'));

DROP TABLE public.esigns ;

CREATE TABLE public.esigns (
    id UUID PRIMARY KEY NOT NULL DEFAULT public.gen_random_uuid(),
    hashed_key UUID NOT NULL UNIQUE DEFAULT public.gen_random_uuid(),
    partner_order_id VARCHAR(255) NOT NULL,
    order_id UUID NOT NULL REFERENCES fx_orders(id),
    attempt_number integer NOT NULL,
    task_id VARCHAR(255) NOT NULL,
    group_id VARCHAR(255) NOT NULL,
    esign_file_details jsonb NOT NULL,
    esign_stamp_details jsonb NOT NULL,
    esign_invitees jsonb NOT NULL,
    esign_details jsonb,
    esign_doc_id VARCHAR(255),
    status VARCHAR(255),
    request_id VARCHAR(255),
    completed_at DATE,
    esign_expiry DATE,
    active BOOLEAN DEFAULT false NOT NULL,
    expired BOOLEAN DEFAULT false NOT NULL,
    rejected BOOLEAN DEFAULT false NOT NULL,
    result jsonb,
    esigners jsonb,
    file_details jsonb,
    request_details jsonb,
    esign_irn VARCHAR(255),
    esign_folder VARCHAR(255),
    esign_type VARCHAR(255),
    esign_url VARCHAR(255),
    esigner_email VARCHAR(255),
    esigner_phone VARCHAR(255),
    is_signed BOOLEAN DEFAULT false NOT NULL,
    type VARCHAR(255),
    created_by UUID  NOT NULL,
    created_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC'),
    updated_by UUID  NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC')
);


ALTER TABLE public.fx_orders
ADD CONSTRAINT fx_orders_id_pk PRIMARY KEY (id);

DROP TABLE public.vkycs; 

CREATE TABLE public.vkycs(
    id UUID PRIMARY KEY NOT NULL DEFAULT public.gen_random_uuid(),
    hashed_key UUID NOT NULL UNIQUE DEFAULT public.gen_random_uuid(),
    partner_order_id VARCHAR(255) NOT NULL,
    order_id UUID NOT NULL REFERENCES fx_orders(id),
    attempt_number integer NOT NULL,
    reference_id VARCHAR(255),
    profile_id VARCHAR(255) NOT NULL,
    v_kyc_link VARCHAR(255) NOT NULL,
    v_kyc_link_expires DATE,
    v_kyc_link_status VARCHAR(255) NOT NULL,
    v_kyc_comments TEXT,
    v_kyc_doc_completion_date DATE,
    device_info jsonb,
    profile_data jsonb,
    performed_by jsonb,
    resources_documents jsonb,
    resources_images jsonb,
    resources_videos jsonb,
    resources_text jsonb,
    location_info jsonb,
    first_name VARCHAR(255),
    reviewer_action TEXT,
    tasks jsonb,
    status VARCHAR(255),
    status_description jsonb,
    status_detail TEXT,
    resources_documents_files jsonb DEFAULT '[]'::jsonb,
    resources_images_files jsonb DEFAULT '[]'::jsonb,
    resources_videos_files jsonb DEFAULT '[]'::jsonb,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC'),
    updated_by UUID NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC')
);

ALTER TABLE public.fx_documents
ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE;


-- ===================== fx_purpose Logs =====================
DROP TABLE IF EXISTS public.fx_purposes_log;
CREATE TABLE public.fx_purposes_log (
  log_id BIGINT PRIMARY KEY,
  dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
  log_timestamp TIMESTAMPTZ,
  LIKE public.fx_purposes INCLUDING ALL
);
ALTER TABLE public.fx_purposes_log OWNER TO postgres;

DROP SEQUENCE IF EXISTS public.fx_purposes_log_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.fx_purposes_log_id_seq START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;
ALTER SEQUENCE public.fx_purposes_log_id_seq OWNER TO postgres;

DROP TRIGGER IF EXISTS instarem_audit ON public.fx_purposes;
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE ON public.fx_purposes
FOR EACH ROW
EXECUTE FUNCTION public.instarem_audit('public.fx_purposes_log_id_seq');

-- ===================== fx_documents Logs =====================
DROP TABLE IF EXISTS public.fx_documents_log;
CREATE TABLE public.fx_documents_log (
  log_id BIGINT PRIMARY KEY,
  dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
  log_timestamp TIMESTAMPTZ,
  LIKE public.fx_documents INCLUDING ALL
);
ALTER TABLE public.fx_documents_log OWNER TO postgres;

DROP SEQUENCE IF EXISTS public.fx_documents_log_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.fx_documents_log_id_seq START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;
ALTER SEQUENCE public.fx_documents_log_id_seq OWNER TO postgres;

DROP TRIGGER IF EXISTS instarem_audit ON public.fx_documents;
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE ON public.fx_documents
FOR EACH ROW
EXECUTE FUNCTION public.instarem_audit('public.fx_documents_log_id_seq');

-- ===================== fx_purpose_documents Logs =====================
DROP TABLE IF EXISTS public.fx_purpose_documents_log;
CREATE TABLE public.fx_purpose_documents_log (
  log_id BIGINT PRIMARY KEY,
  dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
  log_timestamp TIMESTAMPTZ,
  LIKE public.fx_purpose_documents INCLUDING ALL
);
ALTER TABLE public.fx_purpose_documents_log OWNER TO postgres;

DROP SEQUENCE IF EXISTS public.fx_purpose_documents_log_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.fx_purpose_documents_log_id_seq START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;
ALTER SEQUENCE public.fx_purpose_documents_log_id_seq OWNER TO postgres;

DROP TRIGGER IF EXISTS instarem_audit ON public.fx_purpose_documents;
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE ON public.fx_purpose_documents
FOR EACH ROW
EXECUTE FUNCTION public.instarem_audit('public.fx_purpose_documents_log_id_seq');

-- ===================== fx_orders Logs =====================
DROP TABLE IF EXISTS public.fx_orders_log;
CREATE TABLE public.fx_orders_log (
  log_id BIGINT PRIMARY KEY,
  dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
  log_timestamp TIMESTAMPTZ,
  LIKE public.fx_orders INCLUDING ALL
);
ALTER TABLE public.fx_orders_log OWNER TO postgres;

DROP SEQUENCE IF EXISTS public.fx_orders_log_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.fx_orders_log_id_seq START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;
ALTER SEQUENCE public.fx_orders_log_id_seq OWNER TO postgres;

DROP TRIGGER IF EXISTS instarem_audit ON public.fx_orders;
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE ON public.fx_orders
FOR EACH ROW
EXECUTE FUNCTION public.instarem_audit('public.fx_orders_log_id_seq');

-- ===================== fx_transaction_purpose_map Logs =====================
DROP TABLE IF EXISTS public.fx_transaction_purpose_map_log;
CREATE TABLE public.fx_transaction_purpose_map_log (
  log_id BIGINT PRIMARY KEY,
  dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
  log_timestamp TIMESTAMPTZ,
  LIKE public.fx_transaction_purpose_map INCLUDING ALL
);
ALTER TABLE public.fx_transaction_purpose_map_log OWNER TO postgres;

DROP SEQUENCE IF EXISTS public.fx_transaction_purpose_map_log_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.fx_transaction_purpose_map_log_id_seq START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;
ALTER SEQUENCE public.fx_transaction_purpose_map_log_id_seq OWNER TO postgres;

DROP TRIGGER IF EXISTS instarem_audit ON public.fx_transaction_purpose_map;
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE ON public.fx_transaction_purpose_map
FOR EACH ROW
EXECUTE FUNCTION public.instarem_audit('public.fx_transaction_purpose_map_log_id_seq');

-- ===================== fx_transaction_purpose_document_map Logs =====================
DROP TABLE IF EXISTS public.fx_transaction_purpose_document_map_log;
CREATE TABLE public.fx_transaction_purpose_document_map_log (
  log_id BIGINT PRIMARY KEY,
  dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
  log_timestamp TIMESTAMPTZ,
  LIKE public.fx_transaction_purpose_document_map INCLUDING ALL
);
ALTER TABLE public.fx_transaction_purpose_document_map_log OWNER TO postgres;

DROP SEQUENCE IF EXISTS public.fx_transaction_purpose_document_map_log_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.fx_transaction_purpose_document_map_log_id_seq START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;
ALTER SEQUENCE public.fx_transaction_purpose_document_map_log_id_seq OWNER TO postgres;

DROP TRIGGER IF EXISTS instarem_audit ON public.fx_transaction_purpose_document_map;
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE ON public.fx_transaction_purpose_document_map
FOR EACH ROW
EXECUTE FUNCTION public.instarem_audit('public.fx_transaction_purpose_document_map_log_id_seq');

-- ===================== esigns Logs =====================
DROP TABLE IF EXISTS public.esigns_log;
CREATE TABLE public.esigns_log (
  log_id BIGINT PRIMARY KEY,
  dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
  log_timestamp TIMESTAMPTZ,
  LIKE public.esigns INCLUDING ALL
);
ALTER TABLE public.esigns_log OWNER TO postgres;

DROP SEQUENCE IF EXISTS public.esigns_log_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.esigns_log_id_seq START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;
ALTER SEQUENCE public.esigns_log_id_seq OWNER TO postgres;

DROP TRIGGER IF EXISTS instarem_audit ON public.esigns;
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE ON public.esigns
FOR EACH ROW
EXECUTE FUNCTION public.instarem_audit('public.esigns_log_id_seq');

-- ===================== vkycs Logs =====================
DROP TABLE IF EXISTS public.vkycs_log;
CREATE TABLE public.vkycs_log (
  log_id BIGINT PRIMARY KEY,
  dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
  log_timestamp TIMESTAMPTZ,
  LIKE public.vkycs INCLUDING ALL
);
ALTER TABLE public.vkycs_log OWNER TO postgres;

DROP SEQUENCE IF EXISTS public.vkycs_log_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.vkycs_log_id_seq START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;
ALTER SEQUENCE public.vkycs_log_id_seq OWNER TO postgres;

DROP TRIGGER IF EXISTS instarem_audit ON public.vkycs;
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE ON public.vkycs
FOR EACH ROW
EXECUTE FUNCTION public.instarem_audit('public.vkycs_log_id_seq');
