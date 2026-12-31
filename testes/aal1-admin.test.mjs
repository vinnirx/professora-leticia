import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const dona = "11111111-1111-4111-8111-111111111111";
const superAdmin = "22222222-2222-4222-8222-222222222222";
const adminFin = "33333333-3333-4333-8333-333333333333";
const adminSemFin = "44444444-4444-4444-8444-444444444444";
const cliente = "55555555-5555-4555-8555-555555555555";
const alvo = "66666666-6666-4666-8666-666666666666";
const sessaoDona = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const sessaoSuper = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const sessaoAdminFin = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const sessaoAdminSem = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const sessaoCliente = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const sessaoAlvo = "ffffffff-ffff-4fff-8fff-ffffffffffff";

const db = new PGlite();
const arquivo = (nome) => readFileSync(new URL(`../supabase/${nome}`, import.meta.url), "utf8");
const agora = Math.floor(Date.now() / 1000);

await db.exec(`
  do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  end $$;
  create schema if not exists auth;
  create table auth.sessions (
    id uuid primary key,
    user_id uuid not null,
    not_after timestamptz
  );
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
    email text,
    papel text not null,
    acesso_financeiro boolean not null default false
  );
  create table public.proprietaria (
    id integer primary key,
    usuario_id uuid not null
  );
  create table public.auditoria_permissoes (
    id uuid primary key default gen_random_uuid(),
    executado_por uuid,
    afetado uuid,
    papel_anterior text,
    papel_novo text,
    operacao text not null,
    resultado text not null,
    detalhe text not null default '',
    criado_em timestamptz not null default now()
  );
  create table public.atividades (
    id text primary key,
    titulo text not null,
    preco numeric(10, 2) not null,
    arquivo text not null
  );
  create table public.pedidos (
    id uuid primary key default gen_random_uuid(),
    usuario_id uuid not null references public.perfis (id),
    atividade_id text not null references public.atividades (id),
    titulo text not null,
    valor numeric(10, 2) not null,
    txid text not null,
    status text not null default 'aguardando',
    confirmacao text,
    legado boolean not null default false,
    criado_em timestamptz not null default now()
  );
  create table public.direitos_acesso (
    usuario_id uuid not null references public.perfis (id),
    atividade_id text not null references public.atividades (id),
    txid text not null,
    origem text not null,
    concedido_em timestamptz not null default now(),
    revogado_em timestamptz,
    primary key (usuario_id, atividade_id)
  );
  create table public.cobrancas (
    id uuid primary key default gen_random_uuid(),
    usuario_id uuid not null references public.perfis (id),
    txid text not null,
    valor_bruto numeric(10, 2) not null,
    status text not null default 'pago'
  );
  create table public.controle_conciliacao (
    id integer primary key,
    aberta boolean not null default true,
    encerrada_em timestamptz,
    encerrada_por uuid
  );
  create table public.auditoria_conciliacao (
    id bigint generated always as identity primary key,
    conciliado_por uuid not null,
    txid text not null,
    quantidade integer not null,
    criado_em timestamptz not null default now()
  );
  insert into public.perfis (id, email, papel, acesso_financeiro) values
    ('${dona}', 'dona@exemplo.test', 'owner', true),
    ('${superAdmin}', 'super@exemplo.test', 'super_admin', true),
    ('${adminFin}', 'admin-fin@exemplo.test', 'admin', true),
    ('${adminSemFin}', 'admin-sem@exemplo.test', 'admin', false),
    ('${cliente}', 'cliente@exemplo.test', 'cliente', false),
    ('${alvo}', 'alvo@exemplo.test', 'cliente', false);
  insert into public.proprietaria (id, usuario_id) values (1, '${dona}');
  insert into auth.sessions (id, user_id) values
    ('${sessaoDona}', '${dona}'),
    ('${sessaoSuper}', '${superAdmin}'),
    ('${sessaoAdminFin}', '${adminFin}'),
    ('${sessaoAdminSem}', '${adminSemFin}'),
    ('${sessaoCliente}', '${cliente}'),
    ('${sessaoAlvo}', '${alvo}');
  insert into public.atividades (id, titulo, preco, arquivo)
  values ('material-ficticio', 'Material fictício', 4.90, 'material.pdf');
  insert into public.pedidos (usuario_id, atividade_id, titulo, valor, txid, status, legado)
  values ('${cliente}', 'material-ficticio', 'Material fictício', 4.90, 'legado-ficticio-001', 'pago', true);
  insert into public.cobrancas (usuario_id, txid, valor_bruto, status)
  values ('${cliente}', 'legado-ficticio-001', 4.90, 'pago');
  insert into public.controle_conciliacao (id, aberta) values (1, true);
  create or replace function public.id_proprietaria()
  returns uuid language sql stable as $$
    select usuario_id from public.proprietaria where id = 1
  $$;
  create or replace function public.proteger_cargo()
  returns trigger language plpgsql as $$
  begin
    if new.papel is not distinct from old.papel
       and new.acesso_financeiro is not distinct from old.acesso_financeiro then
      return new;
    end if;
    if current_setting('app.alterar_cargo', true) is distinct from 'sim' then
      raise exception 'Cargo protegido.';
    end if;
    return new;
  end $$;
  create trigger proteger_cargo before update on public.perfis
  for each row execute function public.proteger_cargo();
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant execute on function auth.jwt() to anon, authenticated;
  alter table public.cobrancas enable row level security;
  alter table public.cobrancas force row level security;
  grant select on public.cobrancas to authenticated;
`);

