import { iniciarAdmin } from "./conta/admin.js?v=50&b=3.2.0";
import { iniciarEntrar } from "./conta/entrar.js?v=15&b=3.2.0";
import { iniciarMinhas } from "./conta/minhas.js?v=23&b=3.2.0";
import { iniciarPainelUi } from "./conta/painel-ui.js?v=1&b=3.2.0";

const pagina = document.body.dataset.pagina;
const loja = await window.contaPronta;
if (pagina === "admin") iniciarPainelUi();
if (pagina === "entrar") iniciarEntrar(loja);
if (pagina === "minhas") iniciarMinhas(loja);
if (pagina === "admin") iniciarAdmin(loja);
