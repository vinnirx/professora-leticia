import { prepararAreas } from "./areas.js?v=14&b=3.2.1";
import { prepararCarrinho } from "./carrinho.js?v=2&b=3.2.1";
import { iniciarCatalogo, prepararBusca } from "./catalogo.js?v=11&b=3.2.1";
import { abrirPix, prepararCheckout } from "./checkout.js?v=13&b=3.2.1";
import { prepararSubcategorias } from "./subcategorias.js?v=1&b=3.2.1";

document.addEventListener("DOMContentLoaded", () => {
  prepararCarrinho(abrirPix);
  prepararAreas();
  prepararSubcategorias();
  prepararBusca();
  prepararCheckout();
  iniciarCatalogo();
});