await db.exec(arquivo("migracao-sessao-ativa.sql"));
await db.exec(arquivo("migracao-exigir-sessao-admin.sql"));
await db.exec(arquivo("migracao-aal2-admin.sql"));
await db.exec(arquivo("migracao-aal1-catalogo.sql"));
await db.exec(`
  create policy "financeiro le cobrancas"
    on public.cobrancas for select to authenticated
    using (public.pode_ver_financeiro());
`);

async function entrar(claims) {
  await db.exec("reset role");
  if (!claims) {
    await db.exec("select set_config('request.jwt.claims', '', false)");
    return;
  }
  await db.exec(`select set_config('request.jwt.claims', '${JSON.stringify(claims).replaceAll("'", "''")}', false)`);
}

async function como(papel, claims) {
  await entrar(claims);
  if (papel) await db.exec(`set role ${papel}`);
}

async function um(sql) {
  const resultado = await db.query(sql);
  return resultado.rows[0];
}

async function falha(sql) {
  try {
    await db.query(sql);
  } catch (erro) {
    return String(erro.message || erro);
  }
  throw new Error(`deveria falhar: ${sql.slice(0, 90)}`);
}

async function papelDe(id) {
  await db.exec("reset role");
  return (await um(`select papel, acesso_financeiro from public.perfis where id = '${id}'`));
}

const proposta = arquivo("migracao-aal1-admin.sql");
assert.doesNotMatch(proposta, /->> 'aal'/);
assert.doesNotMatch(proposta, /create or replace function public\.(sou_admin|confirmar_pix|listar_conciliacao|conciliar_pedido|encerrar_conciliacao|resumo_conciliacao)/);
assert.match(proposta, /sessao_ainda_valida\(\)/);

await entrar({ sub: dona, aal: "aal1", session_id: sessaoDona, iat: agora });
assert.equal((await um("select public.sou_admin() as ok")).ok, true);
assert.equal((await um("select public.pode_ver_financeiro() as ok")).ok, false);
assert.equal((await um("select public.motivo_proprietaria() as motivo")).motivo, "Confirme o segundo fator para continuar.");
assert.match(await falha("select * from public.historico_permissoes()"), /segundo fator/);
assert.match(await falha("select * from public.listar_conciliacao()"), /segundo fator/);

await db.exec(proposta);

