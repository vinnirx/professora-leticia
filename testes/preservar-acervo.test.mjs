import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const dona = "11111111-1111-4111-8111-111111111111";
const cliente = "33333333-3333-4333-8333-333333333333";
const estranho = "44444444-4444-4444-8444-444444444444";
const db = new PGlite();
const arquivo = (nome) => readFileSync(new URL(`../supabase/${nome}`, import.meta.url), "utf8");

await db.exec(`
  do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  end $$;
  create schema if not exists auth;
  create or replace function auth.jwt() returns jsonb
  language sql stable as $$
    select nullif(current_setting('request.jwt.claims', true), '')::jsonb
  $$;
  create or replace function auth.uid() returns uuid
  language sql stable as $$
    select nullif(auth.jwt() ->> 'sub', '')::uuid
  $$;
  create table public.perfis (
    id uuid primary key,
    papel text not null
  );
  create table public.proprietaria (
    id integer primary key,
    usuario_id uuid not null
  );
  create or replace function public.id_proprietaria()
  returns uuid language sql stable as $$
    select usuario_id from public.proprietaria where id = 1
  $$;
  create or replace function public.sou_admin()
  returns boolean language sql stable security definer set search_path = public as $$
    select exists (
      select 1 from public.perfis
      where id = auth.uid() and papel in ('admin', 'super_admin', 'owner')
    )
  $$;
  create table public.atividades (
    id text primary key,
    titulo text not null,
    preco numeric(10, 2) not null,
    arquivo text not null,
    resumo text not null default '',
    explicacao text not null default '',
    uso text not null default '',
    inclui text not null default '',
    habilidades text not null default '',
    destaque boolean not null default true,
    area text not null default '',
    tema text not null default '',
    capa text not null default '',
    informacoes jsonb not null default '[]'::jsonb,
    arquivo_anterior text not null default '',
    publicada_em timestamptz
  );
  create table public.pedidos (
    id uuid primary key default gen_random_uuid(),
    usuario_id uuid not null references public.perfis (id),
    atividade_id text not null references public.atividades (id),
    titulo text not null,
    valor numeric(10, 2) not null,
    txid text not null,
    status text not null default 'aguardando'
  );
  create table public.direitos_acesso (
    usuario_id uuid not null references public.perfis (id),
    atividade_id text not null references public.atividades (id),
    revogado_em timestamptz,
    primary key (usuario_id, atividade_id)
  );
  create table public.cobrancas (
    id uuid primary key default gen_random_uuid(),
    txid text not null,
    valor_bruto numeric(10, 2) not null
  );
  create or replace function public.pode_baixar(atividade text)
  returns boolean language sql stable security definer set search_path = public as $$
    select public.sou_admin()
      or exists (
        select 1 from public.direitos_acesso
        where usuario_id = auth.uid()
          and atividade_id = atividade
          and revogado_em is null
      )
  $$;
  insert into public.perfis (id, papel) values
    ('${dona}', 'owner'),
    ('${cliente}', 'cliente'),
    ('${estranho}', 'cliente');
  insert into public.proprietaria (id, usuario_id) values (1, '${dona}');
  insert into public.atividades (id, titulo, preco, arquivo, capa, area) values
    ('material-vendido', 'Material vendido', 4.90, 'vendido.pdf', 'capa-vendido.png', 'Matemática'),
    ('material-livre', 'Material livre', 4.90, 'livre.pdf', 'capa-livre.png', 'Ciências');
  insert into public.pedidos (usuario_id, atividade_id, titulo, valor, txid, status)
  values ('${cliente}', 'material-vendido', 'Material vendido', 4.90, 'PEDIDO-FICTICIO', 'pago');
  insert into public.direitos_acesso (usuario_id, atividade_id)
  values ('${cliente}', 'material-vendido');
  insert into public.cobrancas (txid, valor_bruto) values ('PEDIDO-FICTICIO', 4.90);
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant execute on function auth.jwt() to anon, authenticated;
  grant execute on function public.sou_admin() to anon, authenticated;
  grant execute on function public.pode_baixar(text) to anon, authenticated;
  alter table public.atividades enable row level security;
  alter table public.atividades force row level security;
  grant select on public.atividades to anon, authenticated;
`);

await db.exec(arquivo("migracao-arquivar-atividade.sql"));
await db.exec(arquivo("migracao-preservar-acervo.sql"));

async function entrar(usuario) {
  const claims = JSON.stringify({ sub: usuario, aal: "aal1" }).replaceAll("'", "''");
  await db.exec(`select set_config('request.jwt.claims', '${claims}', false)`);
}

await entrar(dona);
assert.equal((await db.query("select public.arquivar_atividade('material-vendido') as resultado")).rows[0].resultado.ok, true);

