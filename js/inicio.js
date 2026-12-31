import { prepararAreas } from "./areas.js?v=13&b=3.1.1";
import { prepararCarrinho } from "./carrinho.js?v=2&b=3.1.1";
import { iniciarCatalogo, prepararBusca } from "./catalogo.js?v=10&b=3.1.1";
import { abrirPix, prepararCheckout } from "./checkout.js?v=13&b=3.1.1";

document.addEventListener("DOMContentLoaded", () => {
  prepararCarrinho(abrirPix);
  prepararAreas();
  prepararBusca();
  prepararCheckout();
  iniciarCatalogo();
});
