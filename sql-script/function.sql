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
