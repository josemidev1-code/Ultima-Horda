// QA local: emula solo auth.uid()/auth.users de Supabase sobre PostgreSQL WASM desechable.
// Instalar @electric-sql/pglite en una carpeta temporal; NO acepta DSN ni conecta producción.
// PGLITE_MODULE=/ruta/temporal/node_modules/@electric-sql/pglite/dist/index.js node tests/ranking-rls.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db = new PGlite();
const A = '00000000-0000-4000-8000-000000000001', B = '00000000-0000-4000-8000-000000000002';
const match = '40000000-0000-4000-8000-000000000001';
const migration = await readFile(new URL('../docs/supabase-ranking.sql', import.meta.url), 'utf8');
const claims = id => db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
const own = (waves = 3) => db.query('insert into public.ultima_partidas(partida_id,mapa,nivel,oleadas,abatidos,victoria) values ($1,$2,2,$3,30,false)', [match, 'muelle', waves]);
const denied = (fn, code) => assert.rejects(fn, e => e.code === code);
try {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key); grant usage on schema auth to authenticated,anon;
    create function auth.uid() returns uuid language sql stable as $$
     select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    insert into auth.users values ('${A}'),('${B}');`);
  await db.exec(migration); await db.exec(migration); // idempotencia
  await db.exec('set role anon');
  await denied(() => db.query('select * from public.ultima_ranking()'), '42501');
  await denied(own, '42501');
  await db.exec('reset role; set role authenticated'); await claims(A);
  await own(); await denied(own, '23505');
  await denied(() => db.query('select * from public.ultima_partidas'), '42501');
  await denied(() => db.query("update public.ultima_partidas set abatidos=500"), '42501');
  await denied(() => db.query('delete from public.ultima_partidas'), '42501');
  const foreign = () => db.query(`insert into public.ultima_partidas(jugador_id,partida_id,mapa,nivel,oleadas,abatidos,victoria)
    values ($1,$2,'muelle',1,3,2,false)`, [B, match]);
  await denied(foreign, '42501'); // ni siquiera puede suministrar la columna
  // Incluso ante una futura concesión accidental de la columna, la política niega el UID ajeno.
  await db.exec('reset role; grant insert(jugador_id) on public.ultima_partidas to authenticated; set role authenticated');
  await claims(A); await assert.rejects(foreign, e => e.code === '42501' && /row.level security/i.test(e.message));
  await db.exec('reset role; revoke insert(jugador_id) on public.ultima_partidas from authenticated; set role authenticated');
  await claims(B); await own(4); // mismo identificador de partida, otro jugador real
  await denied(() => db.query(`insert into public.ultima_partidas(partida_id,mapa,nivel,oleadas,abatidos,victoria)
    values ('90000000-0000-4000-8000-000000000001','muelle',2,2,1,true)`), '23514');
  await db.exec(`insert into public.ultima_partidas(partida_id,mapa,nivel,oleadas,abatidos,victoria)
    values ('90000000-0000-4000-8000-000000000002','muelle',2,1,1,false)`);
  const { rows } = await db.query('select * from public.ultima_ranking()');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map(r => [r.puesto, r.oleadas]), [[1,4],[2,3]]);
  assert.ok(rows.every(r => /^Operador-[0-9A-F]{12}$/.test(r.alias)));
  assert.deepEqual(Object.keys(rows[0]), ['puesto','alias','mapa','nivel','oleadas','abatidos']);
  console.log('OK: Auth A/B y anon; RLS de propietario, privilegios y clasificación mínima verificados en PostgreSQL local.');
} finally { await db.close(); }