await db.exec("set role authenticated");
await entrar(cliente);
const vitrine = await db.query("select id from public.atividades order by id");
assert.deepEqual(vitrine.rows.map((linha) => linha.id), ["material-livre"]);
const oculto = await db.query("select arquivo, capa from public.atividades where id = 'material-vendido'");
assert.equal(oculto.rows.length, 0);
assert.equal((await db.query("select public.pode_baixar('material-vendido') as ok")).rows[0].ok, true);
assert.equal((await db.query("select public.arquivo_para_download('material-vendido') as nome")).rows[0].nome, "vendido.pdf");
const acervo = await db.query("select id, titulo, capa, arquivo, arquivada_em is not null as arquivada from public.materiais_adquiridos() order by id");
assert.equal(acervo.rows.length, 1);
assert.equal(acervo.rows[0].id, "material-vendido");
assert.equal(acervo.rows[0].capa, "capa-vendido.png");
assert.equal(acervo.rows[0].arquivo, "vendido.pdf");
assert.equal(acervo.rows[0].arquivada, true);

await entrar(estranho);
assert.equal((await db.query("select public.pode_baixar('material-vendido') as ok")).rows[0].ok, false);
assert.equal((await db.query("select public.arquivo_para_download('material-vendido') as nome")).rows[0].nome, null);
assert.equal((await db.query("select count(*)::int as total from public.materiais_adquiridos()")).rows[0].total, 0);

await db.exec("reset role");
await assert.rejects(
  () => db.query(`
    insert into public.pedidos (usuario_id, atividade_id, titulo, valor, txid)
    values ('${estranho}', 'material-vendido', 'Material vendido', 4.90, 'NOVA-FICTICIA')
  `),
  /não está mais à venda/,
);
await db.exec("set role authenticated");

await db.exec("reset role");
await entrar(dona);
const exclusao = (await db.query("select public.apagar_atividade_sem_venda('material-vendido') as resultado")).rows[0].resultado;
assert.equal(exclusao.ok, false);
await assert.rejects(
  () => db.query("delete from public.atividades where id = 'material-vendido'"),
  /compra vinculada/,
);
assert.equal((await db.query("select count(*)::int as total from public.atividades where id = 'material-vendido'")).rows[0].total, 1);
assert.equal((await db.query("select arquivo, capa from public.atividades where id = 'material-vendido'")).rows[0].arquivo, "vendido.pdf");
assert.equal((await db.query("select count(*)::int as total from public.pedidos where atividade_id = 'material-vendido'")).rows[0].total, 1);
assert.equal((await db.query("select count(*)::int as total from public.direitos_acesso where atividade_id = 'material-vendido'")).rows[0].total, 1);

assert.equal((await db.query("select public.restaurar_atividade('material-vendido') as resultado")).rows[0].resultado.ok, true);
await db.exec("set role authenticated");
await entrar(cliente);
assert.deepEqual((await db.query("select id from public.atividades order by id")).rows.map((linha) => linha.id), ["material-livre", "material-vendido"]);
assert.equal((await db.query("select public.arquivo_para_download('material-vendido') as nome")).rows[0].nome, "vendido.pdf");

await db.exec("reset role");
await db.exec(arquivo("reverter-preservar-acervo.sql"));
await assert.rejects(() => db.query("select public.arquivo_para_download('material-vendido')"));
await assert.rejects(() => db.query("select * from public.materiais_adquiridos()"));
const restaurada = await db.query("select pg_get_functiondef('public.apagar_atividade_sem_venda(text)'::regprocedure) as def");
assert.match(restaurada.rows[0].def, /A atividade saiu do catálogo/);
assert.doesNotMatch(restaurada.rows[0].def, /A exclusão física foi bloqueada/);
await entrar(dona);
const bloqueada = (await db.query("select public.apagar_atividade_sem_venda('material-vendido') as resultado")).rows[0].resultado;
assert.equal(bloqueada.ok, false);
const livre = (await db.query("select public.apagar_atividade_sem_venda('material-livre') as resultado")).rows[0].resultado;
assert.equal(livre.ok, true);
assert.equal((await db.query("select count(*)::int as total from public.pedidos")).rows[0].total, 1);
assert.equal((await db.query("select count(*)::int as total from public.direitos_acesso")).rows[0].total, 1);
assert.equal((await db.query("select count(*)::int as total from public.cobrancas")).rows[0].total, 1);

const download = readFileSync(new URL("../supabase/functions/link-download/index.ts", import.meta.url), "utf8");
const sessao = readFileSync(new URL("../js/sessao.js", import.meta.url), "utf8");
const conta = readFileSync(new URL("../js/conta/minhas.js", import.meta.url), "utf8");
assert.match(download, /arquivo_para_download/);
assert.match(download, /from\("atividades"\)\.select\("arquivo"\)/);
assert.match(download, /could not find the function|schema cache|does not exist|PGRST202/);
const baixar = sessao.slice(sessao.indexOf("async baixar"), sessao.indexOf("async painel"));
assert.doesNotMatch(baixar, /arquivoDa|from\("atividades"\)/);
assert.match(conta, /materiaisAdquiridos/);
assert.doesNotMatch(conta, /Arquivado, já adquirido/);

console.log("ok preservar acervo");
