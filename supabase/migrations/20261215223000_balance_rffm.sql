-- Un balance para la competición seleccionada, independiente de las actas de la app.
alter table public.rffm_equipos add column balance jsonb;
