-- ═══════════════════════════════════════════════════════════
-- Asistente IA (chat PRO con Claude Haiku). Dos tablas nuevas y dos
-- funciones; no toca ninguna tabla existente.
--
-- · chat_ia_uso: cuántas consultas lleva cada persona en cada mes natural
--   (hora de Madrid, 'AAAA-MM') y los tokens gastados, para el contador del
--   panel y para saber lo que cuesta.
-- · chat_ia_mensajes: el historial de cada persona (pregunta, respuesta,
--   equipo y tokens). Se guarda con los nombres reales, que nunca salen de
--   aquí: a la IA le llegan seudónimos (ver netlify/lib/chat-ia.mts).
--
-- Al borrar la cuenta (o el equipo) se borra todo lo suyo en cascada.
-- RLS sin políticas: solo entra la función del servidor con la clave
-- secreta, igual que el resto de tablas.
-- ═══════════════════════════════════════════════════════════
create table if not exists public.chat_ia_uso (
  usuario         text not null references public.usuarios(id) on delete cascade,
  mes             text not null,
  consultas       integer not null default 0,
  tokens_entrada  bigint not null default 0,
  tokens_salida   bigint not null default 0,
  tokens_cache    bigint not null default 0,
  actualizado     timestamptz not null default now(),
  primary key (usuario, mes)
);
alter table public.chat_ia_uso enable row level security;

create table if not exists public.chat_ia_mensajes (
  id              bigserial primary key,
  usuario         text not null references public.usuarios(id) on delete cascade,
  equipo          text not null references public.equipos(id) on delete cascade,
  conversacion    text not null default '',
  pregunta        text not null,
  respuesta       text not null,
  tokens_entrada  integer not null default 0,
  tokens_salida   integer not null default 0,
  creado          timestamptz not null default now()
);
create index if not exists chat_ia_mensajes_usuario_idx on public.chat_ia_mensajes (usuario, creado desc);
alter table public.chat_ia_mensajes enable row level security;

-- Reserva una consulta del mes de forma atómica: suma 1 solo si no se ha
-- llegado al límite. Devuelve las consultas del mes tras sumar, o -1 si ya
-- estaba en el límite. Dos peticiones a la vez no pueden pasarse del tope.
create or replace function public.chat_ia_reservar(p_usuario text, p_mes text, p_limite integer)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if p_limite < 1 then return -1; end if;
  insert into public.chat_ia_uso as u (usuario, mes, consultas) values (p_usuario, p_mes, 1)
  on conflict (usuario, mes) do update set consultas = u.consultas + 1, actualizado = now()
    where u.consultas < p_limite
  returning u.consultas into n;
  return coalesce(n, -1);
end $$;

-- Cierra una consulta reservada: suma los tokens y, si la IA no llegó a
-- contestar (caída, rechazo), devuelve la consulta para que no cuente.
create or replace function public.chat_ia_cerrar(p_usuario text, p_mes text, p_ok boolean,
  p_entrada integer, p_salida integer, p_cache integer)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.chat_ia_uso as u set
    consultas = case when p_ok then u.consultas else greatest(u.consultas - 1, 0) end,
    tokens_entrada = u.tokens_entrada + greatest(coalesce(p_entrada, 0), 0),
    tokens_salida = u.tokens_salida + greatest(coalesce(p_salida, 0), 0),
    tokens_cache = u.tokens_cache + greatest(coalesce(p_cache, 0), 0),
    actualizado = now()
  where u.usuario = p_usuario and u.mes = p_mes
  returning u.consultas into n;
  return coalesce(n, 0);
end $$;

revoke execute on function public.chat_ia_reservar(text, text, integer) from anon, authenticated, public;
revoke execute on function public.chat_ia_cerrar(text, text, boolean, integer, integer, integer) from anon, authenticated, public;
grant execute on function public.chat_ia_reservar(text, text, integer) to service_role;
grant execute on function public.chat_ia_cerrar(text, text, boolean, integer, integer, integer) to service_role;
