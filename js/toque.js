const INTERVALO_MS = 350;

const PERMITIDO = [
  "a.comprar",
  "button.adicionar-carrinho",
  "#comprar",
  "a.botao-hero",
  ".abre-areas",
  ".abre-subatividades",
  ".areas button",
  ".areas a",
  ".categorias > ul > li > a",
  "a[data-conta]",
  "a.logo",
  "a.skip",
  "a.ficha-volta",
  "a.voltar-inicio",
  "a.voltar-loja",
  ".paginacao button",
  ".sugestoes a",
  "#carrinho-continuar",
  "button.historia-voltar",
].join(", ");

export function decidirToque(info, agora = 0, ultimo = 0) {
  if (!info?.permitido || info.reduzido || info.desabilitado || info.pagamento) return false;
  return agora - ultimo >= INTERVALO_MS;
}

export function lerToque(origem, reduzido = false) {
  const elemento = origem?.closest ? origem : origem?.parentElement;
  const controle = elemento?.closest?.("a, button") ?? null;
  if (!controle) return { permitido: false, reduzido, desabilitado: false, pagamento: false };
  const desabilitado = Boolean(
    controle.disabled
    || controle.getAttribute?.("aria-disabled") === "true"
    || controle.matches?.(":disabled")
  );
  const noPix = Boolean(controle.closest?.("#pix, #pix-pedido"));
  const noCarrinho = Boolean(controle.closest?.("#carrinho")) && controle.id !== "carrinho-continuar";
  return {
    permitido: Boolean(controle.matches?.(PERMITIDO)),
    desabilitado,
    pagamento: noPix || noCarrinho,
    reduzido: Boolean(reduzido),
  };
}

export function chamarVibracao(navegador) {
  const vibrar = navegador?.vibrate;
  if (typeof vibrar !== "function") return false;
  try {
    return navegador.vibrate(15) !== false;
  } catch {
    return false;
  }
}

export function vibrarNoToque(origem, { agora = 0, ultimo = 0, navegador = undefined, reduzido = false } = {}) {
  if (!decidirToque(lerToque(origem, reduzido), agora, ultimo)) return { vibrou: false, ultimo };
  if (!chamarVibracao(navegador)) return { vibrou: false, ultimo };
  return { vibrou: true, ultimo: agora };
}

export function ligarToque(documento, navegador) {
  const estado = { ultimo: 0 };
  documento.addEventListener("click", (evento) => {
    try {
      const reduzido = Boolean(
        documento.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
      );
      const resultado = vibrarNoToque(evento.target, {
        agora: Date.now(),
        ultimo: estado.ultimo,
        navegador,
        reduzido,
      });
      estado.ultimo = resultado.ultimo;
    } catch {
      /* o toque nunca impede o botão */
    }
  }, true);
}

if (typeof document !== "undefined") ligarToque(document, navigator);
