import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { filtrarCatalogo, escolherNovidades, montarVitrine } from "../js/vitrine.js";
import { resultadoDoPreco } from "../supabase/functions/_shared/regras.mjs";
import { materiaisDaBiblioteca, bibliotecaIsolada } from "../js/conta/biblioteca.js";

const dona = "11111111-1111-4111-8111-111111111111";
const cliente = "33333333-3333-4333-8333-333333333333";
const estranho = "44444444-4444-4444-8444-444444444444";
const db = new PGlite();
const arquivo = (nome) => readFileSync(new URL(`../supabase/${nome}`, import.meta.url), "utf8");
const download = readFileSync(new URL("../supabase/functions/link-download/index.ts", import.meta.url), "utf8");
const antiga = readFileSync(new URL("../supabase/functions/link-download/index.ts", import.meta.url), "utf8");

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
  create table public.perfis (id uuid primary key, papel text not null);
  create table public.proprietaria (id integer primary key, usuario_id uuid not null);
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
    ('material-livre', 'Material livre', 4.90, 'livre.pdf', 'capa-livre.png', 'Ciências'),
    ('material-pendente', 'Material pendente', 4.90, 'pendente.pdf', 'capa-pendente.png', 'Português');
  insert into public.pedidos (usuario_id, atividade_id, titulo, valor, txid, status)
  values
    ('${cliente}', 'material-vendido', 'Material vendido', 4.90, 'PEDIDO-PAGO', 'pago'),
    ('${cliente}', 'material-pendente', 'Material pendente', 4.90, 'PEDIDO-PENDENTE', 'aguardando'),
    ('${estranho}', 'material-livre', 'Material livre', 4.90, 'PEDIDO-CANCELADO', 'cancelado');
  insert into public.direitos_acesso (usuario_id, atividade_id)
  values ('${cliente}', 'material-vendido');
  insert into public.cobrancas (txid, valor_bruto) values ('PEDIDO-PAGO', 4.90);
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
assert.equal((await db.query("select public.arquivar_atividade('material-pendente') as resultado")).rows[0].resultado.ok, true);

await db.exec("set role authenticated");
await entrar(cliente);
assert.equal((await db.query("select public.pode_baixar('material-vendido') as ok")).rows[0].ok, true);
assert.equal((await db.query("select public.arquivo_para_download('material-vendido') as nome")).rows[0].nome, "vendido.pdf");
assert.equal((await db.query("select count(*)::int as total from public.materiais_adquiridos() where id = 'material-vendido'")).rows[0].total, 1);
assert.deepEqual((await db.query("select id from public.atividades order by id")).rows.map((linha) => linha.id), ["material-livre"]);

await entrar(estranho);
assert.equal((await db.query("select public.pode_baixar('material-vendido') as ok")).rows[0].ok, false);
assert.equal((await db.query("select public.arquivo_para_download('material-vendido') as nome")).rows[0].nome, null);
assert.equal((await db.query("select public.arquivo_para_download('material-vendido'' or true --') as nome")).rows[0].nome, null);
assert.equal((await db.query("select count(*)::int as total from public.materiais_adquiridos()")).rows[0].total, 0);

await db.exec("reset role");
await db.exec(`update public.direitos_acesso set revogado_em = now() where usuario_id = '${cliente}' and atividade_id = 'material-vendido'`);
await db.exec("set role authenticated");
await entrar(cliente);
assert.equal((await db.query("select public.pode_baixar('material-vendido') as ok")).rows[0].ok, false);
assert.equal((await db.query("select public.arquivo_para_download('material-vendido') as nome")).rows[0].nome, null);

await entrar(estranho);
assert.equal((await db.query("select public.pode_baixar('material-livre') as ok")).rows[0].ok, false);
assert.equal((await db.query("select public.arquivo_para_download('material-livre') as nome")).rows[0].nome, null);

await db.exec("reset role");
await db.exec(`update public.direitos_acesso set revogado_em = null where usuario_id = '${cliente}' and atividade_id = 'material-vendido'`);
await assert.rejects(
  () => db.query(`
    insert into public.pedidos (usuario_id, atividade_id, titulo, valor, txid)
    values ('${estranho}', 'material-vendido', 'Material vendido', 4.90, 'CARRINHO-ANTIGO')
  `),
  /não está mais à venda/,
);
await db.exec(`update public.pedidos set status = 'pago' where txid = 'PEDIDO-PENDENTE'`);
await db.exec(`insert into public.direitos_acesso (usuario_id, atividade_id) values ('${cliente}', 'material-pendente')`);
assert.equal((await db.query("select status from public.pedidos where txid = 'PEDIDO-PENDENTE'")).rows[0].status, "pago");
assert.equal((await db.query("select count(*)::int as total from public.direitos_acesso where atividade_id = 'material-pendente'")).rows[0].total, 1);

