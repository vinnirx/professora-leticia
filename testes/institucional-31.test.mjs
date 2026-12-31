import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../css/institucional.css", import.meta.url), "utf8");
const ajuda = readFileSync(new URL("../ajuda/index.html", import.meta.url), "utf8");
const reembolso = readFileSync(new URL("../reembolso/index.html", import.meta.url), "utf8");
const termos = readFileSync(new URL("../termos/index.html", import.meta.url), "utf8");
const privacidade = readFileSync(new URL("../privacidade/index.html", import.meta.url), "utf8");
const indice = readFileSync(new URL("../previa-conta-31-indice.html", import.meta.url), "utf8");
const conta = readFileSync(new URL("../js/conta/minhas.js", import.meta.url), "utf8");
const painel = readFileSync(new URL("../gerenciar/index.html", import.meta.url), "utf8");

const paginas = [
  ["ajuda/index.html", ajuda, "pagina-ajuda"],
  ["reembolso/index.html", reembolso, "pagina-reembolso"],
  ["termos/index.html", termos, "pagina-termos"],
  ["privacidade/index.html", privacidade, "pagina-privacidade"],
];

assert.match(css, /\.institucional-grade/);
assert.match(css, /\.pagina-ajuda/);
assert.match(css, /\.pagina-termos/);
assert.match(css, /\.pagina-privacidade/);
assert.match(css, /\.pagina-reembolso/);
assert.match(css, /#eef6ea/);
assert.match(css, /#eef5f8/);
assert.match(css, /#f4eefb/);
assert.match(css, /#fff1ec/);
assert.match(css, /@media \(max-width: 720px\)/);
assert.match(css, /@media \(max-width: 412px\)/);
assert.match(css, /focus-visible/);
assert.match(css, /min-height: 2\.8rem/);

paginas.forEach(([nome, html, tema]) => {
  assert.match(html, /logo-inclusao\.png/, nome);
  assert.match(html, /data-voltar-loja/, nome);
  assert.match(html, /Voltar à loja/, nome);
  assert.match(html, /voltar-loja\.js\?v=1/, nome);
  assert.match(html, /styles\.css\?v=129/, nome);
  assert.match(html, /institucional\.css\?v=1/, nome);
  assert.match(html, /class="conta documento"/, nome);
  assert.match(html, new RegExp(tema), nome);
  assert.match(html, /<footer class="rodape">/, nome);
  assert.match(html, /href="\.\.\/ajuda\/">Ajuda<\/a>/, nome);
  assert.match(html, /href="\.\.\/reembolso\/">Cancelamento e reembolso<\/a>/, nome);
  assert.match(html, /href="\.\.\/termos\/">Termos de uso<\/a>/, nome);
  assert.match(html, /href="\.\.\/privacidade\/">Privacidade<\/a>/, nome);
  assert.match(html, /data-versao/, nome);
  assert.match(html, /institucional\.js\?v=1/, nome);
  assert.match(css, /Nunito/, nome);
  assert.match(html, /Copyright © 2027 Inclusão no Cotidiano/, nome);
  assert.equal(html.includes('href="https://'), false, nome);
  assert.doesNotMatch(html, /Identificação/, nome);
  assert.doesNotMatch(html, /leitura-aviso/, nome);
  assert.doesNotMatch(html, /revisão jurídica/, nome);
});

assert.match(ajuda, /Pagamentos/);
assert.match(ajuda, /Meus downloads/);
assert.match(ajuda, /Problemas com arquivos/);
assert.match(ajuda, /Cancelamento e reembolso/);
assert.match(ajuda, /Minha conta/);
assert.match(ajuda, /Falar com a Letícia/);
assert.match(ajuda, /Preciso de ajuda/);
assert.match(ajuda, /protocolo/);
assert.match(ajuda, /href="\.\.\/minha-conta\/"/);
assert.match(ajuda, /mailto:leticiapimenteldemacedo@gmail\.com/);
assert.match(ajuda, /não consegue entrar/);
assert.doesNotMatch(ajuda, /form-ajuda|solicitacoes/);
assert.match(conta, /location\.hash === "#ajuda"/);

assert.match(termos, /Materiais/);
assert.match(termos, /Uso do arquivo/);
assert.match(termos, /Acesso/);
assert.match(termos, /A loja vende materiais pedagógicos digitais em PDF/);
assert.match(termos, /não deve ser republicado nem redistribuído/);
assert.match(termos, /continua protegido pela conta de quem comprou/);
assert.match(termos, /institucional\.js\?v=1/);
assert.doesNotMatch(termos, /Esta proposta organiza/);
assert.doesNotMatch(termos, /Responsabilidades da conta/);

assert.match(privacidade, /Dados da conta/);
assert.match(privacidade, /Quem consulta/);
assert.match(privacidade, /A conta guarda o nome e o e-mail necessários/);
assert.match(privacidade, /A senha não fica no site/);
assert.match(privacidade, /Um cliente não vê os dados de outra pessoa/);
assert.match(privacidade, /institucional\.js\?v=1/);
assert.doesNotMatch(privacidade, /Bases legais aplicáveis|Direitos previstos na LGPD|Esta proposta descreve/);
assert.doesNotMatch(privacidade, /criptografia de ponta|prazo de 5 anos|certificação ISO|us-west-2|96187/i);

assert.match(reembolso, /Materiais digitais/);
assert.match(reembolso, /Solicitações/);
assert.match(reembolso, /direito de arrependimento/);
assert.match(reembolso, /Código de Defesa do Consumidor/);
assert.doesNotMatch(reembolso, /Identificação/);
assert.doesNotMatch(reembolso, /leitura-aviso/);
assert.doesNotMatch(reembolso, /serão incluídos quando a proprietária informar/);
assert.match(reembolso, /prazo de 7 dias/);
assert.match(reembolso, /artigo 49/);

assert.match(indice, /href="ajuda\/\?vista=desktop"/);
assert.match(indice, /href="ajuda\/\?vista=celular"/);
assert.match(indice, /href="reembolso\/\?vista=desktop"/);
assert.match(indice, /href="reembolso\/\?vista=celular"/);
assert.match(indice, /href="termos\/\?vista=desktop"/);
assert.match(indice, /href="termos\/\?vista=celular"/);
assert.match(indice, /href="privacidade\/\?vista=desktop"/);
assert.match(indice, /href="privacidade\/\?vista=celular"/);
assert.match(indice, /perfil=cliente/);
assert.match(css, /vista-celular/);

assert.match(painel, /id="busca-suporte"/);
assert.equal((painel.match(/data-secao="/g) || []).length >= 10, true);

console.log("ok institucional 3.1");
