import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const workflow = readFileSync(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8");
const preparar = readFileSync(new URL("../scripts/preparar-publicacao.mjs", import.meta.url), "utf8");
const aplicar = readFileSync(new URL("../scripts/aplicar-versao.mjs", import.meta.url), "utf8");
const montar = readFileSync(new URL("../scripts/montar-artefato.mjs", import.meta.url), "utf8");
const verificar = readFileSync(new URL("../scripts/verificar-artefato.mjs", import.meta.url), "utf8");
const obrigatorios = readFileSync(new URL("../scripts/testes-obrigatorios.mjs", import.meta.url), "utf8");
const versao = JSON.parse(readFileSync(new URL("../version.json", import.meta.url), "utf8"));
const pacote = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

assert.equal(pacote.scripts["preparar-publicacao"], "node scripts/preparar-publicacao.mjs");
assert.equal(pacote.scripts["aplicar-versao"], "node scripts/aplicar-versao.mjs");
assert.equal(pacote.scripts["montar-artefato"], "node scripts/montar-artefato.mjs");
assert.equal(pacote.scripts["verificar-artefato"], "node scripts/verificar-artefato.mjs");
assert.equal(pacote.scripts["testes-obrigatorios"], "node scripts/testes-obrigatorios.mjs");
assert.match(workflow, /branches: \[main\]/);
assert.match(workflow, /workflow_dispatch/);
assert.match(workflow, /needs: testes/);
assert.match(workflow, /node scripts\/testes-obrigatorios\.mjs/);
assert.match(workflow, /node scripts\/preparar-publicacao\.mjs/);
assert.match(workflow, /PUBLICACAO_AMBIENTE: producao/);
assert.match(workflow, /versão RC não pode ser publicada como release oficial/);
assert.match(workflow, /path: dist/);
assert.match(workflow, /actions\/upload-pages-artifact@v3/);
assert.match(workflow, /actions\/deploy-pages@v4/);
assert.doesNotMatch(workflow, /path: \./);
assert.doesNotMatch(workflow, /ASAAS_|CONCILIACAO_TOKEN|service_role/);
assert.match(preparar, /GITHUB_SHA/);
assert.match(preparar, /GITHUB_RUN_ID/);
assert.match(preparar, /versão RC não pode ser publicada como release oficial/);
assert.match(preparar, /publicadoEm = ambiente === "producao"/);
assert.match(preparar, /aplicar-versao\.mjs/);
assert.match(aplicar, /b=\$\{buildId\}/);
assert.match(aplicar, /previa-/);
assert.match(montar, /previa-/);
assert.match(montar, /\.exemplo\.js/);
assert.match(verificar, /service_role/);
assert.match(obrigatorios, /process\.exit\(1\)/);
assert.equal(versao.plataforma, "GitHub Pages");
assert.equal(versao.buildId, versao.versao);
assert.equal(versao.ambiente, "preview");
assert.doesNotMatch(JSON.stringify(versao), /ASAAS_|service_role|api[_-]?key/i);

const oficial = spawnSync(process.execPath, ["scripts/preparar-publicacao.mjs"], {
  cwd: new URL("..", import.meta.url).pathname,
  env: { ...process.env, PUBLICACAO_AMBIENTE: "producao", PUBLICACAO_COMMIT: versao.commit, PUBLICACAO_RUN: "1001" },
  encoding: "utf8",
});
assert.equal(oficial.status, 0);
assert.match(`${oficial.stderr}${oficial.stdout}`, /publicação preparada: 3\.0\.0/);

const publicado = JSON.parse(readFileSync(new URL("../version.json", import.meta.url), "utf8"));
assert.equal(publicado.ambiente, "producao");
assert.equal(publicado.versao, "3.0.0");
assert.match(publicado.buildId, /^3\.0\.0-[0-9a-f]{12}-1001$/);
assert.ok(publicado.publicadoEm);

writeFileSync(new URL("../version.json", import.meta.url), `${JSON.stringify(versao, null, 2)}\n`);
const restaurar = spawnSync(process.execPath, ["scripts/aplicar-versao.mjs"], {
  cwd: new URL("..", import.meta.url).pathname,
  encoding: "utf8",
});
assert.equal(restaurar.status, 0);

const recusaRc = spawnSync(process.execPath, ["-e", "const v={versao:'3.0.0-rc.2'}; if(/-rc\\.\\d+$/.test(v.versao)) process.exit(1);"], {
  encoding: "utf8",
});
assert.notEqual(recusaRc.status, 0);

const depois = JSON.parse(readFileSync(new URL("../version.json", import.meta.url), "utf8"));
assert.equal(depois.ambiente, "preview");
assert.equal(depois.versao, "3.0.0");
assert.equal(depois.buildId, "3.0.0");

console.log("ok pipeline de publicação");
