ALTER TABLE public.clients
  ADD COLUMN loja_rps_pct numeric(7,2),
  ADD COLUMN valor_loja numeric GENERATED ALWAYS AS (round(coalesce(saldo_a, 0) * coalesce(loja_rps_pct, 0) / 100, 2)) STORED;