export const areas = [
  "Alfabetização",
  "Português",
  "Matemática",
  "História",
  "Geografia",
  "Ciências",
  "Atividades",
];

export const areaAtividades = "Atividades";

export const subcategoriasAtividades = [
  {
    nome: "Coordenação Motora",
    cor: "verde",
    ilustracao: "img/icones/coordenacao-motora.svg",
  },
  {
    nome: "Colagem",
    cor: "coral",
    ilustracao: "img/icones/colagem.svg",
  },
  {
    nome: "Cores",
    cor: "lilas",
    ilustracao: "img/icones/cores.svg",
  },
];

export const temasPorArea = {
  Alfabetização: [
    "Vogais",
    "Encontros Vocálicos",
    "Sílabas e Famílias Silábicas",
    "Leitura de Palavras e Frases",
    "Escrita de Palavras e Frases",
  ],
  Português: [
    "Ortografia",
    "Gramática",
    "Separação e Classificação Silábica",
    "Pontuação",
    "Formação de Frases",
    "Produção Textual",
    "Gêneros Textuais",
  ],
  Matemática: [
    "Números e Quantidades",
    "Sequência Numérica",
    "Antecessor e Sucessor",
    "Adição",
    "Subtração",
    "Multiplicação",
    "Divisão",
    "Situações-Problema",
    "Sistema de Numeração Decimal",
    "Composição e Decomposição Numérica",
    "Geometria",
    "Formas Geométricas",
    "Medidas e Grandezas",
    "Sistema Monetário",
    "Frações",
  ],
  Ciências: ["Células", "Corpo Humano"],
  Atividades: ["Coordenação Motora", "Colagem", "Cores"],
};

export function enderecoDaSubcategoria(tema, prefixo = "") {
  const consulta = new URLSearchParams({ area: areaAtividades, tema });
  return `${prefixo}atividades/?${consulta.toString()}`;
}
