import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const paginas = [
  ["index.html", ""],
  ["atividade.html", ""],
  ["atividades/index.html", "../"],
  ["ajuda/index.html", "../"],
  ["termos/index.html", "../"],
  ["privacidade/index.html", "../"],
  ["reembolso/index.html", "../"],
  ["entrar/index.html", "../"],
  ["criar-conta/index.html", "../"],
  ["recuperar-senha/index.html", "../"],
  ["minha-conta/index.html", "../"],
  ["gerenciar/index.html", "../"],
  ["manual/index.html", "../"],
  ["diagnostico-sessao/index.html", "../"],
];

const links = [
  ["ajuda/", "Ajuda"],
  ["reembolso/", "Cancelamento e reembolso"],
  ["termos/", "Termos de uso"],
  ["privacidade/", "Privacidade"],
];

const css = readFileSync(new URL("../css/styles.css", import.meta.url), "utf8");
const rodape = css.match(/\.rodape \{[^}]+\}/)?.[0] || "";
const menu = css.match(/\.rodape-links \{[^}]+\}/)?.[0] || "";
const texto = css.match(/\.rodape p \{[^}]+\}/)?.[0] || "";
assert.match(rodape, /align-items:\s*center/);
assert.match(rodape, /text-align:\s*center/);
assert.match(rodape, /margin:\s*2\.4rem auto 0/);
assert.match(menu, /justify-content:\s*center/);
assert.match(menu, /flex-wrap:\s*wrap/);
assert.match(texto, /text-align:\s*center/);

paginas.forEach(([pagina, prefixo]) => {
  const html = readFileSync(new URL(`../${pagina}`, import.meta.url), "utf8");
  assert.match(html, /styles\.css\?v=(89|90|91|92|93|94|95|96|97|98|99|100|101|102|103|104|105|106|107|108|109|110|111|112|113|114|115|116|117|118|119|120|121|122|123|124|125|126|127|128|129|130|131)/);
  assert.equal((html.match(/<footer class="rodape">/g) || []).length, 1);
  links.forEach(([destino, rotulo]) => {
    assert.match(html, new RegExp(`href="${prefixo}${destino}">${rotulo}</a>`));
  });
  const inicio = html.indexOf('<footer class="rodape">');
  const rodapeHtml = html.slice(inicio, html.indexOf("</footer>", inicio) + "</footer>".length);
  if (pagina === "ajuda/index.html") {
    assert.match(rodapeHtml, /mailto:leticiapimenteldemacedo@gmail\.com/);
    assert.doesNotMatch(rodapeHtml, /CPF ou CNPJ|endereço comercial/);
    return;
  }
  if (pagina === "gerenciar/index.html") assert.match(rodapeHtml, /Copyright © <span data-ano-atual>2026<\/span> Inclusão no Cotidiano\./);
  else assert.match(rodapeHtml, /Copyright © 2027 Inclusão no Cotidiano\./);
  assert.match(rodapeHtml, /Todos os direitos reservados\./);
  assert.doesNotMatch(rodapeHtml, /CPF ou CNPJ|endereço comercial/);
});
