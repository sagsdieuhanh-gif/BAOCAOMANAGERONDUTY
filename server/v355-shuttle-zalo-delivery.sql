CREATE TABLE IF NOT EXISTS public.ops_shuttle_zalo_delivery (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,service_date date NOT NULL,target_hash text NOT NULL CHECK(target_hash ~ '^[0-9a-f]{64}$'),file_hash text NOT NULL CHECK(file_hash ~ '^[0-9a-f]{64}$'),status text NOT NULL CHECK(status IN ('SENDING','SENT','REJECTED','DELIVERY_UNKNOWN')),sent_by uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),message_id text,UNIQUE(service_date,target_hash,file_hash)
);
ALTER TABLE public.ops_shuttle_zalo_delivery ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ops_shuttle_zalo_delivery FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.ops_shuttle_zalo_delivery TO service_role;
GRANT USAGE,SELECT ON SEQUENCE public.ops_shuttle_zalo_delivery_id_seq TO service_role;
NOTIFY pgrst,'reload schema';