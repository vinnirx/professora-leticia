import { iniciarAdmin } from "./conta/admin.js?v=52&b=3.2.2";
import { iniciarEntrar } from "./conta/entrar.js?v=15&b=3.2.2";
import { iniciarMinhas } from "./conta/minhas.js?v=24&b=3.2.2";
import { iniciarPainelUi } from "./conta/painel-ui.js?v=1&b=3.2.2";

const pagina = document.body.dataset.pagina;
const loja = await window.contaPronta;
if (pagina === "admin") iniciarPainelUi();
if (pagina === "entrar") iniciarEntrar(loja);
if (pagina === "minhas") iniciarMinhas(loja);
if (pagina === "admin") iniciarAdmin(loja);
