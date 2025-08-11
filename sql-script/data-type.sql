-----=======================================================================================

CREATE TYPE enum_users_business_type AS ENUM (
	'cash&carry',
	'large_enterprise');

-----=======================================================================================

CREATE TYPE enum_roles_name AS ENUM (
	'admin',
	'co-admin',
	'maker',
	'checker',
	'maker-checker');

-----=======================================================================================

CREATE TYPE enum_partners_business_type AS ENUM (
	'cash&carry',
	'large_enterprise');
-----=======================================================================================

CREATE TYPE enum_documents_status AS ENUM (
	'pending',
	'approved',
	'rejected');
-----=======================================================================================

CREATE TYPE enum_documents_entity_type AS ENUM (
	'user',
	'customer');

-----=======================================================================================

CREATE TYPE enum_branches_business_type AS ENUM (
	'cash&carry',
	'large_enterprise');
