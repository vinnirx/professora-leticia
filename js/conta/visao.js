import { agruparPedidos, resumirVendas } from "./grupos-pedido.js?b=3.1.1";

export function pedidosRecentes(pedidos, limite = 5) {
  const ordem = [...agruparPedidos(pedidos)].sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)));
  const relevantes = ordem.filter((grupo) => grupo.status === "pago" || grupo.status === "aguardando");
  return (relevantes.length ? relevantes : ordem).slice(0, limite);
}

export function chamadosPendentes(itens) {
  if (!Array.isArray(itens)) return null;
  return itens.filter((item) => item.status === "aberto" || item.status === "atendimento").length;
}

export function indicadoresDaVisao(pedidos) {
  const resumo = resumirVendas(pedidos);
  return {
    pagos: resumo.pedidosPagos,
    bruto: resumo.bruto,
    aguardando: resumo.aguardando,
  };
}

function diaSaoPaulo(data) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(data);
}

function somarDias(iso, dias) {
  const data = new Date(`${iso}T12:00:00-03:00`);
  data.setDate(data.getDate() + dias);
  return diaSaoPaulo(data);
}

export function intervaloDoPeriodo(modo, agora = new Date(), inicio = "", fim = "") {
  const hoje = diaSaoPaulo(agora);
  if (modo === "hoje") return { inicio: hoje, fim: hoje };
  if (modo === "7") return { inicio: somarDias(hoje, -6), fim: hoje };
  if (modo === "30") return { inicio: somarDias(hoje, -29), fim: hoje };
  if (modo === "mes") return { inicio: `${hoje.slice(0, 7)}-01`, fim: hoje };
  if (modo === "anterior") {
    const primeiroMes = `${hoje.slice(0, 7)}-01`;
    const ultimoAnterior = somarDias(primeiroMes, -1);
    return { inicio: `${ultimoAnterior.slice(0, 7)}-01`, fim: ultimoAnterior };
  }
  if (modo === "personalizado") return { inicio: inicio || "", fim: fim || "" };
  return { inicio: "", fim: "" };
}

export function noIntervalo(iso, inicio, fim) {
  if (!iso) return false;
  const dia = diaSaoPaulo(new Date(iso));
  if (inicio && dia < inicio) return false;
  if (fim && dia > fim) return false;
  return true;
}

export function pedidosDoPeriodo(pedidos, inicio, fim) {
  return (pedidos || []).filter((pedido) => noIntervalo(pedido.criado_em, inicio, fim));
}

export function indicadoresGerenciais(pedidos) {
  const grupos = agruparPedidos(pedidos || []);
  const resumo = resumirVendas(pedidos || []);
  const pagos = grupos.filter((grupo) => grupo.status === "pago");
  return {
    pagos: resumo.pedidosPagos,
    bruto: resumo.bruto,
    aguardando: resumo.aguardando,
    cancelados: grupos.filter((grupo) => grupo.status === "cancelado").length,
    estornados: grupos.filter((grupo) => grupo.status === "estornado").length,
    unidades: resumo.unidadesPagas,
    ticket: pagos.length ? Math.round((resumo.bruto / pagos.length) * 100) / 100 : null,
  };
}

export function seriePorDia(pedidos, campo) {
  const mapa = new Map();
  agruparPedidos(pedidos || [])
    .filter((grupo) => grupo.status === "pago")
    .forEach((grupo) => {
      const dia = diaSaoPaulo(new Date(grupo.criado_em));
      const atual = mapa.get(dia) || 0;
      mapa.set(dia, atual + (campo === "valor" ? grupo.valor : 1));
    });
  return [...mapa.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}
