export function idPedido(valor) {
  const bruto = String(valor ?? "").trim();
  return /^[a-z0-9-]{1,48}$/.test(bruto) ? bruto : "";
}

export function respostaAindaVale(pedido, atual, id, idAtual) {
  return pedido === atual && id === idAtual && id !== "";
}

export function fichaPublica(item) {
  return {
    id: item.id,
    titulo: item.titulo || "",
    uso: item.uso || "",
    resumo: item.resumo || "",
    explicacao: item.explicacao || "",
    habilidades: item.habilidades || "",
    inclui: item.inclui || "",
    preco: Number(item.preco),
    capa: item.capa || "",
    capaAlt: item.capaAlt || item.capa_alt || "",
    informacoes: Array.isArray(item.informacoes) ? item.informacoes : [],
    arquivo: item.arquivo || "",
  };
}

export function decidirFicha({ id, remota = null, autoridade = false, falhou = false } = {}) {
  if (!id) return { estado: "indisponivel" };
  if (falhou) return { estado: "erro" };
  if (!remota || remota.id !== id || (autoridade && remota.arquivada_em)) return { estado: "indisponivel" };
  return { estado: "pronto", atividade: fichaPublica(remota) };
}
