-- Una elección confirmada por equipo. La aplicación accede a través de Netlify.
create table public.rffm_equipos (
  equipo text primary key references public.equipos(id) on delete cascade,
  autor text references public.usuarios(id) on delete set null,
  seleccion jsonb not null,
  actualizado timestamptz not null default now(),
  intento timestamptz not null default now(),
  total integer not null default 0
);
alter table public.rffm_equipos enable row level security;
revoke all on public.rffm_equipos from public, anon, authenticated;
grant select,insert,update,delete on public.rffm_equipos to service_role;
create index rffm_pendientes on public.rffm_equipos(intento);

alter table public.partidos add column rffm_clave text, add column rffm_base jsonb;
create unique index partidos_rffm on public.partidos(rffm_clave) where rffm_clave is not null;

-- La selección y las jornadas se guardan en la misma transacción.
create function public.rffm_sincronizar(p_equipo text, p_seleccion jsonb, p_autor text, p_partidos jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  vinculo public.rffm_equipos%rowtype;
  partido public.partidos%rowtype;
  m jsonb;
  anterior jsonb;
  clave text;
  hoy date := (now() at time zone 'Europe/Madrid')::date;
  plazas integer;
  total integer := 0;
  omitidos integer := 0;
begin
  perform 1 from public.equipos where id=p_equipo for update;
  if not found or jsonb_array_length(p_partidos) not between 1 and 100 then raise exception 'equipo o calendario no válido'; end if;
  select * into vinculo from public.rffm_equipos where equipo=p_equipo;
  -- Una respuesta lenta no puede reactivar un vínculo que se desconectó.
  if p_autor is null and (vinculo.equipo is null or
     (vinculo.seleccion - 'titulo' - 'nombre' - 'parte') <> (p_seleccion - 'titulo' - 'nombre' - 'parte')) then
    return jsonb_build_object('error','desconectado');
  end if;
  if p_autor is not null and vinculo.equipo is not null then return jsonb_build_object('error','ya_vinculado'); end if;

  select greatest(0,5-count(*)) into plazas from public.partidos where equipo @> array[p_equipo];
  if exists (
    select 1 from public.usuarios u where u.id=coalesce(p_autor,vinculo.autor)
      and u.estado='Activo' and (u.prueba_hasta>=hoy or lower(u.rol)='master'
        or exists (select from public.suscripciones s where lower(s.email)=lower(u.email)
          and s.estado in ('Activa','Periodo de prueba') and (s.periodo_fin is null or s.periodo_fin>now()))
        or exists (select from public.clubes c where c.id=any(u.club)
          and translate(lower(c.nombre),'í','i') like '%chamartin vergara%'))
  ) then plazas:=100; end if;

  for m in select value from jsonb_array_elements(p_partidos)
    order by (value->>'fecha')::date < hoy, abs((value->>'fecha')::date-hoy)
  loop
    clave:=concat_ws(':',p_equipo,p_seleccion->>'temporada',p_seleccion->>'grupo',m->>'id');
    select * into partido from public.partidos where rffm_clave=clave and equipo=array[p_equipo] for update;
    if not found then
      -- Nunca sustituir un encuentro manual ni duplicar el mismo cruce.
      if plazas=0 or exists (
        select from public.partidos p where p.equipo @> array[p_equipo]
        and (p.fecha=(m->>'fecha')::date or (p.jornada=m->>'jornada' and abs(p.fecha-(m->>'fecha')::date)<90))
        and translate(lower(trim(p.local)), 'áéíóú"','aeiou''')=translate(lower(m->>'local'),'áéíóú"','aeiou''')
        and translate(lower(trim(p.visitante)), 'áéíóú"','aeiou''')=translate(lower(m->>'visitante'),'áéíóú"','aeiou''')
      ) then omitidos:=omitidos+1; continue; end if;
      insert into public.partidos(equipo,rffm_clave,rffm_base,referencia,fecha,hora,jornada,local,visitante,lugar,goles_local,goles_visitante)
        values(array[p_equipo],clave,m,concat('RFFM:',case when m->>'a'=p_seleccion->>'equipo' then 'L' else 'V' end,':',m->>'id',case when m->>'parte' is not null then ':'||(m->>'parte') end),(m->>'fecha')::date,m->>'hora',m->>'jornada',
               m->>'local',m->>'visitante',m->>'lugar',(m->>'gl')::numeric,(m->>'gv')::numeric);
      plazas:=plazas-1;
    else
      -- Solo modificar campos que el cuerpo técnico no haya corregido.
      anterior:=partido.rffm_base;
      update public.partidos set
        referencia=concat('RFFM:',case when m->>'a'=p_seleccion->>'equipo' then 'L' else 'V' end,':',m->>'id',case when m->>'parte' is not null then ':'||(m->>'parte') end),
        fecha=case when fecha=(anterior->>'fecha')::date then (m->>'fecha')::date else fecha end,
        hora=case when hora=anterior->>'hora' and m->>'hora'<>'' then m->>'hora' else hora end,
        lugar=case when lugar=anterior->>'lugar' and m->>'lugar'<>'' then m->>'lugar' else lugar end,
        jornada=case when jornada=anterior->>'jornada' then m->>'jornada' else jornada end,
        local=case when local=anterior->>'local' then m->>'local' else local end,
        visitante=case when visitante=anterior->>'visitante' then m->>'visitante' else visitante end,
        goles_local=case when goles_local is not distinct from (anterior->>'gl')::numeric then coalesce((m->>'gl')::numeric,goles_local) else goles_local end,
        goles_visitante=case when goles_visitante is not distinct from (anterior->>'gv')::numeric then coalesce((m->>'gv')::numeric,goles_visitante) else goles_visitante end,
        rffm_base=m
      where id=partido.id and rffm_base is distinct from m;
    end if;
    total:=total+1;
  end loop;
  insert into public.rffm_equipos(equipo,autor,seleccion,total)
    values(p_equipo,coalesce(p_autor,vinculo.autor),p_seleccion,total)
    on conflict(equipo) do update set seleccion=excluded.seleccion,total=excluded.total,actualizado=now(),intento=now();
  return jsonb_build_object('total',total,'omitidos',omitidos,'seleccion',p_seleccion,'actualizado',now());
end;
$$;
revoke execute on function public.rffm_sincronizar(text,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.rffm_sincronizar(text,jsonb,text,jsonb) to service_role;
