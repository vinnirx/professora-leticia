import { execFileSync, spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const raiz = new URL("..", import.meta.url).pathname;
const permanente = "/Users/viniciusrodriguesalves/Documents/Projetos/homologacao-inclusao";
const sqlDir = join(raiz, "supabase");
const PRODUCAO = "cjuiineqxulejxzlljjm";

const contas = [
  { chave: "proprietaria", email: "proprietaria.homolog@example.invalid", nome: "Proprietaria Homolog", papel: "owner" },
  { chave: "admin", email: "admin.homolog@example.invalid", nome: "Admin Homolog", papel: "admin" },
  { chave: "compra", email: "cliente.compra.homolog@example.invalid", nome: "Cliente Compra", papel: "cliente" },
  { chave: "semCompra", email: "cliente.sem.compra.homolog@example.invalid", nome: "Cliente Sem Compra", papel: "cliente" },
  { chave: "revogado", email: "cliente.revogado.homolog@example.invalid", nome: "Cliente Revogado", papel: "cliente" },
  { chave: "isolamento", email: "cliente.isolamento.homolog@example.invalid", nome: "Cliente Isolamento", papel: "cliente" },
];

function garantirPasta() {
  mkdirSync(join(permanente, "evidencias"), { recursive: true });
  mkdirSync(join(permanente, "sql"), { recursive: true });
  mkdirSync(join(permanente, "site"), { recursive: true });
  mkdirSync(join(permanente, "site-311"), { recursive: true });
}

function statusLocal() {
  const bruto = execFileSync("supabase", ["status", "-o", "json"], {
    cwd: raiz,
    encoding: "utf8",
    env: { ...process.env, SUPABASE_TELEMETRY_DISABLED: "1" },
  });
  const dados = JSON.parse(bruto.slice(bruto.indexOf("{")));
  if (!String(dados.API_URL || "").startsWith("http://127.0.0.1:54321")) {
    throw new Error("A API local não está em 127.0.0.1:54321.");
  }
  writeFileSync(join(permanente, "status-local.json"), `${JSON.stringify(dados, null, 2)}\n`);
  chmodSync(join(permanente, "status-local.json"), 0o600);
  return dados;
}

function psql(sql) {
  return execFileSync(
    "docker",
    ["exec", "-i", "supabase_db_professora-leticia", "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-t", "-A"],
    { input: sql, encoding: "utf8" },
  ).trim();
}

function psqlArquivo(caminho, transformar) {
  let sql = readFileSync(caminho, "utf8");
  if (transformar) sql = transformar(sql);
  execFileSync(
    "docker",
    ["exec", "-i", "supabase_db_professora-leticia", "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1"],
    { input: sql, encoding: "utf8" },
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
  return { status: resposta.status, json, texto };
}

async function criarUsuario(api, servico, conta, senha) {
  const criado = await http(`${api}/auth/v1/admin/users`, {
    method: "POST",
    headers: { Authorization: `Bearer ${servico}`, apikey: servico, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: conta.email,
      password: senha,
      email_confirm: true,
      user_metadata: { nome: conta.nome },
    }),
  });
  if (criado.status >= 300 && !/already|registered|exists/i.test(criado.texto)) {
    throw new Error(`falha ao criar ${conta.chave}: ${criado.status}`);
  }
  const sessao = await http(`${api}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: servico, "Content-Type": "application/json" },
    body: JSON.stringify({ email: conta.email, password: senha }),
  });
  if (!sessao.json?.user?.id) throw new Error(`sem sessão local para ${conta.chave}`);
  return sessao.json.user.id;
}

function pdfMinimo(titulo) {
  return Buffer.from(`%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]/Contents 4 0 R>>endobj\n4 0 obj<</Length 44>>stream\nBT /F1 12 Tf 20 100 Td (${titulo}) Tj ET\nendstream\nendobj\ntrailer<</Root 1 0 R>>\n%%EOF\n`);
}

function pngMinimo() {
  return Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  );
}

async function enviarStorage(api, servico, bucket, caminho, bytes, tipo) {
  const resposta = await fetch(`${api}/storage/v1/object/${bucket}/${caminho}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${servico}`,
      apikey: servico,
      "Content-Type": tipo,
      "x-upsert": "true",
    },
    body: bytes,
  });
  if (!resposta.ok) throw new Error(`storage ${bucket}/${caminho}: ${resposta.status}`);
}

function copiarSite(destino, origemGit) {
  rmSync(destino, { recursive: true, force: true });
  mkdirSync(destino, { recursive: true });
  const incluir = [
    "index.html", "atividade.html", "admin.html", "entrar.html", "minhas.html",
    "previa-conta-321.html", "previa-3-2-1-indice.html", "previa-3-2-2-indice.html",
    "css", "js", "img", "ajuda", "atividades", "criar-conta", "diagnostico-sessao",
    "entrar", "gerenciar", "manual", "minha-conta", "privacidade", "recuperar-senha",
    "reembolso", "termos", "version.json",
  ];
  if (origemGit) {
    for (const nome of incluir) {
      try {
        const tipo = execFileSync("git", ["cat-file", "-t", `${origemGit}:${nome}`], { cwd: raiz, encoding: "utf8" }).trim();
        if (tipo === "tree") {
          mkdirSync(join(destino, nome), { recursive: true });
          const lista = execFileSync("git", ["ls-tree", "-r", "--name-only", origemGit, nome], { cwd: raiz, encoding: "utf8" })
            .split("\n")
            .filter(Boolean);
          for (const arquivo of lista) {
            mkdirSync(join(destino, arquivo, ".."), { recursive: true });
            writeFileSync(join(destino, arquivo), execFileSync("git", ["show", `${origemGit}:${arquivo}`], { cwd: raiz }));
          }
        } else {
          writeFileSync(join(destino, nome), execFileSync("git", ["show", `${origemGit}:${nome}`], { cwd: raiz }));
        }
      } catch {
        // arquivo ausente naquela versão
      }
    }
    return;
  }
  for (const nome of incluir) {
    const origem = join(raiz, nome);
    if (existsSync(origem)) cpSync(origem, join(destino, nome), { recursive: true });
  }
}

function gravarConfigLocal(destino, api, chave) {
  const arquivo = join(destino, "js", "supabase-config.js");
  writeFileSync(
    arquivo,
    `// Homologação local. Não usar em produção.\nexport const url = ${JSON.stringify(api)};\nexport const chave = ${JSON.stringify(chave)};\n`,
  );
  const texto = readFileSync(arquivo, "utf8");
  if (texto.includes(PRODUCAO) || !texto.includes("127.0.0.1:54321")) {
    throw new Error("A configuração local apontou para um destino inválido.");
  }
}

