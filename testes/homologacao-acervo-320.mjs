import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const permanente = "/Users/viniciusrodriguesalves/Documents/Projetos/homologacao-inclusao";
const raiz = new URL("..", import.meta.url).pathname;
const PRODUCAO = "cjuiineqxulejxzlljjm";
const evidencias = [];

function registrar(nome, ok, detalhe) {
  evidencias.push({ nome, ok, detalhe });
  if (!ok) throw new Error(`${nome}: ${detalhe}`);
  console.log(`ok ${nome}`);
}

function lerJson(caminho) {
  return JSON.parse(readFileSync(caminho, "utf8"));
}

function psql(sql) {
  return execFileSync(
    "docker",
    ["exec", "-i", "supabase_db_professora-leticia", "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-q", "-t", "-A"],
    { input: sql, encoding: "utf8" },
  ).trim();
}

function psqlArquivo(nome) {
  execFileSync(
    "docker",
    ["exec", "-i", "supabase_db_professora-leticia", "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1"],
    { input: readFileSync(join(raiz, "supabase", nome), "utf8"), encoding: "utf8" },
  );
}

async function http(url, opcoes = {}) {
  const resposta = await fetch(url, opcoes);
  const texto = await resposta.text();
  let json = null;
  try {
    json = texto ? JSON.parse(texto) : null;
  } catch {
    json = null;
  }
  return { status: resposta.status, json, texto, headers: resposta.headers };
}

function cabecalhos(anon, token) {
  return {
    apikey: anon,
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

async function entrar(api, anon, email, senha) {
  const sessao = await http(`${api}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: anon, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: senha }),
  });
  assert.equal(sessao.status, 200, `login ${email}`);
  assert.ok(sessao.json?.access_token, `token ${email}`);
  return sessao.json;
}

async function rpc(api, anon, token, nome, corpo = {}) {
  return http(`${api}/rest/v1/rpc/${nome}`, {
    method: "POST",
    headers: { ...cabecalhos(anon, token), Prefer: "return=representation" },
    body: JSON.stringify(corpo),
  });
}

async function baixar(api, anon, token, atividade) {
  return http(`${api}/functions/v1/link-download`, {
    method: "POST",
    headers: cabecalhos(anon, token),
    body: JSON.stringify({ atividade }),
  });
}

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function payloadJwt(token) {
  const parte = String(token || "").split(".")[1] || "";
  return JSON.parse(Buffer.from(parte, "base64url").toString("utf8"));
}

const CAPA_SUITE = "arquivada-com-compra.png";
const CAPA_SUITE_URL = `http://127.0.0.1:54321/storage/v1/object/public/capas/${CAPA_SUITE}`;
const PNG_SUITE = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

async function apagarCapaDaSuite(api, servico) {
  await fetch(`${api}/storage/v1/object/capas/${CAPA_SUITE}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${servico}`, apikey: servico },
  });
}

async function gravarCapaDaSuite(api, servico) {
  const envio = await fetch(`${api}/storage/v1/object/capas/${CAPA_SUITE}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${servico}`,
      apikey: servico,
      "Content-Type": "image/png",
      "x-upsert": "true",
    },
    body: PNG_SUITE,
  });
  if (!envio.ok) throw new Error(`falha ao gravar a capa da suíte: ${envio.status}`);
  psql(`
    update public.atividades
    set capa = '${CAPA_SUITE_URL}'
    where id = 'arquivada-com-compra';
  `);
}

function prepararMassaDaSuite() {
  const funcoes = psql("select count(*) from pg_proc where proname in ('arquivo_para_download','materiais_adquiridos')");
  if (funcoes !== "2") psqlArquivo("migracao-preservar-acervo.sql");
  psql(`
    delete from public.direitos_acesso where txid in ('HOMOLOG-PDF-AUSENTE', 'HOMOLOG-CARRINHO');
    delete from public.pedidos where txid = 'HOMOLOG-CARRINHO';
    update public.atividades set arquivada_em = null where id = 'publicada-demo';
    update public.atividades
    set arquivada_em = coalesce(arquivada_em, now())
    where id in ('arquivada-com-compra', 'arquivada-sem-compra');
    update public.atividades set capa = '' where id = 'arquivada-com-compra';
  `);
}

