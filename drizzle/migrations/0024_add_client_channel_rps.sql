ALTER TABLE public.clients
  ADD COLUMN canal_pct numeric(7,2),
  ADD COLUMN rps_canal numeric GENERATED ALWAYS AS (round(coalesce(valor_bruto, 0) * coalesce(canal_pct, 0) / 100, 2)) STORED;