await entrar({ sub: dona, aal: "aal1", session_id: sessaoDona, iat: agora });
assert.equal((await um("select public.sou_admin() as ok")).ok, true);
assert.equal((await um("select public.pode_ver_financeiro() as ok")).ok, true);
assert.equal((await um("select public.motivo_proprietaria() as motivo")).motivo, "");
assert.equal((await um("select count(*)::int as total from public.historico_permissoes()")).total >= 0, true);
assert.equal((await um("select count(*)::int as total from public.listar_conciliacao()")).total, 1);
assert.equal((await um("select public.resumo_conciliacao() as resumo")).resumo.pendentes, 1);
await como("authenticated", { sub: dona, aal: "aal1", session_id: sessaoDona, iat: agora });
assert.equal((await um("select count(*)::int as total from public.cobrancas")).total, 1);
await db.exec("reset role");

let promocao = await um(`select public.definir_papel('${alvo}', 'admin') as resultado`);
assert.equal(promocao.resultado.ok, true);
assert.equal((await papelDe(alvo)).papel, "admin");
promocao = await um(`select public.definir_financeiro('${alvo}', true) as resultado`);
assert.equal(promocao.resultado.ok, true);
assert.equal((await papelDe(alvo)).acesso_financeiro, true);
promocao = await um(`select public.definir_papel('${dona}', 'admin') as resultado`);
assert.equal(promocao.resultado.ok, false);
assert.match(promocao.resultado.mensagem, /próprio cargo|proprietária/);
assert.equal((await papelDe(dona)).papel, "owner");
promocao = await um(`select public.definir_papel('${alvo}', 'cliente') as resultado`);
assert.equal(promocao.resultado.ok, true);

const semConfirmar = await um("select public.conciliar_pedido('legado-ficticio-001', false) as resultado");
assert.equal(semConfirmar.resultado.ok, false);
const conciliado = await um("select public.conciliar_pedido('legado-ficticio-001', true) as resultado");
assert.equal(conciliado.resultado.ok, true);
assert.equal((await um("select count(*)::int as total from public.direitos_acesso where revogado_em is null")).total, 1);
const encerrada = await um("select public.encerrar_conciliacao() as resultado");
assert.equal(encerrada.resultado.ok, true);

await entrar({ sub: adminFin, aal: "aal1", session_id: sessaoAdminFin, iat: agora });
assert.equal((await um("select public.sou_admin() as ok")).ok, true);
assert.equal((await um("select public.pode_ver_financeiro() as ok")).ok, true);
assert.equal((await um("select public.motivo_proprietaria() as motivo")).motivo, "Sem permissão.");
assert.match(await falha("select * from public.listar_conciliacao()"), /Sem permissão/);
assert.match(await falha("select * from public.historico_permissoes()"), /Sem permissão/);
promocao = await um(`select public.definir_papel('${alvo}', 'admin') as resultado`);
assert.equal(promocao.resultado.ok, false);
assert.equal(promocao.resultado.mensagem, "Sem permissão.");
promocao = await um(`select public.definir_financeiro('${adminFin}', true) as resultado`);
assert.equal(promocao.resultado.ok, false);
assert.match(promocao.resultado.mensagem, /próprio cargo/);
await como("authenticated", { sub: adminFin, aal: "aal1", session_id: sessaoAdminFin, iat: agora });
assert.equal((await um("select count(*)::int as total from public.cobrancas")).total, 1);
await db.exec("reset role");

await entrar({ sub: adminSemFin, aal: "aal1", session_id: sessaoAdminSem, iat: agora });
assert.equal((await um("select public.sou_admin() as ok")).ok, true);
assert.equal((await um("select public.pode_ver_financeiro() as ok")).ok, false);
promocao = await um(`select public.definir_papel('${adminSemFin}', 'super_admin') as resultado`);
assert.equal(promocao.resultado.ok, false);
assert.equal((await papelDe(adminSemFin)).papel, "admin");
await como("authenticated", { sub: adminSemFin, aal: "aal1", session_id: sessaoAdminSem, iat: agora });
assert.equal((await um("select count(*)::int as total from public.cobrancas")).total, 0);
await db.exec("reset role");