function adaptarCspLocal(destino) {
  const arquivos = execFileSync("find", [destino, "-name", "*.html"], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean);
  for (const nome of arquivos) {
    const html = readFileSync(nome, "utf8");
    const ajustado = html
      .replace(/https:\/\/\*\.supabase\.co\s*/g, "")
      .replace(/img-src ([^;]+)/g, (_, lista) => {
        const limpa = lista.replace(/\s+/g, " ").trim();
        return limpa.includes("http://127.0.0.1:54321")
          ? `img-src ${limpa}`
          : `img-src ${limpa} http://127.0.0.1:54321`;
      })
      .replace(/connect-src ([^;]+)/g, (_, lista) => {
        const limpa = lista.replace(/\s+/g, " ").trim();
        return limpa.includes("http://127.0.0.1:54321")
          ? `connect-src ${limpa}`
          : `connect-src ${limpa} http://127.0.0.1:54321`;
      });
    if (ajustado.includes(PRODUCAO) || ajustado.includes("https://*.supabase.co")) {
      throw new Error(`O site de homologação ainda cita a produção: ${nome}`);
    }
    if (/img-src /.test(ajustado) && !/img-src [^;]*http:\/\/127\.0\.0\.1:54321/.test(ajustado)) {
      throw new Error(`A política local de imagens não libera o Storage em ${nome}`);
    }
    writeFileSync(nome, ajustado);
  }
}

function varrerProducao(destino) {
  try {
    const saida = execFileSync("grep", ["-R", "-l", PRODUCAO, destino], { encoding: "utf8" }).trim();
    if (saida) throw new Error("O site de homologação ainda contém referência à produção.");
  } catch (erro) {
    if (erro && typeof erro === "object" && "status" in erro && erro.status === 1) return;
    throw erro;
  }
}

async function atualizarSiteLocal() {
  garantirPasta();
  const status = statusLocal();
  const api = status.API_URL;
  const anon = status.ANON_KEY || status.PUBLISHABLE_KEY;
  if (!anon) throw new Error("Chave local ausente.");
  copiarSite(join(permanente, "site"));
  gravarConfigLocal(join(permanente, "site"), api, anon);
  adaptarCspLocal(join(permanente, "site"));
  varrerProducao(join(permanente, "site"));
  console.log("site de homologação atualizado");
}

