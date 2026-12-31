import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const capas = [
  { id: "adicao", arquivo: "img/capa-adicao.png", magic: "89504e470d0a1a0a" },
  { id: "silabas", arquivo: "img/capa-silabas.png", magic: "ffd8ffe0" },
  { id: "celulas", arquivo: "img/capa-celulas.jpg", magic: "ffd8ffe0" },
  { id: "resolver-problemas", arquivo: "img/capa-resolver-problemas.jpg", magic: "ffd8ffe0" },
  { id: "adicao-50", arquivo: "img/capa-adicao-50.jpg", magic: "ffd8ffe0" },
];

for (const capa of capas) {
  const bytes = readFileSync(new URL(`../${capa.arquivo}`, import.meta.url));
  assert.ok(bytes.length > 1000, capa.arquivo);
  assert.equal(bytes.subarray(0, capa.magic.length / 2).toString("hex"), capa.magic);
  assert.equal(createHash("sha256").update(bytes).digest("hex").length, 64);
}

const sql = readFileSync(new URL("../supabase/recuperar-capas-acervo.sql", import.meta.url), "utf8");
const doc = readFileSync(new URL("../RECUPERACAO-ACERVO.md", import.meta.url), "utf8");
assert.match(sql, /NÃO APLICAR/);
assert.match(sql, /where id = 'adicao'/);
assert.match(sql, /where id = 'silabas'/);
assert.match(sql, /where id = 'celulas'/);
assert.match(sql, /where id = 'resolver-problemas'/);
assert.doesNotMatch(sql, /where id = 'adicao-50'/);
assert.doesNotMatch(sql, /arquivada_em = null/);
assert.doesNotMatch(sql, /update public\.atividades[\s\S]*arquivo/);
assert.match(doc, /Não recriar automaticamente/);
assert.match(doc, /Os PDFs existentes não serão substituídos/);
assert.match(doc, /img\/capa-adicao-50\.jpg/);

const loja = readFileSync(new URL("../js/loja.js", import.meta.url), "utf8");
assert.match(loja, /id: "adicao"/);
assert.match(loja, /capa: "img\/capa-adicao\.png/);
assert.match(loja, /id: "silabas"/);
assert.match(loja, /id: "celulas"/);
assert.match(loja, /id: "resolver-problemas"/);
assert.match(loja, /id: "adicao-50"/);

console.log("ok capas do acervo 3.2.0");