await entrar({ sub: superAdmin, aal: "aal1", session_id: sessaoSuper, iat: agora });
assert.equal((await um("select public.pode_ver_financeiro() as ok")).ok, true);
assert.equal((await um("select public.motivo_proprietaria() as motivo")).motivo, "Sem permissão.");
promocao = await um(`select public.definir_papel('${alvo}', 'admin') as resultado`);
assert.equal(promocao.resultado.ok, true);
promocao = await um(`select public.definir_papel('${dona}', 'admin') as resultado`);
assert.equal(promocao.resultado.ok, false);
assert.equal((await papelDe(dona)).papel, "owner");
promocao = await um(`select public.definir_papel('${alvo}', 'super_admin') as resultado`);
assert.equal(promocao.resultado.ok, false);
assert.match(promocao.resultado.mensagem, /proprietária altera Super Admin/);
promocao = await um(`select public.definir_papel('${alvo}', 'cliente') as resultado`);
assert.equal(promocao.resultado.ok, true);

await entrar({ sub: cliente, aal: "aal1", session_id: sessaoCliente, iat: agora });
assert.equal((await um("select public.sou_admin() as ok")).ok, false);
assert.equal((await um("select public.pode_ver_financeiro() as ok")).ok, false);
promocao = await um(`select public.definir_papel('${cliente}', 'admin') as resultado`);
assert.equal(promocao.resultado.ok, false);
assert.equal((await papelDe(cliente)).papel, "cliente");
assert.match(await falha("select * from public.listar_conciliacao()"), /Sem permissão/);
await como("authenticated", { sub: cliente, aal: "aal1", session_id: sessaoCliente, iat: agora });
assert.equal((await um("select count(*)::int as total from public.cobrancas")).total, 0);
await db.exec("reset role");

await entrar({ sub: dona, aal: "aal1", session_id: sessaoDona, iat: agora });
await db.exec(`delete from auth.sessions where id = '${sessaoDona}'`);
assert.equal((await um("select public.sou_admin() as ok")).ok, false);
assert.equal((await um("select public.pode_ver_financeiro() as ok")).ok, false);
assert.equal((await um("select public.motivo_proprietaria() as motivo")).motivo, "Esta sessão não está mais ativa.");
promocao = await um(`select public.definir_papel('${alvo}', 'admin') as resultado`);
assert.equal(promocao.resultado.mensagem, "Esta sessão não está mais ativa.");
assert.equal((await papelDe(alvo)).papel, "cliente");
await db.exec(`insert into auth.sessions (id, user_id) values ('${sessaoDona}', '${dona}')`);

await db.exec(`update auth.sessions set not_after = now() - interval '1 minute' where id = '${sessaoAdminFin}'`);
await entrar({ sub: adminFin, aal: "aal1", session_id: sessaoAdminFin, iat: agora });
assert.equal((await um("select public.sessao_ainda_valida() as ok")).ok, false);
assert.equal((await um("select public.pode_ver_financeiro() as ok")).ok, false);
await db.exec(`update auth.sessions set not_after = null where id = '${sessaoAdminFin}'`);

await entrar(null);
await db.exec("set role anon");
await assert.rejects(() => db.query("select public.sou_admin()"), /permission denied/);
await assert.rejects(() => db.query("select public.pode_ver_financeiro()"), /permission denied/);
await assert.rejects(() => db.query(`select public.definir_papel('${alvo}', 'admin')`), /permission denied/);
await db.exec("reset role");

await db.exec(arquivo("reverter-aal1-admin.sql"));
await entrar({ sub: dona, aal: "aal1", session_id: sessaoDona, iat: agora });
assert.equal((await um("select public.sou_admin() as ok")).ok, true);
assert.equal((await um("select public.pode_ver_financeiro() as ok")).ok, false);
assert.equal((await um("select public.motivo_proprietaria() as motivo")).motivo, "Confirme o segundo fator para continuar.");
await entrar({ sub: dona, aal: "aal2", session_id: sessaoDona, iat: agora });
assert.equal((await um("select public.pode_ver_financeiro() as ok")).ok, true);
assert.equal((await um("select public.motivo_proprietaria() as motivo")).motivo, "");

console.log("ok administração AAL1 isolada");
