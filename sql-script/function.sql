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



CREATE OR REPLACE FUNCTION public.create_yearly_partitions(
  start_date date,
  end_date date,
  tbl_name text
)
RETURNS SETOF record
LANGUAGE plpgsql
AS $function$
DECLARE
  current_year integer;
  end_year integer;
  start_of_year date;
  end_of_year date;
  partition_name text;
  partition_query text;
BEGIN
  current_year := EXTRACT(YEAR FROM start_date);
  end_year := EXTRACT(YEAR FROM end_date);

  WHILE current_year <= end_year LOOP
    start_of_year := make_date(current_year, 1, 1);
    end_of_year := make_date(current_year + 1, 1, 1);

    partition_name := tbl_name || '_' || current_year;

    partition_query := format(
      'CREATE TABLE IF NOT EXISTS %I PARTITION OF %I FOR VALUES FROM (%L) TO (%L);',
      partition_name, tbl_name, start_of_year, end_of_year
    );

    EXECUTE partition_query;

    RETURN NEXT (start_of_year, end_of_year, partition_query);

    current_year := current_year + 1;
  END LOOP;

  RETURN;
END;
$function$;

DROP TABLE IF EXISTS public.fx_orders CASCADE;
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
	CONSTRAINT fx_orders_paid_by_check1 CHECK (
		(paid_by)::text = ANY (
			ARRAY['self', 'father', 'mother', 'brother', 'sister']
		)
	),
	CONSTRAINT fx_orders_pkey_partitioned PRIMARY KEY (id, created_at)
)
PARTITION BY RANGE (created_at);



CREATE TABLE IF NOT EXISTS fx_orders_2024 PARTITION OF fx_orders FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE TABLE IF NOT EXISTS fx_orders_2025 PARTITION OF fx_orders FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE IF NOT EXISTS fx_orders_2026 PARTITION OF fx_orders FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
CREATE TABLE IF NOT EXISTS fx_orders_2027 PARTITION OF fx_orders FOR VALUES FROM ('2027-01-01') TO ('2028-01-01');
CREATE TABLE IF NOT EXISTS fx_orders_2028 PARTITION OF fx_orders FOR VALUES FROM ('2028-01-01') TO ('2029-01-01');
CREATE TABLE IF NOT EXISTS fx_orders_2029 PARTITION OF fx_orders FOR VALUES FROM ('2029-01-01') TO ('2030-01-01');
CREATE TABLE IF NOT EXISTS fx_orders_2030 PARTITION OF fx_orders FOR VALUES FROM ('2030-01-01') TO ('2031-01-01');
CREATE TABLE IF NOT EXISTS fx_orders_2031 PARTITION OF fx_orders FOR VALUES FROM ('2031-01-01') TO ('2032-01-01');
CREATE TABLE IF NOT EXISTS fx_orders_2032 PARTITION OF fx_orders FOR VALUES FROM ('2032-01-01') TO ('2033-01-01');
CREATE TABLE IF NOT EXISTS fx_orders_2033 PARTITION OF fx_orders FOR VALUES FROM ('2033-01-01') TO ('2034-01-01');
CREATE TABLE IF NOT EXISTS fx_orders_2034 PARTITION OF fx_orders FOR VALUES FROM ('2034-01-01') TO ('2035-01-01');
CREATE TABLE IF NOT EXISTS fx_orders_default PARTITION OF fx_orders DEFAULT;
