-- Totales de Liga por ID interno. El vínculo ya tiene RLS y solo lo lee el servidor.
alter table public.rffm_equipos add column goleadores jsonb;