await entrar(dona);
assert.equal((await db.query("select public.restaurar_atividade('material-vendido') as resultado")).rows[0].resultado.ok, true);
assert.equal((await db.query("select id from public.atividades where id = 'material-vendido'")).rows[0].id, "material-vendido");
assert.equal((await db.query("select public.arquivar_atividade('material-vendido') as resultado")).rows[0].resultado.ok, true);
const exclusao = (await db.query("select public.apagar_atividade_sem_venda('material-vendido') as resultado")).rows[0].resultado;
assert.equal(exclusao.ok, false);
await db.exec("update public.atividades set arquivo_anterior = arquivo, arquivo = 'vendido-novo.pdf' where id = 'material-vendido'");
await db.exec("set role authenticated");
await entrar(cliente);
assert.equal((await db.query("select public.arquivo_para_download('material-vendido') as nome")).rows[0].nome, "vendido-novo.pdf");
await db.exec("reset role");
assert.equal((await db.query("select arquivo_anterior from public.atividades where id = 'material-vendido'")).rows[0].arquivo_anterior, "vendido.pdf");
assert.equal((await db.query("select count(*)::int as total from public.pedidos where atividade_id = 'material-vendido'")).rows[0].total, 1);
assert.equal((await db.query("select count(*)::int as total from public.direitos_acesso where atividade_id = 'material-vendido' and revogado_em is null")).rows[0].total, 1);

await db.exec("set role anon");
await assert.rejects(() => db.query("select public.arquivo_para_download('material-vendido')"), /permission denied/);
await assert.rejects(() => db.query("select * from public.materiais_adquiridos()"), /permission denied/);

const vitrine = montarVitrine(
  [{ id: "material-vendido", titulo: "Material vendido" }],
  [{ id: "material-vendido", titulo: "Material vendido", arquivada_em: "2026-12-07T00:00:00Z" }],
  true,
);
assert.deepEqual(vitrine.map((item) => item.id), []);
assert.equal(filtrarCatalogo([{ id: "material-vendido", titulo: "Adição", arquivada_em: "2026-12-07" }], { termo: "adição" }).length, 0);
assert.equal(escolherNovidades([{ id: "material-vendido", arquivada_em: "2026-12-07", publicada_em: "2026-12-01" }]).length, 0);
assert.equal(resultadoDoPreco({
  ids: ["material-vendido"],
  linhas: [{ id: "material-vendido", preco: 4.9, arquivada_em: "2026-12-07" }],
  consultado: true,
}).ok, false);

const biblioteca = materiaisDaBiblioteca(
  [{ usuario_id: cliente, atividade_id: "material-vendido", titulo: "Material vendido", status: "pago", txid: "PEDIDO-PAGO" }],
  [{ id: "material-vendido", titulo: "Material vendido", arquivo: "vendido.pdf", capa: "capa-vendido.png", arquivada_em: "2026-12-07" }],
);
assert.equal(biblioteca[0].download, true);
assert.equal(bibliotecaIsolada([
  { usuario_id: cliente, atividade_id: "material-vendido" },
  { usuario_id: estranho, atividade_id: "material-livre" },
], cliente).length, 1);

assert.match(download, /pode_baixar/);
assert.match(download, /arquivo_para_download/);
assert.match(download, /createSignedUrl\(`\$\{atividade\}\/\$\{nome\}`, 120\)/);
assert.match(download, /expiraEm: 120/);
assert.match(antiga, /from\("atividades"\)\.select\("arquivo"\)/);
assert.doesNotMatch(arquivo("migracao-preservar-acervo.sql"), /delete from public\.pedidos|delete from public\.direitos_acesso|delete from public\.cobrancas/);
assert.doesNotMatch(arquivo("reverter-preservar-acervo.sql"), /delete from public\.pedidos|delete from public\.direitos_acesso|drop table/i);
assert.doesNotMatch(arquivo("recuperar-capas-acervo.sql"), /where id = 'adicao-50'/);
assert.match(arquivo("recuperar-capas-acervo.sql"), /arquivada_em is not null/);
assert.match(arquivo("recuperar-capas-acervo.sql"), /coalesce\(trim\(capa\), ''\) = ''/);

console.log("ok segurança do acervo 3.2.0");
