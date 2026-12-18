function estaForaDaLoja(item) {
  return Boolean(item && (item.arquivada_em || item.arquivadaEm));
}

export function montarVitrine(locais, remotas, autoridade) {
  const lista = Array.isArray(remotas) ? remotas : [];
  const publicadas = lista.filter((item) => item && !estaForaDaLoja(item));
  const publicadasIds = new Set(publicadas.map((item) => item.id));
  const retiradas = new Set(lista.filter(estaForaDaLoja).map((item) => item.id).filter((id) => !publicadasIds.has(id)));
  const base = (Array.isArray(locais) ? locais : []).filter((item) => item && !retiradas.has(item.id) && !estaForaDaLoja(item));
  if (!autoridade) {
    if (!publicadas.length && retiradas.size === 0) return base;
    return [...publicadas, ...base.filter((item) => !publicadasIds.has(item.id))];
  }
  return publicadas;
}

export function podeVoltarALoja(atividade) {
  if (!atividade) return "Atividade não encontrada.";
  if (!String(atividade.arquivo || "").trim()) return "Esta atividade precisa de um PDF antes de voltar à loja.";
  if (!(Number(atividade.preco) > 0)) return "Esta atividade precisa de um preço maior que zero antes de voltar à loja.";
  return "";
}

export function semVenda(pedidos, atividadeId) {
  return !(pedidos || []).some((pedido) => pedido.atividade_id === atividadeId);
}

export function escolherNovidades(itens, limite = 9) {
  const quantidade = Number.isInteger(limite) && limite > 0 ? limite : 9;
  return [...(Array.isArray(itens) ? itens : [])]
    .filter((item) => item && !item.arquivada_em && !item.arquivadaEm)
    .sort((a, b) => {
      const dataA = Date.parse(a.publicadaEm || a.publicada_em || "");
      const dataB = Date.parse(b.publicadaEm || b.publicada_em || "");
      const temA = Number.isFinite(dataA);
      const temB = Number.isFinite(dataB);
      if (temA !== temB) return temA ? -1 : 1;
      if (temA && dataA !== dataB) return dataB - dataA;
      return String(a.id).localeCompare(String(b.id), "pt");
    })
    .slice(0, quantidade);
}

export function compararTitulo(a, b) {
  const titulo = String(a?.titulo || "").localeCompare(String(b?.titulo || ""), "pt", { sensitivity: "base" });
  if (titulo) return titulo;
  return String(a?.id || "").localeCompare(String(b?.id || ""), "pt", { sensitivity: "base" });
}

export function ordenarPorTitulo(itens) {
  return [...(Array.isArray(itens) ? itens : [])].sort(compararTitulo);
}

export function atividadesDisponiveis(itens) {
  return (Array.isArray(itens) ? itens : []).filter((item) => item && !item.arquivadaEm && !item.arquivada_em);
}

export function textoComparavel(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function filtrarCatalogo(itens, { termo = "", area = "", tema = "" } = {}) {
  const normal = textoComparavel(termo).trim();
  return atividadesDisponiveis(itens).filter((item) => {
    const campos = [
      item.titulo,
      item.resumo,
      item.uso,
      item.area,
      ...(item.temas || []),
      ...(item.inclui || []),
    ].join(" ");
    const cabeBusca = !normal || textoComparavel(campos).includes(normal);
    const cabeArea = !area || item.area === area;
    const cabeTema = !tema || (item.temas || []).includes(tema);
    return cabeBusca && cabeArea && cabeTema;
  });
}

export function paginaDoCatalogo(itens, pagina, tamanho = 9) {
  const lista = Array.isArray(itens) ? itens : [];
  const porPagina = Number.isInteger(tamanho) && tamanho > 0 ? tamanho : 9;
  const paginas = Math.max(1, Math.ceil(lista.length / porPagina));
  const texto = String(pagina ?? "").trim();
  const numero = /^[1-9]\d*$/.test(texto) ? Number(texto) : 1;
  const atual = Math.min(numero, paginas);
  const inicio = (atual - 1) * porPagina;
  return {
    itens: lista.slice(inicio, inicio + porPagina),
    pagina: atual,
    paginas,
    total: lista.length,
  };
}
