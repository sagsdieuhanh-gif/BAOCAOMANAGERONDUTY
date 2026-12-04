CREATE TABLE IF NOT EXISTS public.ops_report_history (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, service_date date NOT NULL,
 revision smallint NOT NULL CHECK (revision IN (1,2)), content_hash text NOT NULL CHECK (content_hash ~ '^[0-9a-f]{64}$'),
 report_data jsonb NOT NULL CHECK (jsonb_typeof(report_data)='object' AND octet_length(report_data::text)<=1500000),
 saved_by uuid NOT NULL DEFAULT auth.uid(), saved_at timestamptz NOT NULL DEFAULT now(), UNIQUE(service_date,revision,content_hash)
);
ALTER TABLE public.ops_report_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ops_report_history FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT ON public.ops_report_history TO authenticated;
GRANT USAGE,SELECT ON SEQUENCE public.ops_report_history_id_seq TO authenticated;
CREATE POLICY ops_report_history_select ON public.ops_report_history FOR SELECT TO authenticated USING (ops_internal.my_unit() IS NOT NULL);
CREATE POLICY ops_report_history_insert ON public.ops_report_history FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL AND saved_by=auth.uid() AND ops_internal.my_unit() IN ('ADMIN','DH') AND report_data->'c'->>'date'=service_date::text AND report_data->'c'->>'revision'=revision::text);
CREATE INDEX ops_report_history_day_saved_idx ON public.ops_report_history(service_date,revision,saved_at DESC);
NOTIFY pgrst,'reload schema';