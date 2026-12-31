import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const downloadNovo = readFileSync(new URL("../supabase/functions/link-download/index.ts", import.meta.url), "utf8");
const downloadAntigo = `
  const { data: cadastro } = await usuario.from("atividades").select("arquivo").eq("id", atividade).maybeSingle();
`;
const migracao = readFileSync(new URL("../supabase/migracao-preservar-acervo.sql", import.meta.url), "utf8");
const rollback = readFileSync(new URL("../supabase/reverter-preservar-acervo.sql", import.meta.url), "utf8");

assert.match(downloadNovo, /arquivo_para_download/);
assert.match(downloadNovo, /from\("atividades"\)\.select\("arquivo"\)/);
assert.match(downloadNovo, /PGRST202/);
assert.match(downloadAntigo, /from\("atividades"\)\.select\("arquivo"\)/);

assert.match(migracao, /create or replace function public\.arquivo_para_download/);
assert.match(migracao, /create or replace function public\.materiais_adquiridos/);
assert.match(migracao, /from public\.atividades/);
assert.match(migracao, /arquivo/);
assert.doesNotMatch(migracao, /drop function if exists public\.pode_baixar/);
assert.doesNotMatch(migracao, /alter table public\.atividades drop column arquivo/);
assert.doesNotMatch(migracao, /delete from public\.pedidos|delete from public\.direitos_acesso|delete from public\.cobrancas/);
assert.doesNotMatch(migracao, /drop policy.*atividades a vista/);

assert.match(rollback, /create or replace function public\.apagar_atividade_sem_venda/);
assert.match(rollback, /A atividade saiu do catálogo/);
assert.doesNotMatch(rollback, /delete from public\.pedidos|delete from public\.direitos_acesso|drop table/i);

console.log("ok compatibilidade download 3.2.0");