async function main() {
  if (process.argv.includes("--somente-site")) {
    await atualizarSiteLocal();
    return;
  }
  garantirPasta();
  const status = statusLocal();
  const api = status.API_URL;
  const anon = status.ANON_KEY || status.PUBLISHABLE_KEY;
  const servico = status.SERVICE_ROLE_KEY || status.SECRET_KEY;
  if (!anon || !servico) throw new Error("Chaves locais ausentes.");

  const senha = `Homolog-${randomBytes(9).toString("base64url")}-9a`;
  const arquivoContas = join(permanente, "contas.json");

  psqlArquivo(join(sqlDir, "esquema.sql"), (sql) =>
    sql
      .replaceAll("leticiapimenteldemacedo@gmail.com", "proprietaria.homolog@example.invalid")
      .replaceAll("vinnirx@gmail.com", "admin.homolog@example.invalid"),
  );
  psql(`
    delete from public.administradores;
    insert into public.administradores (email) values
      ('proprietaria.homolog@example.invalid'),
      ('admin.homolog@example.invalid');
    delete from public.atividades;
  `);

  const ids = {};
  for (const conta of contas) {
    ids[conta.chave] = await criarUsuario(api, servico, conta, senha);
  }

  psqlArquivo(join(sqlDir, "migracao-permissoes.sql"), (sql) =>
    sql.replaceAll("leticiapimenteldemacedo@gmail.com", "proprietaria.homolog@example.invalid"),
  );
  psql(`
    begin;
    select set_config('app.alterar_cargo', 'sim', true);
    update public.perfis set papel = 'admin', acesso_financeiro = true where id = '${ids.admin}';
    select set_config('app.alterar_cargo', '', true);
    commit;
  `);

  for (const arquivo of [
    "migracao-arquivo.sql",
    "migracao-edicao-parcial.sql",
    "migracao-pagamentos.sql",
    "migracao-confirmacao-pedido.sql",
    "migracao-arquivar-atividade.sql",
    "migracao-visibilidade-pedidos.sql",
    "migracao-sessao-ativa.sql",
    "migracao-exigir-sessao-admin.sql",
    "migracao-aal2-admin.sql",
    "migracao-aal1-catalogo.sql",
    "migracao-aal1-admin.sql",
    "migracao-atendimento.sql",
    "migracao-publicada-em.sql",
    "migracao-exclusao-direta.sql",
    "migracao-bloquear-pedido-sem-cobranca.sql",
    "grants-leitura-conciliacao.sql",
  ]) {
    psqlArquivo(join(sqlDir, arquivo));
  }

  psql(`
    update public.controle_conciliacao
    set aberta = false, encerrada_em = now()
    where id = 1;
  `);
  psqlArquivo(join(sqlDir, "migracao-downloads-finais.sql"));

  psql(`
    delete from public.direitos_acesso;
    delete from public.pedidos;
    delete from public.atividades;
    insert into public.atividades (id, titulo, preco, arquivo, resumo, area, capa) values
      ('publicada-demo', 'Atividade publicada de homologação', 5.00, 'publicada-demo.pdf', 'Material fictício publicado.', 'Homologação', 'http://127.0.0.1:54321/storage/v1/object/public/capas/publicada-demo.png'),
      ('arquivada-com-compra', 'Atividade arquivada com compra', 5.00, 'arquivada-com-compra.pdf', 'Material fictício arquivado.', 'Homologação', ''),
      ('arquivada-sem-compra', 'Atividade arquivada sem compra', 5.00, 'arquivada-sem-compra.pdf', 'Material fictício arquivado.', 'Homologação', ''),
      ('pdf-indisponivel', 'Atividade com PDF indisponível', 5.00, 'pdf-indisponivel.pdf', 'Cadastro fictício sem arquivo no Storage.', 'Homologação', 'http://127.0.0.1:54321/storage/v1/object/public/capas/pdf-indisponivel.png'),
      ('pedido-pendente', 'Atividade com pedido pendente', 5.00, 'pedido-pendente.pdf', 'Material fictício com pedido aguardando.', 'Homologação', 'http://127.0.0.1:54321/storage/v1/object/public/capas/pedido-pendente.png'),
      ('pedido-cancelado', 'Atividade com pedido cancelado', 5.00, 'pedido-cancelado.pdf', 'Material fictício com pedido cancelado.', 'Homologação', 'http://127.0.0.1:54321/storage/v1/object/public/capas/pedido-cancelado.png');
  `);

  const pdfs = [
    ["publicada-demo", "publicada-demo.pdf"],
    ["arquivada-com-compra", "arquivada-com-compra.pdf"],
    ["arquivada-sem-compra", "arquivada-sem-compra.pdf"],
    ["pedido-pendente", "pedido-pendente.pdf"],
    ["pedido-cancelado", "pedido-cancelado.pdf"],
  ];
  for (const [id, nome] of pdfs) {
    await enviarStorage(api, servico, "atividades", `${id}/${nome}`, pdfMinimo(id), "application/pdf");
  }
  for (const id of ["publicada-demo", "pdf-indisponivel", "pedido-pendente", "pedido-cancelado"]) {
    await enviarStorage(api, servico, "capas", `${id}.png`, pngMinimo(), "image/png");
  }

  psql(`
    insert into public.pedidos (usuario_id, atividade_id, titulo, valor, txid, status, confirmacao) values
      ('${ids.compra}', 'publicada-demo', 'Atividade publicada de homologação', 5.00, 'HOMOLOG-PUBLICADA', 'pago', 'admin'),
      ('${ids.compra}', 'arquivada-com-compra', 'Atividade arquivada com compra', 5.00, 'HOMOLOG-ARQUIVO', 'pago', 'admin'),
      ('${ids.isolamento}', 'pedido-pendente', 'Atividade com pedido pendente', 5.00, 'HOMOLOG-PENDENTE', 'aguardando', null),
      ('${ids.revogado}', 'pedido-cancelado', 'Atividade com pedido cancelado', 5.00, 'HOMOLOG-CANCELADO', 'cancelado', null),
      ('${ids.revogado}', 'publicada-demo', 'Atividade publicada de homologação', 5.00, 'HOMOLOG-REVOGADO', 'pago', 'admin');
    insert into public.direitos_acesso (usuario_id, atividade_id, txid, origem, revogado_em) values
      ('${ids.compra}', 'publicada-demo', 'HOMOLOG-PUBLICADA', 'compra', null),
      ('${ids.compra}', 'arquivada-com-compra', 'HOMOLOG-ARQUIVO', 'compra', null),
      ('${ids.revogado}', 'publicada-demo', 'HOMOLOG-REVOGADO', 'compra', now());
    update public.atividades
    set arquivada_em = now()
    where id in ('arquivada-com-compra', 'arquivada-sem-compra');
  `);

  psqlArquivo(join(sqlDir, "migracao-preservar-acervo.sql"));
  psql("grant execute on function public.sou_admin() to anon;");

  copiarSite(join(permanente, "site"));
  copiarSite(join(permanente, "site-311"), "14db668f3598500afb7063fdc2c333b0efe7b5e1");
  gravarConfigLocal(join(permanente, "site"), api, anon);
  gravarConfigLocal(join(permanente, "site-311"), api, anon);
  adaptarCspLocal(join(permanente, "site"));
  adaptarCspLocal(join(permanente, "site-311"));
  varrerProducao(join(permanente, "site"));
  varrerProducao(join(permanente, "site-311"));

  writeFileSync(
    arquivoContas,
    `${JSON.stringify({ senha, contas: contas.map((c) => ({ ...c, id: ids[c.chave] })) }, null, 2)}\n`,
  );
  chmodSync(arquivoContas, 0o600);

  const resumo = {
    preparadoEm: new Date().toISOString(),
    api,
    studio: status.STUDIO_URL,
    mailpit: status.MAILPIT_URL,
    site: "http://127.0.0.1:4204",
    atividades: Number(psql("select count(*) from public.atividades")),
    pedidos: Number(psql("select count(*) from public.pedidos")),
    direitos: Number(psql("select count(*) from public.direitos_acesso")),
    hashPdf: createHash("sha256").update(pdfMinimo("publicada-demo")).digest("hex"),
  };
  writeFileSync(join(permanente, "evidencias", "preparacao.json"), `${JSON.stringify(resumo, null, 2)}\n`);
  console.log("homologação local preparada");
  console.log(JSON.stringify({ api: resumo.api, studio: resumo.studio, site: resumo.site, atividades: resumo.atividades, pedidos: resumo.pedidos }));
}

main().catch((erro) => {
  console.error(erro.message || erro);
  process.exit(1);
});
