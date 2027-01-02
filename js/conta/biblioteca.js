import { agruparPorCodigo } from "./retomada.js?b=3.2.2";
import { administra, rotuloPapel } from "./papeis.js?b=3.2.2";

export function inicialDoNome(nome) {
  const letra = String(nome || "").trim().charAt(0);
  return letra ? letra.toLocaleUpperCase("pt-BR") : "C";
}

export function saudacaoDaConta(nome) {
  const limpo = String(nome || "").trim();
  return limpo ? `Olá, ${limpo}` : "Olá";
}

export function identificacaoDoCargo(papel) {
  return rotuloPapel(papel);
}

export function podeAbrirPainel(perfil) {
  return administra(perfil?.papel);
}

function mapaInformacoes(lista) {
  const mapa = new Map();
  if (!Array.isArray(lista)) return mapa;
  lista.forEach((par) => {
    if (Array.isArray(par) && par[0]) mapa.set(String(par[0]), String(par[1] || "").trim());
  });
  return mapa;
}

export function paginasCadastradas(atividade) {
  const quantidade = mapaInformacoes(atividade?.informacoes).get("Quantidade") || "";
  return quantidade;
}

export function categoriaDoMaterial(atividade) {
  const info = mapaInformacoes(atividade?.informacoes);
  return info.get("Categoria") || String(atividade?.area || "").trim() || String(atividade?.tema || "").trim();
}

export function formatoDoMaterial(atividade) {
  const formato = mapaInformacoes(atividade?.informacoes).get("Formato") || "";
  if (formato) return formato;
  return String(atividade?.arquivo || "").trim() ? "PDF" : "";
}

export function detalheFormatoPaginas(material) {
  const partes = [];
  const formato = String(material?.formato || "").trim();
  const paginas = String(material?.paginas || "").trim();
  if (formato) partes.push(formato);
  if (paginas) {
    partes.push(/página/i.test(paginas) ? paginas : `${paginas} ${paginas === "1" ? "página" : "páginas"}`);
  }
  return partes.join(" · ");
}

export function materiaisDaBiblioteca(pedidos, atividades = []) {
  const catalogo = new Map((atividades || []).map((item) => [item.id, item]));
  const vistos = new Map();
  for (const pedido of pedidos || []) {
    if (pedido?.status !== "pago" || pedido.oculto_em) continue;
    const id = String(pedido.atividade_id || "").trim();
    if (!id || vistos.has(id)) continue;
    const atividade = catalogo.get(id) || null;
    const capa = String(atividade?.capa || "").trim();
    vistos.set(id, {
      id,
      titulo: String(atividade?.titulo || pedido.titulo || "Material").trim(),
      categoria: atividade ? categoriaDoMaterial(atividade) : "",
      formato: atividade ? formatoDoMaterial(atividade) : (pedido.titulo ? "PDF" : ""),
      paginas: atividade ? paginasCadastradas(atividade) : "",
      tamanho: "",
      capa,
      arquivado: Boolean(atividade?.arquivada_em),
      catalogoAusente: !atividade,
      adquiridoEm: pedido.criado_em || "",
      txid: pedido.txid || "",
      download: true,
    });
  }
  return [...vistos.values()];
}

export function indicadoresCliente(pedidos) {
  const grupos = agruparPorCodigo(pedidos || []).filter((pedido) => !pedido.oculto);
  const pagos = grupos.filter((pedido) => pedido.status === "pago");
  const materiais = materiaisDaBiblioteca(pedidos);
  const total = pagos.reduce((soma, pedido) => soma + (Number(pedido.valor) || 0), 0);
  return {
    materiais: materiais.length,
    pedidos: grupos.length,
    totalConfirmado: Math.round(total * 100) / 100,
  };
}

export function filtrarBiblioteca(itens, { termo = "", categoria = "" } = {}) {
  const busca = String(termo || "").trim().toLocaleLowerCase("pt-BR");
  const filtro = String(categoria || "").trim();
  return (itens || []).filter((item) => {
    const texto = `${item.titulo} ${item.categoria}`.toLocaleLowerCase("pt-BR");
    if (busca && !texto.includes(busca)) return false;
    if (filtro && item.categoria !== filtro) return false;
    return true;
  });
}

export function ordenarBiblioteca(itens, modo = "nome") {
  const lista = [...(itens || [])];
  if (modo === "data") {
    return lista.sort((a, b) => String(b.adquiridoEm || "").localeCompare(String(a.adquiridoEm || "")) || a.titulo.localeCompare(b.titulo, "pt-BR"));
  }
  return lista.sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"));
}

export function categoriasDaBiblioteca(itens) {
  return [...new Set((itens || []).map((item) => item.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function rotuloStatusPedido(status) {
  if (status === "pago") return "Pagamento confirmado";
  if (status === "aguardando") return "Pagamento pendente";
  if (status === "estornado") return "Pagamento reembolsado";
  if (status === "cancelado") return "Pedido cancelado";
  return "Pagamento em conferência";
}

export function pedidoPendente(status) {
  return status !== "pago" && status !== "estornado" && status !== "cancelado";
}

export function bibliotecaIsolada(pedidos, usuarioId) {
  return (pedidos || []).filter((pedido) => !pedido.usuario_id || pedido.usuario_id === usuarioId);
}
