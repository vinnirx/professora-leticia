import { destinoLegado } from "./rotas.js?b=3.2.0";

const destino = document.body?.dataset.destino || "./";
location.replace(destinoLegado(location.pathname, destino, location.hash, location.search));