async function restaurarCapaVisualDaSuite(api, servico) {
  await gravarCapaDaSuite(api, servico);
}

async function main() {
  const status = lerJson(join(permanente, "status-local.json"));
  const contas = lerJson(join(permanente, "contas.json"));
  const api = status.API_URL;
  const anon = status.ANON_KEY || status.PUBLISHABLE_KEY;
  const servico = status.SERVICE_ROLE_KEY || status.SECRET_KEY;
  if (!String(api).startsWith("http://127.0.0.1:54321")) throw new Error("API fora do ambiente local.");
  if (JSON.stringify(status).includes(PRODUCAO)) throw new Error("Status local apontou para produção.");
  if (!servico) throw new Error("Chave local de serviço ausente.");
  prepararMassaDaSuite();
  await apagarCapaDaSuite(api, servico);

  const mapa = Object.fromEntries(contas.contas.map((c) => [c.chave, c]));
  const sessoes = {};
  for (const chave of Object.keys(mapa)) {
    sessoes[chave] = await entrar(api, anon, mapa[chave].email, contas.senha);
  }
  registrar("login de cliente e administrador", true, "seis contas locais autenticadas");

  const perfilAdmin = await http(`${api}/rest/v1/perfis?select=papel,email&id=eq.${sessoes.admin.user.id}`, {
    headers: cabecalhos(anon, sessoes.admin.access_token),
  });
  registrar("login administrador", perfilAdmin.json?.[0]?.papel === "admin", perfilAdmin.json?.[0]?.papel || "sem papel");

  const perfilDona = await http(`${api}/rest/v1/perfis?select=papel&id=eq.${sessoes.proprietaria.user.id}`, {
    headers: cabecalhos(anon, sessoes.proprietaria.access_token),
  });
  registrar("login proprietaria", perfilDona.json?.[0]?.papel === "owner", perfilDona.json?.[0]?.papel || "sem papel");

  const biblioteca = await rpc(api, anon, sessoes.compra.access_token, "materiais_adquiridos");
  const idsBiblioteca = (biblioteca.json || []).map((item) => item.id).sort();
  registrar(
    "biblioteca de materiais adquiridos",
    biblioteca.status === 200 && idsBiblioteca.includes("publicada-demo") && idsBiblioteca.includes("arquivada-com-compra"),
    idsBiblioteca.join(","),
  );

  const publicado = await baixar(api, anon, sessoes.compra.access_token, "publicada-demo");
  registrar("download de atividade publicada", publicado.status === 200 && publicado.json?.ok === true && publicado.json?.expiraEm === 120, String(publicado.status));
  const hostAssinado = new URL(publicado.json.url).hostname;
  registrar("link assinado aponta para o Storage local", hostAssinado === "127.0.0.1", hostAssinado);
  const pdfPublicado = await fetch(publicado.json.url);
  registrar("PDF publicado acessivel pelo link assinado", pdfPublicado.ok, String(pdfPublicado.status));

  const arquivado = await baixar(api, anon, sessoes.compra.access_token, "arquivada-com-compra");
  registrar("download de atividade arquivada com direito ativo", arquivado.status === 200 && arquivado.json?.ok === true, String(arquivado.status));

  const semCompra = await baixar(api, anon, sessoes.semCompra.access_token, "publicada-demo");
  registrar("bloqueio de cliente sem compra", semCompra.status === 403, String(semCompra.status));

  const revogado = await baixar(api, anon, sessoes.revogado.access_token, "publicada-demo");
  registrar("bloqueio de direito revogado", revogado.status === 403, String(revogado.status));

  const isolamento = await baixar(api, anon, sessoes.isolamento.access_token, "publicada-demo");
  const bibliotecaIsolada = await rpc(api, anon, sessoes.isolamento.access_token, "materiais_adquiridos");
  const idsIsolados = (bibliotecaIsolada.json || []).map((item) => item.id);
  registrar(
    "isolamento entre clientes",
    isolamento.status === 403 && !idsIsolados.includes("publicada-demo") && !idsIsolados.includes("arquivada-com-compra"),
    `${isolamento.status}:${idsIsolados.join(",")}`,
  );

  const pedidosIsolados = await http(`${api}/rest/v1/pedidos?select=txid,atividade_id,usuario_id`, {
    headers: cabecalhos(anon, sessoes.isolamento.access_token),
  });
  const vazou = (pedidosIsolados.json || []).some((p) => p.usuario_id === sessoes.compra.user.id);
  registrar("RLS impede leitura de pedidos alheios", pedidosIsolados.status === 200 && !vazou, String((pedidosIsolados.json || []).length));

  const tokenAssinado = new URL(publicado.json.url).searchParams.get("token");
  const claims = payloadJwt(tokenAssinado);
  const validade = Number(claims.exp) - Number(claims.iat || Math.floor(Date.now() / 1000));
  registrar("validade declarada de 120 segundos", publicado.json.expiraEm === 120 && validade >= 110 && validade <= 130, String(validade));
  await esperar(121000);
  const expirado = await fetch(publicado.json.url);
  registrar("link assinado expira apos 120 segundos", !expirado.ok, String(expirado.status));

  const pedidosAntes = Number(psql("select count(*) from public.pedidos"));
  const direitosAntes = Number(psql("select count(*) from public.direitos_acesso"));
  const pagosAntes = Number(psql("select count(*) from public.pedidos where status = 'pago'"));

  const arquivo = await rpc(api, anon, sessoes.proprietaria.access_token, "arquivar_atividade", { atividade: "publicada-demo" });
  registrar("arquivamento", arquivo.json?.ok === true, arquivo.json?.mensagem || String(arquivo.status));
  const aindaBaixa = await baixar(api, anon, sessoes.compra.access_token, "publicada-demo");
  registrar("download permanece apos arquivar", aindaBaixa.status === 200, String(aindaBaixa.status));

  const republica = await rpc(api, anon, sessoes.proprietaria.access_token, "restaurar_atividade", { atividade: "publicada-demo" });
  registrar("republicacao", republica.json?.ok === true, republica.json?.mensagem || String(republica.status));

  const exclusao = await rpc(api, anon, sessoes.proprietaria.access_token, "apagar_atividade_sem_venda", { atividade: "arquivada-com-compra" });
  registrar(
    "bloqueio de exclusao fisica com compras vinculadas",
    exclusao.json?.ok === false,
    exclusao.json?.mensagem || String(exclusao.status),
  );
  const aindaExiste = psql("select count(*) from public.atividades where id = 'arquivada-com-compra'");
  registrar("cadastro arquivado permanece", aindaExiste === "1", aindaExiste);

  const pedidosDepois = Number(psql("select count(*) from public.pedidos"));
  const direitosDepois = Number(psql("select count(*) from public.direitos_acesso"));
  const pagosDepois = Number(psql("select count(*) from public.pedidos where status = 'pago'"));
  registrar(
    "preservacao de pedidos e pagamentos",
    pedidosAntes === pedidosDepois && direitosAntes === direitosDepois && pagosAntes === pagosDepois,
    `${pedidosDepois}/${pagosDepois}/${direitosDepois}`,
  );

  const pendente = await http(`${api}/rest/v1/pedidos?select=txid,status,atividade_id&txid=eq.HOMOLOG-PENDENTE`, {
    headers: cabecalhos(anon, sessoes.isolamento.access_token),
  });
  const baixaPendente = await baixar(api, anon, sessoes.isolamento.access_token, "pedido-pendente");
  registrar(
    "pagamento pendente simulado",
    pendente.json?.[0]?.status === "aguardando" && baixaPendente.status === 403,
    `${pendente.json?.[0]?.status}:${baixaPendente.status}`,
  );

  const cancelado = await baixar(api, anon, sessoes.revogado.access_token, "pedido-cancelado");
  registrar("pedido cancelado permanece bloqueado", cancelado.status === 403, String(cancelado.status));

  const indisponivelDireito = psql(`
    insert into public.direitos_acesso (usuario_id, atividade_id, txid, origem)
    values ('${sessoes.compra.user.id}', 'pdf-indisponivel', 'HOMOLOG-PDF-AUSENTE', 'cortesia')
    on conflict do nothing;
    select count(*) from public.direitos_acesso where atividade_id = 'pdf-indisponivel';
  `);
  const pdfAusente = await baixar(api, anon, sessoes.compra.access_token, "pdf-indisponivel");
  registrar("PDF indisponivel nao gera download", indisponivelDireito === "1" && pdfAusente.status === 404, String(pdfAusente.status));
  psql("delete from public.direitos_acesso where txid = 'HOMOLOG-PDF-AUSENTE'");

  let compraArquivada = "falhou";
  try {
    psql(`
      insert into public.pedidos (usuario_id, atividade_id, titulo, valor, txid, status)
      values ('${sessoes.semCompra.user.id}', 'arquivada-sem-compra', 'Carrinho antigo', 5.00, 'HOMOLOG-CARRINHO', 'aguardando');
    `);
    compraArquivada = "inseriu";
  } catch (erro) {
    compraArquivada = String(erro.stderr || erro.message || erro);
  }
  registrar("carrinho antigo nao compra atividade arquivada", /não está mais à venda|nao esta mais a venda/i.test(compraArquivada), compraArquivada.slice(0, 120));

  const capaAntes = psql("select coalesce(capa,'') from public.atividades where id = 'arquivada-com-compra'");
  const envioCapa = await fetch(`${api}/storage/v1/object/capas/${CAPA_SUITE}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${servico}`, apikey: servico, "Content-Type": "image/png", "x-upsert": "true" },
    body: PNG_SUITE,
  });
  psql(`
    update public.atividades
    set capa = '${CAPA_SUITE_URL}'
    where id = 'arquivada-com-compra' and coalesce(trim(capa), '') = '';
  `);
  const capaDepois = psql("select capa from public.atividades where id = 'arquivada-com-compra'");
  const bibliotecaCapa = await rpc(api, anon, sessoes.compra.access_token, "materiais_adquiridos");
  const itemCapa = (bibliotecaCapa.json || []).find((item) => item.id === "arquivada-com-compra");
  registrar(
    "recuperacao de capas",
    capaAntes === "" && envioCapa.ok && capaDepois.includes("127.0.0.1:54321") && String(itemCapa?.capa || "").includes("arquivada-com-compra.png"),
    capaDepois,
  );

  const arquivo311 = await http(`${api}/rest/v1/atividades?select=arquivo&id=eq.arquivada-com-compra`, {
    headers: cabecalhos(anon, sessoes.compra.access_token),
  });
  const arquivo311Publicado = await http(`${api}/rest/v1/atividades?select=arquivo&id=eq.publicada-demo`, {
    headers: cabecalhos(anon, sessoes.compra.access_token),
  });
  const download311Publicado = await baixar(api, anon, sessoes.compra.access_token, "publicada-demo");
  registrar(
    "compatibilidade da migration com o frontend 3.1.1",
    (arquivo311.json || []).length === 0 && arquivo311Publicado.json?.[0]?.arquivo === "publicada-demo.pdf" && download311Publicado.status === 200,
    `arquivada_visivel=${(arquivo311.json || []).length}; publicada=${arquivo311Publicado.json?.[0]?.arquivo || ""}`,
  );

  const site311 = readFileSync(join(permanente, "site-311", "js", "sessao.js"), "utf8");
  registrar("frontend 3.1.1 ainda consulta arquivoDa antes do download", site311.includes("arquivoDa(atividadeId)"), "arquivoDa presente");

  psqlArquivo("reverter-preservar-acervo.sql");
  const funcoesRollback = psql("select count(*) from pg_proc where proname in ('arquivo_para_download','materiais_adquiridos')");
  const pedidosRollback = Number(psql("select count(*) from public.pedidos"));
  registrar("rollback remove funcoes novas e preserva pedidos", funcoesRollback === "0" && pedidosRollback === pedidosAntes, `${funcoesRollback}/${pedidosRollback}`);

  const exclusaoSemVenda = await rpc(api, anon, sessoes.proprietaria.access_token, "apagar_atividade_sem_venda", { atividade: "arquivada-com-compra" });
  registrar("rollback ainda bloqueia exclusao com venda", exclusaoSemVenda.json?.ok === false, exclusaoSemVenda.json?.mensagem || String(exclusaoSemVenda.status));

  psqlArquivo("migracao-preservar-acervo.sql");
  const funcoesReaplicadas = psql("select count(*) from pg_proc where proname in ('arquivo_para_download','materiais_adquiridos')");
  let downloadAposReaplicar = { status: 0 };
  for (let tentativa = 0; tentativa < 12; tentativa += 1) {
    downloadAposReaplicar = await baixar(api, anon, sessoes.compra.access_token, "arquivada-com-compra");
    if (downloadAposReaplicar.status === 200) break;
    await esperar(500);
  }
  registrar("reaplicacao da migration restaura download arquivado", funcoesReaplicadas === "2" && downloadAposReaplicar.status === 200, String(downloadAposReaplicar.status));

  const configRepo = readFileSync(join(raiz, "js", "supabase-config.js"), "utf8");
  const configLocal = readFileSync(join(permanente, "site", "js", "supabase-config.js"), "utf8");
  registrar("frontend de homologacao usa somente o Supabase local", configLocal.includes("127.0.0.1:54321") && !configLocal.includes(PRODUCAO), "config local");
  registrar("repositorio de producao permanece apontando ao projeto publicado", configRepo.includes(PRODUCAO), "config do repositorio intacta");

  await restaurarCapaVisualDaSuite(api, servico);
  psql("delete from public.direitos_acesso where txid in ('HOMOLOG-PDF-AUSENTE', 'HOMOLOG-CARRINHO')");
  psql("delete from public.pedidos where txid = 'HOMOLOG-CARRINHO'");

  mkdirSync(join(permanente, "evidencias"), { recursive: true });
  writeFileSync(
    join(permanente, "evidencias", "testes-autenticados.json"),
    `${JSON.stringify({ executadoEm: new Date().toISOString(), total: evidencias.length, evidencias }, null, 2)}\n`,
  );
  console.log(`homologacao autenticada ok: ${evidencias.length}`);
}

main().catch(async (erro) => {
  try {
    const status = lerJson(join(permanente, "status-local.json"));
    const api = status.API_URL;
    const servico = status.SERVICE_ROLE_KEY || status.SECRET_KEY;
    prepararMassaDaSuite();
    if (String(api).startsWith("http://127.0.0.1:54321") && servico) {
      await restaurarCapaVisualDaSuite(api, servico);
    }
    psqlArquivo("migracao-preservar-acervo.sql");
    psql("update public.atividades set arquivada_em = null where id = 'publicada-demo'");
  } catch {
    // a falha original permanece
  }
  mkdirSync(join(permanente, "evidencias"), { recursive: true });
  writeFileSync(
    join(permanente, "evidencias", "testes-autenticados.json"),
    `${JSON.stringify({ executadoEm: new Date().toISOString(), falha: String(erro.message || erro), evidencias }, null, 2)}\n`,
  );
  console.error(erro.message || erro);
  process.exit(1);
});
