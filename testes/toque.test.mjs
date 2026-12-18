import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { chamarVibracao, decidirToque } from "../js/toque.js";

const permitido = { permitido: true, reduzido: false, desabilitado: false, pagamento: false };

assert.equal(decidirToque(permitido, 1000, 0), true);
assert.equal(decidirToque(permitido, 1000, 650), true);
assert.equal(decidirToque(permitido, 1000, 700), false);
assert.equal(decidirToque({ ...permitido, reduzido: true }, 1000, 0), false);
assert.equal(decidirToque({ ...permitido, desabilitado: true }, 1000, 0), false);
assert.equal(decidirToque({ ...permitido, pagamento: true }, 1000, 0), false);
assert.equal(decidirToque({ ...permitido, permitido: false }, 1000, 0), false);
assert.equal(decidirToque(null, 1000, 0), false);

assert.equal(chamarVibracao({}), false);
assert.equal(chamarVibracao({ vibrate: undefined }), false);
assert.equal(chamarVibracao({ vibrate() { throw new Error("sem motor"); } }), false);
let milissegundos = 0;
assert.equal(chamarVibracao({ vibrate(valor) { milissegundos = valor; return true; } }), true);
assert.equal(milissegundos, 15);
assert.equal(chamarVibracao({ vibrate() { return false; } }), false);

const fonte = readFileSync(new URL("../js/toque.js", import.meta.url), "utf8");
assert.match(fonte, /navegador\.vibrate\(15\)/);
assert.match(fonte, /typeof vibrar !== "function"/);
assert.match(fonte, /addEventListener\("click"/);
assert.doesNotMatch(fonte, /webkit|Audio\(|new Audio|HTMLAudio|preventDefault|stopPropagation/);
assert.equal(fonte.includes("navigator.vibrate"), false);

const css = readFileSync(new URL("../css/styles.css", import.meta.url), "utf8");
const toque = css.slice(css.indexOf("Toque no celular"));
assert.match(toque, /@media \(hover: none\) and \(pointer: coarse\)/);
assert.match(toque, /:not\(:disabled\):active/);
assert.doesNotMatch(toque, /scale\(|translateY\(|width:|height:/);

for (const pagina of ["../index.html", "../atividade.html", "../atividades/index.html"]) {
  const html = readFileSync(new URL(pagina, import.meta.url), "utf8");
  assert.match(html, /toque\.js\?v=2/);
}
