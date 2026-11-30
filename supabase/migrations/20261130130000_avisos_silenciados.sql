-- ═══════════════════════════════════════════════════════════
-- Avisos que cada persona ha apagado para sí (el interruptor de Mi cuenta →
-- Qué avisos llegan). tipo = conv | dia | parte | resumen | prop | propio-<id>.
-- Sin fila = le llega. RLS sin políticas, solo la clave secreta entra.
-- ═══════════════════════════════════════════════════════════
create table if not exists public.avisos_silenciados (
  usuario  text not null references public.usuarios(id) on delete cascade,
  tipo     text not null,
  creado   timestamptz not null default now(),
  primary key (usuario, tipo)
);
alter table public.avisos_silenciados enable row level security;
