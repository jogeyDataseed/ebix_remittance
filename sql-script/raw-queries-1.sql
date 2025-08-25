// Taken care with pre-prod DB, need to execute on prod DB.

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