-- Última Señal: instalar solamente en un proyecto Supabase autorizado, desde SQL Editor.
-- Este archivo es una migración manual: el juego nunca la ejecuta. No requiere claves de servidor.
-- Activar Authentication > Sign In / Providers > Anonymous Sign-Ins; conservar las cuotas del proveedor.
-- El UID anónimo se conserva en este navegador; no se transfiere entre dispositivos ni tras borrar datos.
-- El perfil se crea únicamente al consultar/publicar voluntariamente. Los alias no son editables.
-- La API de tablas conserva los resultados privados; la RPC entrega solo 20 mejores marcas,
-- una por UID, con un alias derivado y sin ID, código de sala, email ni identificadores de partida.
-- RLS controla la propiedad, no demuestra que la simulación del anfitrión esté libre de trampas.
-- Preparación: https://supabase.com/docs/guides/auth/auth-anonymous
-- Funciones y permisos: https://supabase.com/docs/guides/database/functions
begin;
create table if not exists public.ultima_partidas (
  jugador_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  partida_id uuid not null,
  mapa text not null check (mapa in ('emisora','gasolinera','muelle','hospital')),
  nivel smallint not null check (nivel between 1 and 3),
  oleadas smallint not null check (oleadas between 0 and 30),
  abatidos integer not null check (abatidos between 0 and 100000),
  victoria boolean not null check (victoria = (oleadas = 30)),
  registrada_en timestamptz not null default now(),
  primary key (jugador_id, partida_id)
);
alter table public.ultima_partidas enable row level security;
revoke all on table public.ultima_partidas from public, anon, authenticated;
-- El cliente ni siquiera puede suministrar la columna de propietario ni la marca temporal.
grant insert (partida_id, mapa, nivel, oleadas, abatidos, victoria)
  on public.ultima_partidas to authenticated;
drop policy if exists ultima_insertar_propia on public.ultima_partidas;
create policy ultima_insertar_propia on public.ultima_partidas
  for insert to authenticated with check ((select auth.uid()) = jugador_id);
-- No hay permisos SELECT/UPDATE/DELETE para clientes. No usar upsert ni confiar en un UID del navegador.
create index if not exists ultima_mejor_por_jugador
  on public.ultima_partidas (jugador_id, oleadas desc, nivel desc, abatidos desc, registrada_en, partida_id);

-- Excepción intencional de lectura entre propietarios: sin argumentos, sin SQL dinámico,
-- selección limitada a las columnas públicas y con rutas calificadas. Privilegios mínimos de ejecución.
create or replace function public.ultima_ranking()
returns table (puesto integer, alias text, mapa text, nivel smallint, oleadas smallint, abatidos integer)
language sql stable security definer set search_path = ''
as $ranking$
  with mejores as (
    select distinct on (p.jugador_id)
      p.jugador_id, p.mapa, p.nivel, p.oleadas, p.abatidos, p.registrada_en, p.partida_id
    from public.ultima_partidas as p
    where (select auth.uid()) is not null
    order by p.jugador_id, p.oleadas desc, p.nivel desc, p.abatidos desc, p.registrada_en, p.partida_id
  ), veintena as (
    select * from mejores
    order by oleadas desc, nivel desc, abatidos desc, registrada_en, jugador_id
    limit 20
  )
  select (row_number() over (order by v.oleadas desc, v.nivel desc, v.abatidos desc,
      v.registrada_en, v.jugador_id))::integer as puesto,
    'Operador-' || upper(substr(md5(v.jugador_id::text),1,12)) as alias,
    v.mapa, v.nivel, v.oleadas, v.abatidos
  from veintena as v order by puesto;
$ranking$;
revoke all on function public.ultima_ranking() from public, anon, authenticated;
grant execute on function public.ultima_ranking() to authenticated;
commit;
