-- ++++++++++++++++++++++++++++++++++

CREATE OR REPLACE FUNCTION public.create_partitions(start_date date, end_date date, tbl_name text)
 RETURNS SETOF record
 LANGUAGE plpgsql
AS $function$
DECLARE
  current_dt date;
  start_of_month date;
  end_of_month date;
  partition_name text;
  partition_query text;
BEGIN
  current_dt := start_date;
  WHILE current_dt <= end_date LOOP
    start_of_month := DATE_TRUNC('month', current_dt);
    end_of_month := (DATE_TRUNC('month', current_dt) + INTERVAL '1 month');
	partition_name := REPLACE(LEFT(CAST(current_dt AS TEXT),-3),'-','_');
	partition_query := 'CREATE TABLE IF NOT EXISTS '|| tbl_name ||'_'||partition_name|| ' PARTITION OF '||tbl_name ||' FOR VALUES FROM ('''||start_of_month||''') TO ('''||end_of_month||''');';
	EXECUTE partition_query;

    RETURN NEXT (start_of_month, end_of_month,partition_query);
    current_dt := current_dt + INTERVAL '1 month';
  END LOOP;
  RETURN;
END;
$function$
;

---+++++++++++++++++++++++++++++++++++++++++++++++++
create or replace
function public.instarem_audit() returns trigger language plpgsql as $function$ declare begin if (TG_OP = 'UPDATE') then execute format('INSERT INTO %I.%I SELECT $1,''U'',now() AT TIME ZONE ''UTC'' , $2.*' ,
TG_TABLE_SCHEMA,
TG_TABLE_NAME || '_log')
	using nextval(TG_ARGV[0] :: regclass),
new;

elsif (TG_OP = 'INSERT') then execute format('INSERT INTO %I.%I SELECT $1,''I'',now() AT TIME ZONE ''UTC'' , $2.*' ,
TG_TABLE_SCHEMA,
TG_TABLE_NAME || '_log')
	using nextval(TG_ARGV[0] :: regclass),
new;

elseif (TG_OP = 'DELETE') then execute format('INSERT INTO %I.%I SELECT $1,''D'',now() AT TIME ZONE ''UTC'' , $2.*' ,
TG_TABLE_SCHEMA,
TG_TABLE_NAME || '_log')
	using nextval(TG_ARGV[0] :: regclass),
old;
end if;

return NULL;
end;

$function$ ;

---+++++++++++++++++++++++++++++++++++++++++++++++++

CREATE OR REPLACE FUNCTION public.last_updated()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = now() AT TIME ZONE 'UTC';
    RETURN NEW;
END $function$
;
---+++++++++++++++++++++++++++++++++++++++++++++++++

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

---+++++++++++++++++++++++++++++++++++++++++++++++++



create sequence if NOT exists public.bank_account_log_id_seq
start with
1 increment by 1 no minvalue no maxvalue cache 1;

ALTER SEQUENCE public.bank_account_log_id_seq OWNER TO app_forex_agent_portal_admin;



CREATE TABLE public.bank_accounts_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	account_holder_name varchar(255) NULL,
	account_number varchar(255) NULL,
	bank_name varchar(255) NULL,
	bank_branch varchar(255) NULL,
	ifsc_code varchar(255) NULL,
	is_beneficiary bool NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT bank_accounts_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT bank_accounts_log_pkey PRIMARY KEY (log_id)
);


ALTER TABLE public.bank_accounts_log OWNER TO app_forex_agent_portal_admin;


CREATE TABLE public.bank_accounts (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	account_holder_name varchar(255) NOT NULL,
	account_number varchar(255) NOT NULL,
	bank_name varchar(255) NOT NULL,
	bank_branch varchar(255) NOT NULL,
	ifsc_code varchar(255) NOT NULL,
	is_beneficiary bool NULL DEFAULT false,
	created_by uuid NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT bank_accounts_account_number_key UNIQUE (account_number),
	CONSTRAINT bank_accounts_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT bank_accounts_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.bank_accounts for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.bank_accounts for each row execute function instarem_audit('public.bank_account_log_id_seq');

-- Permissions

ALTER TABLE public.bank_accounts OWNER TO app_forex_agent_portal_admin;



-----=================================branch======================================================


CREATE SEQUENCE public.branch_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.branch_log_id_seq OWNER TO app_forex_agent_portal_admin;

CREATE TABLE public.branches_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	"name" varchar(255) NULL,
	"location" varchar(255) NULL,
	city varchar(255) NULL,
	state varchar(255) NULL,
	business_type varchar NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT branches_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT branches_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.branches_log OWNER TO app_forex_agent_portal_admin;



CREATE TABLE public.branches (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	"name" varchar(255) NOT NULL,
	"location" varchar(255) NOT NULL,
	city varchar(255) NOT NULL,
	state varchar(255) NOT NULL,
	business_type enum_branches_business_type NOT NULL,
	created_by uuid NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT branches_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT branches_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.branches for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.branches for each row execute function instarem_audit('public.branch_log_id_seq');

-- Permissions

ALTER TABLE public.branches OWNER TO app_forex_agent_portal_admin;


-----==================================document_master=====================================================

CREATE SEQUENCE public.document_master_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.document_master_log_id_seq OWNER TO app_forex_agent_portal_admin

CREATE TABLE public.document_master_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	document_type varchar(255) NULL,
	purpose_id uuid NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT document_master_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT document_master_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.document_master_log OWNER TO app_forex_agent_portal_admin;

CREATE TABLE public.document_master (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	document_type varchar(255) NOT NULL,
	purpose_id uuid NULL,
	created_by uuid NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT document_master_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT document_master_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.document_master for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.document_master for each row execute function instarem_audit('public.document_master_log_id_seq');

-- Permissions

ALTER TABLE public.document_master OWNER TO app_forex_agent_portal_admin;

-- public.document_master foreign keys

ALTER TABLE public.document_master ADD CONSTRAINT document_master_purpose_id_fkey FOREIGN KEY (purpose_id) REFERENCES public.purposes(id);


-----=================================document_requirements======================================================

CREATE SEQUENCE public.document_requirements_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.document_requirements_log_id_seq OWNER TO app_forex_agent_portal_admin;

CREATE TABLE public.document_requirements_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamp NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	document_type varchar(255) NULL,
	is_required bool NULL,
	created_by uuid NOT NULL,
	created_at timestamptz NULL,
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL,
	CONSTRAINT document_requirements_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT document_requirements_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.document_requirements_log OWNER TO app_forex_agent_portal_admin;



CREATE TABLE public.document_requirements (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	document_type varchar(255) NOT NULL,
	is_required bool NULL DEFAULT true,
	created_by uuid NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT document_requirements_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT document_requirements_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.document_requirements for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.document_requirements for each row execute function instarem_audit('public.document_requirements_log_id_seq');

-- Permissions

ALTER TABLE public.document_requirements OWNER TO app_forex_agent_portal_admin;

-----==================================document_type=====================================================


CREATE SEQUENCE if NOT exists public.document_type_log_id_seq
start with
1 increment by 1 no minvalue no maxvalue cache 1;

ALTER SEQUENCE public.document_type_log_id_seq
OWNER TO app_forex_agent_portal_admin;


CREATE TABLE public.document_type_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	"name" varchar(255) NULL,
	is_active bool NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT document_type_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT document_type_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.document_type_log OWNER TO app_forex_agent_portal_admin;


CREATE TABLE public.document_type (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	"name" varchar(255) NOT NULL,
	is_active bool NOT NULL DEFAULT true,
	created_by uuid NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT document_type_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT document_type_name_key UNIQUE (name),
	CONSTRAINT document_type_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.document_type for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.document_type for each row execute function instarem_audit('public.document_type_log_id_seq');

-- Permissions

ALTER TABLE public.document_type OWNER TO app_forex_agent_portal_admin;


-----==================================documents=====================================================

CREATE SEQUENCE public.documents_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.documents_log_id_seq OWNER TO app_forex_agent_porta


CREATE TABLE public.documents_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	entity_id uuid NULL,
	entity_type varchar NULL,
	purpose_id uuid NULL,
	document_type_id uuid NULL,
	document_name varchar(255) NULL,
	document_url json NULL,
	status varchar NULL,
	document_expiry date NULL,
	is_doc_front_image bool NULL,
	is_doc_back_image bool NULL,
	is_uploaded bool NULL,
	is_customer bool NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT documents_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'U'::bpchar, 'D'::bpchar]))),
	CONSTRAINT documents_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.documents_log OWNER TO app_forex_agent_portal_admin;



CREATE TABLE public.documents (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	entity_id uuid NULL,
	entity_type enum_documents_entity_type NOT NULL,
	purpose_id uuid NULL,
	document_type_id uuid NULL,
	document_name varchar(255) NOT NULL,
	document_url json NOT NULL,
	status enum_documents_status NULL DEFAULT 'pending'::enum_documents_status,
	document_expiry date NULL,
	is_doc_front_image bool NULL DEFAULT false,
	is_doc_back_image bool NULL DEFAULT false,
	is_uploaded bool NULL DEFAULT false,
	is_customer bool NULL DEFAULT false,
	created_by uuid NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT documents_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT documents_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.documents for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.documents for each row execute function instarem_audit('public.documents_log_id_seq');

-- Permissions

ALTER TABLE public.documents OWNER TO app_forex_agent_portal_admin;


-- public.documents foreign keys

ALTER TABLE public.documents ADD CONSTRAINT documents_document_type_id_fkey FOREIGN KEY (document_type_id) REFERENCES public.document_type(id);
ALTER TABLE public.documents ADD CONSTRAINT documents_purpose_id_fkey FOREIGN KEY (purpose_id) REFERENCES public.purposes(id);


-----=====================================esign==================================================


CREATE SEQUENCE public.esign_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.esign_log_id_seq OWNER TO app_forex_agent_portal_admin;


CREATE TABLE public.esigns_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	partner_order_id varchar(255) NULL,
	order_id uuid NULL,
	attempt_number int4 NULL,
	task_id varchar(255) NULL,
	group_id varchar(255) NULL,
	esign_file_details jsonb NULL,
	esign_stamp_details jsonb NULL,
	esign_invitees jsonb NULL,
	esign_details jsonb NULL,
	esign_doc_id varchar(255) NULL,
	status varchar(255) NULL,
	request_id varchar(255) NULL,
	completed_at date NULL,
	esign_expiry date NULL,
	active bool NULL,
	expired bool NULL,
	rejected bool NULL,
	"result" jsonb NULL,
	esigners jsonb NULL,
	file_details jsonb NULL,
	request_details jsonb NULL,
	esign_irn varchar(255) NULL,
	esign_folder varchar(255) NULL,
	esign_type varchar(255) NULL,
	esign_url varchar(255) NULL,
	esigner_email varchar(255) NULL,
	esigner_phone varchar(255) NULL,
	is_signed bool NULL,
	"type" varchar(255) NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT esigns_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT esigns_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.esigns_log OWNER TO app_forex_agent_portal_admin;


CREATE TABLE public.esigns (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	partner_order_id varchar(255) NOT NULL,
	order_id uuid NOT NULL,
	attempt_number int4 NOT NULL,
	task_id varchar(255) NOT NULL,
	group_id varchar(255) NOT NULL,
	esign_file_details jsonb NOT NULL,
	esign_stamp_details jsonb NOT NULL,
	esign_invitees jsonb NOT NULL,
	esign_details jsonb NULL,
	esign_doc_id varchar(255) NULL,
	status varchar(255) NULL,
	request_id varchar(255) NULL,
	completed_at date NULL,
	esign_expiry date NULL,
	active bool NOT NULL DEFAULT false,
	expired bool NOT NULL DEFAULT false,
	rejected bool NOT NULL DEFAULT false,
	"result" jsonb NULL,
	esigners jsonb NULL,
	file_details jsonb NULL,
	request_details jsonb NULL,
	esign_irn varchar(255) NULL,
	esign_folder varchar(255) NULL,
	esign_type varchar(255) NULL,
	esign_url varchar(255) NULL,
	esigner_email varchar(255) NULL,
	esigner_phone varchar(255) NULL,
	is_signed bool NOT NULL DEFAULT false,
	"type" varchar(255) NULL,
	created_by uuid NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT esigns_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT esigns_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.esigns for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.esigns for each row execute function instarem_audit('public.esign_log_id_seq');

-- Permissions

ALTER TABLE public.esigns OWNER TO app_forex_agent_portal_admin;


-- public.esigns foreign keys

ALTER TABLE public.esigns ADD CONSTRAINT esigns_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id);

-----======================================order=================================================


CREATE SEQUENCE public.order_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.order_log_id_seq OWNER TO app_forex_agent_portal_admin;


CREATE TABLE public.orders_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	partner_id varchar(255) NULL,
	partner_order_id varchar(255) NULL,
	is_esign_required bool NULL,
	is_v_kyc_required bool NULL,
	customer_name varchar(255) NULL,
	customer_email varchar(255) NULL,
	customer_phone varchar(255) NULL,
	customer_pan varchar(255) NULL,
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
	is_esign_regenerated bool NULL,
	is_esign_regenerated_details jsonb NULL,
	is_video_kyc_link_regenerated bool NULL,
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
	serial_number int4 NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	transaction_type uuid NULL,
	purpose_type uuid NULL,
	CONSTRAINT orders_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'U'::bpchar, 'D'::bpchar]))),
	CONSTRAINT orders_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.orders_log OWNER TO app_forex_agent_portal_admin;

CREATE TABLE public.orders (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	partner_id varchar(255) NOT NULL,
	partner_order_id varchar(255) NOT NULL,
	is_esign_required bool NOT NULL DEFAULT false,
	is_v_kyc_required bool NOT NULL DEFAULT false,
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
	is_esign_regenerated bool NULL DEFAULT false,
	is_esign_regenerated_details jsonb NULL,
	is_video_kyc_link_regenerated bool NULL DEFAULT false,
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
	serial_number serial NOT NULL,
	created_by uuid NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	transaction_type uuid NULL,
	purpose_type uuid NULL,
	CONSTRAINT orders_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT orders_partner_order_id_key UNIQUE (partner_order_id),
	CONSTRAINT orders_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.orders for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.orders for each row execute function instarem_audit('public.order_log_id_seq');

-- Permissions

ALTER TABLE public.orders OWNER TO app_forex_agent_portal_admin;

-- public.orders foreign keys

ALTER TABLE public.orders ADD CONSTRAINT orders_checker_id_fkey FOREIGN KEY (checker_id) REFERENCES public.users(id);

-----===================================partner_configurations====================================================

CREATE SEQUENCE public.partner_configurations_log_id_seq
	  AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.partner_configurations_log_id_seq OWNER TO app_forex_agent_portal_admin;


CREATE TABLE public.partner_configurations_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	partner_id uuid NULL,
	pem_s3_key varchar(255) NULL,
	webhook_url varchar(255) NULL,
	created_at timestamptz NULL,
	updated_at timestamptz NULL,
	api_key uuid NULL,
	partner_name varchar(255) NULL,
	is_active bool NULL DEFAULT true,
	CONSTRAINT partner_configurations_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT partner_configurations_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.partner_configurations_log OWNER TO app_forex_agent_portal_admin;


CREATE TABLE public.partner_configurations (
	id uuid NOT NULL DEFAULT gen_random_uuid(),
	partner_id uuid NOT NULL,
	pem_s3_key varchar(255) NOT NULL,
	webhook_url varchar(255) NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	api_key uuid NULL,
	partner_name varchar(255) NULL,
	is_active bool NULL DEFAULT true,
	CONSTRAINT partner_configurations_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.partner_configurations for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.partner_configurations for each row execute function instarem_audit('public.partner_configurations_log_id_seq');

-- Permissions

ALTER TABLE public.partner_configurations OWNER TO app_forex_agent_portal_admin;


-----=======================================partner_products================================================


CREATE SEQUENCE public.partner_products_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.partner_products_log_id_seq OWNER TO app_forex_agent_portal_admin;


CREATE TABLE public.partner_products_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	partner_id uuid NULL,
	product_id uuid NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT partner_products_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT partner_products_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.partner_products_log OWNER TO app_forex_agent_portal_admin;


CREATE TABLE public.partner_products (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	partner_id uuid NULL,
	product_id uuid NULL,
	created_by uuid NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT partner_products_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT partner_products_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.partner_products for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.partner_products for each row execute function instarem_audit('public.partner_products_log_id_seq');

-- Permissions

ALTER TABLE public.partner_products OWNER TO app_forex_agent_portal_admin;
GRANT ALL ON TABLE public.partner_products TO app_forex_agent_portal_admin;
GRANT SELECT ON TABLE public.partner_products TO nium_forex_agent_portal_read_role;


-- public.partner_products foreign keys

ALTER TABLE public.partner_products ADD CONSTRAINT partner_products_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.partners(id);
ALTER TABLE public.partner_products ADD CONSTRAINT partner_products_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id);

-----=====================================partner==================================================


CREATE SEQUENCE public.partner_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.partner_log_id_seq OWNER TO app_forex_agent_portal_admin;

CREATE TABLE public.partners_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	role_id uuid NULL,
	email varchar(255) NULL,
	first_name varchar(255) NULL,
	last_name varchar(255) NULL,
	"password" varchar(255) NULL,
	api_key varchar(255) NULL,
	is_active bool NULL,
	business_type varchar(255) NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT partners_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT partners_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.partners_log OWNER TO app_forex_agent_portal_admin;

CREATE TABLE public.partners (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	role_id uuid NOT NULL,
	email varchar(255) NOT NULL,
	first_name varchar(255) NOT NULL,
	last_name varchar(255) NOT NULL,
	"password" varchar(255) NOT NULL,
	api_key varchar(255) NOT NULL,
	is_active bool NULL DEFAULT true,
	business_type varchar(255) NOT NULL,
	created_by uuid NOT NULL,
	created_at timestamptz NOT NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NOT NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT partners_api_key_key UNIQUE (api_key),
	CONSTRAINT partners_email_key UNIQUE (email),
	CONSTRAINT partners_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT partners_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.partners for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.partners for each row execute function instarem_audit('public.partner_log_id_seq');

-- Permissions

ALTER TABLE public.partners OWNER TO app_forex_agent_portal_admin;



-- public.partners foreign keys

ALTER TABLE public.partners ADD CONSTRAINT partners_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id);


-----========================================products===============================================


CREATE SEQUENCE public.products_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.products_log_id_seq OWNER TO app_forex_agent_portal_admin;



CREATE TABLE public.products_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	"name" varchar(255) NULL,
	description text NULL,
	is_active bool NULL,
	hashed_key uuid NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT products_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'U'::bpchar, 'D'::bpchar]))),
	CONSTRAINT products_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.products_log OWNER TO app_forex_agent_portal_admin;


CREATE TABLE public.products (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	"name" varchar(255) NOT NULL,
	description text NULL,
	is_active bool NULL DEFAULT true,
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	created_by uuid NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT products_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT products_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.products for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.products for each row execute function instarem_audit('public.products_log_id_seq');

-- Permissions

ALTER TABLE public.products OWNER TO app_forex_agent_portal_admin;


-----====================================purposes===================================================


CREATE SEQUENCE public.purposes_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.purposes_log_id_seq OWNER TO app_forex_agent_portal_admin



CREATE TABLE public.purposes_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	purpose_name varchar(255) NULL,
	is_active bool NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT purposes_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT purposes_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.purposes_log OWNER TO app_forex_agent_portal_admin;




CREATE TABLE public.purposes (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	purpose_name varchar(255) NOT NULL,
	is_active bool NOT NULL DEFAULT true,
	created_by uuid NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT purposes_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT purposes_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.purposes for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.purposes for each row execute function instarem_audit('public.purposes_log_id_seq');

-- Permissions

ALTER TABLE public.purposes OWNER TO app_forex_agent_portal_admin;


-----==================================role=====================================================


CREATE SEQUENCE public.role_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.role_log_id_seq OWNER TO app_forex_agent_portal_admin;



CREATE TABLE public.roles_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	"name" varchar NULL,
	status bool NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT roles_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT roles_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.roles_log OWNER TO app_forex_agent_portal_admin;


CREATE TABLE public.roles (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	"name" enum_roles_name NOT NULL,
	status bool NULL DEFAULT true,
	created_by uuid NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT roles_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT roles_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.roles for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.roles for each row execute function instarem_audit('public.role_log_id_seq');

-- Permissions

ALTER TABLE public.roles OWNER TO app_forex_agent_portal_admin;


-----=======================================================================================




CREATE TABLE public.third_party_api_logs (
	id bigserial NOT NULL,
	document_id varchar(100) NULL,
	order_id varchar(100) NULL,
	profile_id varchar(100) NULL,
	api_name varchar(100) NOT NULL,
	request_url text NULL,
	request_method varchar(10) NULL,
	request_body text NULL,
	request_headers text NULL,
	response_status int4 NULL,
	response_body text NULL,
	response_headers text NULL,
	error_message text NULL,
	duration_ms int4 NULL,
	created_at timestamptz NOT NULL,
	metadata jsonb NULL,
	updated_at timestamptz NULL,
	CONSTRAINT third_party_api_logs_pkey PRIMARY KEY (id, created_at)
)
PARTITION BY RANGE (created_at);

-- Permissions

ALTER TABLE public.third_party_api_logs OWNER TO app_forex_agent_portal_admin;



-----================================transaction_type=======================================================


CREATE SEQUENCE public.transaction_type_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.transaction_type_log_id_seq OWNER TO app_forex_agent_portal_admin;


CREATE TABLE public.transaction_type_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	"name" varchar(255) NULL,
	is_active bool NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT transaction_type_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT transaction_type_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.transaction_type_log OWNER TO app_forex_agent_portal_admin;



CREATE TABLE public.transaction_type (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	"name" varchar(255) NOT NULL,
	is_active bool NOT NULL DEFAULT true,
	created_by uuid NOT NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NOT NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT transaction_type_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT transaction_type_name_key UNIQUE (name),
	CONSTRAINT transaction_type_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.transaction_type for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.transaction_type for each row execute function instarem_audit('public.transaction_type_log_id_seq');

-- Permissions

ALTER TABLE public.transaction_type OWNER TO app_forex_agent_portal_admin;


-----=====================================users==================================================


CREATE SEQUENCE public.users_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.users_log_id_seq OWNER TO app_forex_agent_portal_admin;




CREATE TABLE public.users_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	email varchar(255) NULL,
	"password" varchar(255) NULL,
	hashed_key uuid NULL,
	role_id uuid NULL,
	branch_id uuid NULL,
	bank_account_id uuid NULL,
	is_active bool NULL,
	business_type varchar(255) NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT users_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT users_log_pkey PRIMARY KEY (log_id)
);

-- Permissions

ALTER TABLE public.users_log OWNER TO app_forex_agent_portal_admin;



CREATE TABLE public.users (
	id uuid NOT NULL DEFAULT public.gen_random_uuid(),
	email varchar(255) NOT NULL,
	"password" varchar(255) NOT NULL,
	hashed_key uuid NOT NULL DEFAULT public.gen_random_uuid(),
	role_id uuid NULL,
	branch_id uuid NULL,
	bank_account_id uuid NULL,
	is_active bool NOT NULL,
	business_type varchar(255) NOT NULL,
	created_by uuid NULL,
	created_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	updated_by uuid NULL,
	updated_at timestamptz NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
	CONSTRAINT users_email_key UNIQUE (email),
	CONSTRAINT users_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT users_pkey PRIMARY KEY (id)
);

-- Table Triggers

create trigger last_updated before
update
    on
    public.users for each row execute function last_updated();
create trigger instarem_audit after
insert
    or
delete
    or
update
    on
    public.users for each row execute function instarem_audit('public.users_log_id_seq');

-- Permissions

ALTER TABLE public.users OWNER TO app_forex_agent_portal_admin;

-- public.users foreign keys

ALTER TABLE public.users ADD CONSTRAINT users_bank_account_id_fkey FOREIGN KEY (bank_account_id) REFERENCES public.bank_accounts(id);
ALTER TABLE public.users ADD CONSTRAINT users_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);
ALTER TABLE public.users ADD CONSTRAINT users_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id);


-----==================================fx_purpose=====================================================

CREATE SEQUENCE IF NOT EXISTS public.fx_purpose_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.fx_purpose_log_id_seq OWNER TO app_forex_agent_portal_admin;

CREATE TABLE public.fx_purposes_log (
    log_id BIGINT PRIMARY KEY,
    dml_action CHAR(1) NOT NULL CHECK (dml_action IN ('I', 'D', 'U')),
    log_timestamp TIMESTAMPTZ,
    id UUID,
    hashed_key UUID,
	purpose_name varchar,
	purpose_code varchar,
    is_active BOOLEAN,
    created_by UUID,
    created_at TIMESTAMPTZ,
    updated_by UUID,
    updated_at TIMESTAMPTZ
);

ALTER TABLE public.fx_purposes_log OWNER TO app_forex_agent_portal_admin;

-- Create main fx_purpose table
CREATE TABLE public.fx_purposes (
	id uuid DEFAULT gen_random_uuid() NOT NULL,
	hashed_key uuid DEFAULT gen_random_uuid() NULL,
	purpose_name varchar NOT NULL,
	purpose_code varchar NOT NULL,
	is_active bool DEFAULT true NULL,
	created_by uuid NULL,
	created_at timestamp DEFAULT now() NULL,
	updated_by uuid NULL,
	updated_at timestamp DEFAULT now() NULL,
	CONSTRAINT fx_purpose_pkey PRIMARY KEY (id),
	CONSTRAINT fx_purposes_name_code_unique UNIQUE (purpose_name, purpose_code)
);

ALTER TABLE public.fx_purposes OWNER TO app_forex_agent_portal_admin;

CREATE TRIGGER last_updated
BEFORE UPDATE
ON public.fx_purposes
FOR EACH ROW
EXECUTE PROCEDURE public.last_updated();

-- Trigger for audit log
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE
ON public.fx_purposes
FOR EACH ROW
EXECUTE PROCEDURE public.instarem_audit('public.fx_purpose_log_id_seq');

-----====================================fx_documents===================================================

CREATE SEQUENCE IF NOT EXISTS public.fx_documents_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.fx_documents_log_id_seq OWNER TO app_forex_agent_portal_admin;

drop table fx_documents_log

CREATE TABLE public.fx_documents_log (
	log_id int8 NOT NULL,
	dml_action bpchar(1) NOT NULL,
	log_timestamp timestamptz NULL,
	id uuid NULL,
	hashed_key uuid NULL,
	"name" varchar NULL,
	display_name varchar NULL,
    code varchar NULL,
	"type" varchar NULL,
	is_active bool NULL,
	fields_required json NULL,
	description text NULL,
	is_back_required bool NULL,
	is_deleted bool NULL,
	created_by uuid NULL,
	created_at timestamptz NULL,
	updated_by uuid NULL,
	updated_at timestamptz NULL,
	CONSTRAINT fx_documents_log_dml_action_check CHECK ((dml_action = ANY (ARRAY['I'::bpchar, 'D'::bpchar, 'U'::bpchar]))),
	CONSTRAINT fx_documents_log_pkey PRIMARY KEY (log_id)
);

ALTER TABLE public.fx_documents_log OWNER TO app_forex_agent_portal_admin;


drop table fx_documents



CREATE TABLE public.fx_documents (
	id uuid DEFAULT public.gen_random_uuid() NOT NULL,
	hashed_key uuid DEFAULT public.gen_random_uuid() NOT NULL,
	"name" varchar NULL,
	display_name varchar NULL,
	code varchar NULL,
	"type" varchar NULL,
	is_active bool DEFAULT true NULL,
	fields_required json NULL,
	description text NULL,
	is_back_required bool DEFAULT false NULL,
	is_deleted bool DEFAULT false NULL,
	created_by uuid NULL,
	created_at timestamptz DEFAULT (now() AT TIME ZONE 'UTC'::text) NULL,
	updated_by uuid NULL,
	updated_at timestamptz DEFAULT (now() AT TIME ZONE 'UTC'::text) NULL,
	CONSTRAINT fx_documents_display_name_code_unique UNIQUE (display_name, code),
	CONSTRAINT fx_documents_hashed_key_key UNIQUE (hashed_key),
	CONSTRAINT fx_documents_pkey PRIMARY KEY (id)
);

ALTER TABLE public.fx_documents OWNER TO app_forex_agent_portal_admin;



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

-----=====================================fx_purpose_documents==================================================


CREATE SEQUENCE IF NOT EXISTS public.fx_purpose_documents_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.fx_purpose_documents_log_id_seq OWNER TO app_forex_agent_portal_admin;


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

ALTER TABLE public.fx_purpose_documents_log OWNER TO app_forex_agent_portal_admin;

-- Create main fx_purpose_documents table
CREATE TABLE public.fx_purpose_documents (
    id UUID PRIMARY KEY DEFAULT public.gen_random_uuid(),
    purpose_id UUID REFERENCES public.fx_purpose(id) ON DELETE CASCADE,
    document_id UUID REFERENCES public.fx_documents(id) ON DELETE CASCADE,
    is_back_required BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC'),
    updated_at TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'UTC')
);

ALTER TABLE public.fx_purpose_documents OWNER TO app_forex_agent_portal_admin;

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

-----===================================fx_orders====================================================

CREATE SEQUENCE IF NOT EXISTS public.fx_orders_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.fx_orders_log_id_seq OWNER TO app_forex_agent_portal_admin;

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
    paid_by VARCHAR(50),
    created_by UUID,
    created_at TIMESTAMPTZ,
    updated_by UUID,
    updated_at TIMESTAMPTZ,
    transaction_type UUID,
    agent_id UUID
);

ALTER TABLE public.fx_orders_log OWNER TO app_forex_agent_portal_admin;

-- Create main fx_orders table
-- public.fx_orders definition

-- Drop table

-- DROP TABLE public.fx_orders;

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
	paid_by varchar(50) NULL,
	created_by uuid NOT NULL,
	created_at timestamptz DEFAULT (now() AT TIME ZONE 'UTC'::text) NULL,
	updated_by uuid NOT NULL,
	updated_at timestamptz DEFAULT (now() AT TIME ZONE 'UTC'::text) NULL,
	transaction_type uuid NULL,
	agent_id uuid NULL,
	CONSTRAINT fx_orders_paid_by_check1 CHECK (((paid_by)::text = ANY ((ARRAY['self'::character varying, 'father'::character varying, 'mother'::character varying, 'brother'::character varying, 'sister'::character varying])::text[]))),
	CONSTRAINT fx_orders_pkey1 PRIMARY KEY (id)
);

ALTER TABLE public.fx_orders OWNER TO app_forex_agent_portal_admin;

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

-----=================================fx_transaction_purpose_map======================================================

CREATE SEQUENCE IF NOT EXISTS public.fx_transaction_purpose_map_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.fx_transaction_purpose_map_log_id_seq OWNER TO app_forex_agent_portal_admin;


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

ALTER TABLE public.fx_transaction_purpose_map_log OWNER TO app_forex_agent_portal_admin;

-- Create main fx_transaction_purpose_map table
CREATE TABLE public.fx_transaction_purpose_map (
	id uuid DEFAULT gen_random_uuid() NOT NULL,
	transaction_type_id uuid NOT NULL,
	purpose_id uuid NOT NULL,
	created_at timestamp DEFAULT now() NULL,
	updated_at timestamp DEFAULT now() NULL,
	created_by uuid NULL,
	updated_by uuid NULL,
	CONSTRAINT fx_transaction_purpose_map_pkey PRIMARY KEY (id),
	CONSTRAINT fx_transaction_purpose_map_unique UNIQUE (transaction_type_id, purpose_id)
);

ALTER TABLE public.fx_transaction_purpose_map ADD CONSTRAINT fx_transaction_purpose_map_purpose_id_fkey FOREIGN KEY (purpose_id) REFERENCES public.fx_purposes(id);
ALTER TABLE public.fx_transaction_purpose_map ADD CONSTRAINT fx_transaction_purpose_map_transaction_type_id_fkey FOREIGN KEY (transaction_type_id) REFERENCES public.transaction_type(id);


ALTER TABLE public.fx_transaction_purpose_map OWNER TO app_forex_agent_portal_admin;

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


-----====================================fx_transaction_purpose_document_map===================================================


CREATE SEQUENCE IF NOT EXISTS public.fx_transaction_purpose_documents_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.fx_transaction_purpose_documents_log_id_seq OWNER TO app_forex_agent_portal_admin;

CREATE TABLE public.fx_transaction_purpose_documents_log (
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

ALTER TABLE public.fx_transaction_purpose_documents_log OWNER TO app_forex_agent_portal_admin;

-- Create main fx_transaction_purpose_document_map table
CREATE TABLE public.fx_transaction_purpose_documents (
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

ALTER TABLE public.fx_transaction_purpose_documents OWNER TO app_forex_agent_portal_admin;

-- Trigger to update timestamp
CREATE TRIGGER last_updated
BEFORE UPDATE
ON public.fx_transaction_purpose_documents
FOR EACH ROW
EXECUTE PROCEDURE public.last_updated();

-- Trigger for audit log
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE
ON public.fx_transaction_purpose_documents
FOR EACH ROW
EXECUTE PROCEDURE public.instarem_audit('public.fx_transaction_purpose_documents_log_id_seq');

-----====================================esigns===================================================

----=========================

CREATE SEQUENCE IF NOT EXISTS public.esigns_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.esigns_log_id_seq OWNER TO app_forex_agent_portal_admin;

drop table  public.esigns_log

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

ALTER TABLE public.esigns_log OWNER TO app_forex_agent_portal_admin;

-- Create main esigns table

drop table public.esigns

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

ALTER TABLE public.esigns OWNER TO app_forex_agent_portal_admin;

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

-----===================================vkycs====================================================

CREATE SEQUENCE IF NOT EXISTS public.vkycs_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.vkycs_log_id_seq OWNER TO app_forex_agent_portal_admin;

drop table vkycs_log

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

ALTER TABLE public.vkycs_log OWNER TO app_forex_agent_portal_admin;

-- Create main vkycs table

drop table public.vkycs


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

ALTER TABLE public.vkycs OWNER TO app_forex_agent_portal_admin;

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



CREATE TABLE third_party_api_logs (
    id BIGSERIAL,
    document_id VARCHAR(100),
    order_id VARCHAR(100),
    profile_id VARCHAR(100),
    api_name VARCHAR(100) NOT NULL,
    request_url TEXT,
    request_method VARCHAR(10),
    request_body TEXT,
    request_headers TEXT,
    response_status INTEGER,
    response_body TEXT,
    response_headers TEXT,
    error_message TEXT,
    duration_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    metadata JSONB,
    updated_at TIMESTAMP WITH TIME ZONE,
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);


CREATE TABLE public.third_party_api_logs_default PARTITION OF public.third_party_api_logs DEFAULT;

SELECT * FROM insta_payment_checkout.create_partitions('2025-08-18', '2028-12-31','api_loggers') as f(start_date date,end_date date,qr text);




---++===============================================INSERT DATA ===========================================


INSERT INTO public.branches (
	hashed_key,
    name,
    location,
    city,
    state,
    business_type,
    created_by,
    updated_by
) VALUES 
(
    '5f49d102-aa52-47d0-b5ef-40779cf110c3',
    'Bengaluru',
    'Bengaluru',
    'Bengaluru',
    'Karnataka',
    'large_enterprise',
    'a8e9d51e-4060-4eeb-9be6-c4b2a67ed139',
    'a8e9d51e-4060-4eeb-9be6-c4b2a67ed139'
);

INSERT INTO public.bank_accounts (
hashed_key,
    account_holder_name,
    account_number,
    bank_name,
    bank_branch,
    ifsc_code,
    is_beneficiary,
    created_by,
    updated_by
) VALUES 
(
	'070b7b2d-0fb5-4a32-b58f-2382d195e4ce',
    'Mohammed',
    '123456789012',
    'State Bank of India',
    'Bengaluru',
    'SBIN0001234',
    true,
    'a8e9d51e-4060-4eeb-9be6-c4b2a67ed139',
	'a8e9d51e-4060-4eeb-9be6-c4b2a67ed139'
);

   
   INSERT INTO public.roles (name, status, created_by, updated_by)
VALUES
    ('admin', true, '03ec610e-3f2a-44ee-a600-e16636b38c61', '03ec610e-3f2a-44ee-a600-e16636b38c61')
    


INSERT INTO public.users (
    email,
    password,
	hashed_key,
    role_id,
    branch_id,
    bank_account_id,
    is_active,
    business_type,
    created_by,
    updated_by
)
VALUES (
    'admin@dataseedtech.com',
    '$2y$10$YlM3w6xB5QPZITnOGSw2TOmbhx9Neej8DM0rAO/xVaQk99NXK1c1u',  -- Replace with hashed password (admin@123#)
	'a06d45aa-fb91-41b2-b96e-479eb5b2597c',
    (SELECT id FROM public.roles WHERE name = 'admin' LIMIT 1),
    (SELECT id FROM public.branches WHERE name = 'Bengaluru' LIMIT 1),
    (SELECT id FROM public.bank_accounts WHERE account_number = '123456789012' LIMIT 1),
    true,
    'large_enterprise',
	'a8e9d51e-4060-4eeb-9be6-c4b2a67ed139',
	'a8e9d51e-4060-4eeb-9be6-c4b2a67ed139'
);


    INSERT INTO public.roles (name, status, created_by, updated_by)
values ('co-admin', true, (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1), (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1)),
    ('maker', true,(SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1), (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1)),
    ('checker', true, (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1), (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1)),
    ('maker-checker', true, (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1), (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1));
   
   
INSERT INTO public.users (
    email,
    password,
	hashed_key,
    role_id,
    branch_id,
    bank_account_id,
    is_active,
    business_type,
    created_by,
    updated_by
)
VALUES (
    'checker@dataseedtech.com',
    '$2y$10$ewFhzrjmtwkSnzqvhJHKW.Q8yvO9H6a3ZEjZ0AF5UrtI80LV9a8tu',  -- Replace with hashed password (admin@123#)
	'a06d45aa-fb91-41b2-b96e-479eb5b2597c',
    (SELECT id FROM public.roles WHERE name = 'checker' LIMIT 1),
    (SELECT id FROM public.branches WHERE name = 'Bengaluru' LIMIT 1),
    (SELECT id FROM public.bank_accounts WHERE account_number = '123456789012' LIMIT 1),
    true,
    'large_enterprise',
	(SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1),
	(SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1)
);

INSERT INTO public.users (
    email,
    password,
	hashed_key,
    role_id,
    branch_id,
    bank_account_id,
    is_active,
    business_type,
    created_by,
    updated_by
)
VALUES (
    'maker@dataseedtech.com',
    '$2y$10$dUYyU8RC5IvA6MAxfYhgK.VdSDteQZqfOTXmtm8garDmMgqLN0RNC',  -- Replace with hashed password (admin@123#)
	'a06d45aa-fb91-41b2-b96e-479eb5b2597c',
    (SELECT id FROM public.roles WHERE name = 'maker' LIMIT 1),
    (SELECT id FROM public.branches WHERE name = 'Bengaluru' LIMIT 1),
    (SELECT id FROM public.bank_accounts WHERE account_number = '123456789012' LIMIT 1),
    true,
    'large_enterprise',
	(SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1),
	(SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1)
);
------============================
INSERT INTO public.transaction_type (name, is_active, created_by, updated_by)
VALUES
    ('Fresh Card Sale', true, (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1), (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1)),
    ('Card Reload', true, (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1), (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1)),
    ('Remittance', true, (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1), (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1)),
    ('Card - Cashout', true, (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1), (SELECT id FROM public.users WHERE email = 'admin@dataseedtech.com' LIMIT 1));





CREATE SEQUENCE IF NOT EXISTS public.fx_transaction_purpose_document_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.fx_transaction_purpose_document_log_id_seq OWNER TO app_forex_agent_portal;

CREATE TABLE public.fx_transaction_purpose_documents_log (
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

ALTER TABLE public.fx_transaction_purpose_documents_log OWNER TO app_forex_agent_portal;

-- Create main fx_transaction_purpose_document_map table
CREATE TABLE public.fx_transaction_purpose_documents (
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

ALTER TABLE public.fx_transaction_purpose_documents OWNER TO app_forex_agent_portal;

-- Trigger to update timestamp
CREATE TRIGGER last_updated
BEFORE UPDATE
ON public.fx_transaction_purpose_documents
FOR EACH ROW
EXECUTE PROCEDURE public.last_updated();

-- Trigger for audit log
CREATE TRIGGER instarem_audit
AFTER INSERT OR UPDATE OR DELETE
ON public.fx_transaction_purpose_documents
FOR EACH ROW
EXECUTE PROCEDURE public.instarem_audit('public.fx_transaction_purpose_document_log_id_seq');


ALTER TABLE public.fx_orders
ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE;

ALTER TABLE public.fx_orders_log
ADD COLUMN is_deleted BOOLEAN;

ALTER TABLE fx_transaction_purpose_map
ADD CONSTRAINT fx_transaction_purpose_map_unique
UNIQUE (transaction_type_id, purpose_id);


ALTER TABLE public.fx_transaction_purpose_documents
ADD CONSTRAINT fx_transaction_purpose_documents_unique
UNIQUE (transaction_purpose_map_id, document_id);


INSERT INTO public.partner_configurations
(id, partner_id, pem_s3_key, webhook_url, created_at, updated_at, api_key, partner_name, is_active)
VALUES (
  public.gen_random_uuid(),                              
  '5d554783-3e5c-4092-8a51-436ede02e6ea',                                  
  's3Bucket-privatekey-Location',                   
  'https://nium-api.thestorywallcafe.com/webhook/partner001',          
  (now() AT TIME ZONE 'UTC'::text),                       
  (now() AT TIME ZONE 'UTC'::text),                      
  '63538c88-bda3-4b88-b7d9-d79c832affae',                                  
  'Partner BMF',                                          
  true                                                    
);
