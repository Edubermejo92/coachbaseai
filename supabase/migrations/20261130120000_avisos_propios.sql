-- ═══════════════════════════════════════════════════════════
-- Avisos propios: los que añade el club, la dirección o el entrenador
-- ("Hacer convocatoria" dos días antes de cada partido, "Preparar el
-- entreno" cada lunes…) y a qué perfiles les llegan. Los manda la misma
-- función que los automáticos (avisos-reglas, cada 5 minutos).
--   equipo nulo = para todas las categorías del club.
--   cuando = 'antes_partido' (dias_antes) o 'semanal' (dia_semana 0-6, domingo 0).
-- Igual que el resto: RLS sin políticas, solo la clave secreta entra.
-- ═══════════════════════════════════════════════════════════
create table if not exists public.avisos_propios (
  id          bigint generated always as identity primary key,
  club        text not null,
  equipo      text,
  titulo      text not null,
  cuerpo      text not null default '',
  roles       text[] not null default '{}',
  cuando      text not null check (cuando in ('antes_partido', 'semanal')),
  dias_antes  int not null default 0,
  dia_semana  int,
  hora        text not null default '18:00',
  pestana     text not null default 'inicio',
  activo      boolean not null default true,
  creado_por  text,
  creado      timestamptz not null default now()
);
create index if not exists avisos_propios_club_idx on public.avisos_propios (club);
alter table public.avisos_propios enable row level security;
