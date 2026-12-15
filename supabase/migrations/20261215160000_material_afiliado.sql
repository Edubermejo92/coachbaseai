-- El permiso deportivo no autoriza publicidad. NULL es siempre baja.
alter table public.push_suscripciones
  add column material_categoria text check (material_categoria in ('personal','entreno','porteria')),
  add column material_idioma text check (material_idioma in ('es','en','fr','pt','de')),
  add column material_aceptado timestamptz,
  add constraint material_consentimiento check (
    num_nonnulls(material_categoria, material_idioma, material_aceptado) in (0,3)
  );

-- El alta normal de Web Push renueva la misma fila. Si cambia de dueño,
-- no se transfiere el consentimiento, ni siquiera si luego vuelve el anterior.
create function public.limpiar_material_push() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.material_categoria := null;
  new.material_idioma := null;
  new.material_aceptado := null;
  return new;
end;
$$;
create trigger cambio_titular_material before update on public.push_suscripciones
  for each row when (old.usuario is distinct from new.usuario)
  execute function public.limpiar_material_push();

-- La elegibilidad se vuelve a evaluar al enviar. La vista no expone las
-- credenciales de Web Push a clientes de PostgREST.
create index push_material_activo_idx on public.push_suscripciones(id)
  where material_aceptado is not null;
create view public.push_material with (security_invoker = true) as
select p.id, p.usuario, p.endpoint, p.p256dh, p.auth, p.material_categoria,
       p.material_idioma, p.material_aceptado is not null as activo
from public.push_suscripciones p join public.usuarios u on u.id = p.usuario
where u.estado = 'Activo'
  and (u.rol = 'Familia' or (u.rol = 'Entrenador principal' and u.plan = 'Gratis'))
  and not ('Jugador' = any(u.roles_adicionales))
  and (u.prueba_hasta is null or u.prueba_hasta < (now() at time zone 'Europe/Madrid')::date)
  and not exists (select 1 from public.clubes c where c.id = any(u.club)
    and translate(lower(c.nombre), 'í', 'i') like '%chamartin vergara%')
  and not exists (select 1 from public.suscripciones s where lower(s.email) = lower(u.email)
    and s.estado in ('Activa','Periodo de prueba') and (s.periodo_fin is null or s.periodo_fin > now()));
revoke all on public.push_material from public, anon, authenticated;
grant select on public.push_material to service_role;
