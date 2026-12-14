export type PipelineStage =
  | "novo"
  | "quente"
  | "frio"
  | "descartado"
  | "em_negociacao"
  | "enviar_proposta"
  | "digitado"
  | "pago"
  | "remarketing"
  | "cliente_rejeitou"
  | "reprovado";

export const STAGES: { id: PipelineStage; label: string; color: string }[] = [
  { id: "novo", label: "NOVO", color: "oklch(0.7 0.16 240)" },
  { id: "quente", label: "Quentes", color: "oklch(0.7 0.2 35)" },
  { id: "frio", label: "Frios", color: "oklch(0.65 0.12 220)" },
  { id: "em_negociacao", label: "EM NEGOCIAÇÃO", color: "oklch(0.78 0.16 75)" },
  { id: "enviar_proposta", label: "Enviar Proposta", color: "var(--info)" },
  { id: "digitado", label: "CONTRATO DIGITADO", color: "oklch(0.7 0.18 300)" },
  { id: "pago", label: "PAGO (FINALIZADO)", color: "oklch(0.74 0.18 158)" },
  { id: "cliente_rejeitou", label: "C.REJEITOU", color: "oklch(0.72 0.18 50)" },
  { id: "reprovado", label: "REPROVADO", color: "oklch(0.62 0.22 25)" },
  { id: "remarketing", label: "Remarketing", color: "oklch(0.7 0.15 320)" },
  { id: "descartado", label: "Descartados", color: "oklch(0.55 0.02 250)" },
];

export const ORGAOS = [
  "SIAPE",
  "CLT",
  "INSS",
  "MARINHA",
  "EXÉRCITO",
  "AERONÁUTICA",
  "PREFEITURA RJ",
  "PREFEITURA (OUTRAS)",
  "GOVERNO RJ",
  "GOVERNO (OUTROS)",
] as const;

export const ESTADOS_CIVIS = ["Solteiro(a)", "Casado(a)", "Divorciado(a)", "Viúvo(a)", "União estável", "Separado(a)"] as const;

export const ORIGENS = [
  "Manychat",
  "Listagem Kamilly",
  "Lista Thalis",
  "Outros",
] as const;

export const TIPO_CONTRATOS = [
  "NOVO",
  "REFIN",
  "PORT. C/ REFIN",
] as const;

export const stageLabel = (s: PipelineStage) => STAGES.find((x) => x.id === s)?.label ?? s;
export const stageColor = (s: PipelineStage) => STAGES.find((x) => x.id === s)?.color ?? "oklch(0.6 0 0)";

export interface Client {
  id: string;
  owner_id: string;
  nome: string;
  cpf: string | null;
  matricula: string | null;
  idade: number | null;
  data_nascimento: string | null;
  telefone: string | null;
  orgao: string | null;
  orgao_nome: string | null;
  origem: string | null;
  email: string | null;
  estado_civil: string | null;
  tipo_contrato: string | null;
  banco_recebimento: string | null;
  agencia_recebimento: string | null;
  conta_recebimento: string | null;
  endereco: string | null;
  observacoes: string | null;
  proximo_contato: string | null;
  taxa_rps: number | null;
  canal_pct?: number | null;
  rps_canal?: number | null;
  loja_rps_pct?: number | null;
  valor_loja?: number | null;
  valor_bruto: number | null;
  valor_rps_total: number | null;
  compra_divida: number | null;
  margem_disponivel: number | null;
  margem_rcc: number | null;
  margem_rmc: number | null;
  nova_margem: number | null;
  juros_divida: number | null;
  juros_divida_pct: number | null;
  total_parcelas_compra: number | null;
  fator: number | null;
  stage: PipelineStage;
  favorito: boolean;
  urgente?: boolean;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export const formatBRL = (n: number | null | undefined) =>
  (n ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Formata uma taxa em porcentagem: 3.5 -> "3,50%" */
export const formatPct = (n: number | null | undefined) =>
  `${(n ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

export const onlyDigits = (s: string) => s.replace(/\D/g, "");

export const isValidCPF = (input: string): boolean => {
  const cpf = onlyDigits(input);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += parseInt(cpf[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return calc(9) === parseInt(cpf[9]) && calc(10) === parseInt(cpf[10]);
};

export const formatCPF = (input: string): string => {
  const d = onlyDigits(input).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
};

// DDDs válidos no Brasil
const VALID_BR_DDDS = new Set([
  11,12,13,14,15,16,17,18,19,
  21,22,24,27,28,
  31,32,33,34,35,37,38,
  41,42,43,44,45,46,47,48,49,
  51,53,54,55,
  61,62,63,64,65,66,67,68,69,
  71,73,74,75,77,79,
  81,82,83,84,85,86,87,88,89,
  91,92,93,94,95,96,97,98,99,
]);

/**
 * Normaliza um telefone brasileiro para o formato E.164 sem o "+"
 * exigido pelo wa.me (ex.: 5511999999999).
 *
 * Regras:
 * - Remove todos os símbolos não numéricos.
 * - Aceita números com ou sem DDI 55.
 * - Exige DDD válido (2 dígitos) + 8 ou 9 dígitos do assinante.
 * - Retorna null se inválido.
 */
export const formatPhoneForWhatsApp = (phone: string | null): string | null => {
  if (!phone) return null;
  let digits = onlyDigits(phone);
  if (!digits) return null;

  // Remove zeros à esquerda (ex.: 0xx ou prefixo 00 internacional)
  digits = digits.replace(/^0+/, "");
  if (digits.startsWith("00")) digits = digits.slice(2);

  // Remove DDI 55 para validar a parte nacional
  let national = digits.startsWith("55") && digits.length > 11 ? digits.slice(2) : digits;

  // Esperamos 10 (fixo: DDD + 8) ou 11 (celular: DDD + 9) dígitos
  if (national.length !== 10 && national.length !== 11) return null;

  const ddd = parseInt(national.slice(0, 2), 10);
  if (!VALID_BR_DDDS.has(ddd)) return null;

  const subscriber = national.slice(2);
  // Celular deve começar com 9
  if (national.length === 11 && subscriber[0] !== "9") return null;
  // Fixo não pode começar com 0 ou 1
  if (national.length === 10 && /^[01]/.test(subscriber)) return null;

  return `55${national}`;
};


/** Prioridade no topo da lista de clientes: digitado, em negociação, quentes, demais. */
const STAGE_PRIORITY: Partial<Record<PipelineStage, number>> = { digitado: 0, em_negociacao: 1, quente: 2 };
export const stagePriority = (s: PipelineStage) => STAGE_PRIORITY[s] ?? 3;

/** Normaliza nome para comparação: sem acento, minúsculo, espaços simples. */
export const normalizeName = (s: string | null | undefined) =>
  (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

export type DuplicateMatch = { kind: "cpf" | "nome"; id: string; nome: string };

/** Procura cliente já cadastrado com o mesmo CPF (prioridade) ou mesmo nome. */
export const findDuplicate = (
  nome: string,
  cpf: string,
  clients: { id: string; nome: string; cpf: string | null }[],
  excludeId?: string | null,
): DuplicateMatch | null => {
  const c = onlyDigits(cpf ?? "");
  const n = normalizeName(nome);
  const others = clients.filter((x) => x.id !== excludeId);
  if (c) {
    const hit = others.find((x) => onlyDigits(x.cpf ?? "") === c);
    if (hit) return { kind: "cpf", id: hit.id, nome: hit.nome };
  }
  if (n) {
    const hit = others.find((x) => normalizeName(x.nome) === n);
    if (hit) return { kind: "nome", id: hit.id, nome: hit.nome };
  }
  return null;
};

export const compareUrgent = (a: { urgente?: boolean | null }, b: { urgente?: boolean | null }) => (b.urgente ? 1 : 0) - (a.urgente ? 1 : 0);

const WORD_FIELDS: { key: keyof Client; label: string }[] = [
  { key: "nome", label: "Nome" },
  { key: "observacoes", label: "Obs." },
  { key: "email", label: "E-mail" },
  { key: "endereco", label: "Endereço" },
  { key: "matricula", label: "Matrícula" },
  { key: "orgao_nome", label: "Órgão" },
  { key: "orgao", label: "Convênio" },
  { key: "origem", label: "Origem" },
  { key: "tipo_contrato", label: "Tipo" },
  { key: "banco_recebimento", label: "Banco" },
  { key: "agencia_recebimento", label: "Agência" },
  { key: "conta_recebimento", label: "Conta" },
  { key: "cpf", label: "CPF" },
  { key: "telefone", label: "Telefone" },
];

export type WordMatch = { label: string; snippet: string } | null;

/**
 * Busca por palavras em todos os campos de texto do cliente.
 * Ignora acentos/maiúsculas; todas as palavras precisam aparecer (em qualquer campo).
 * Retorna false se não casou; caso contrário, o primeiro campo (fora o nome) onde achou uma palavra.
 */
export const matchClientWords = (c: Partial<Client>, query: string): false | WordMatch => {
  const words = normalizeName(query).split(" ").filter(Boolean);
  if (!words.length) return null;
  const values = WORD_FIELDS.map((f) => ({ label: f.label, raw: String(c[f.key] ?? ""), norm: normalizeName(String(c[f.key] ?? "")) }));
  const all = values.map((v) => v.norm).join(" \u0001 ");
  if (!words.every((w) => all.includes(w))) return false;
  for (const v of values) {
    if (v.label === "Nome") continue;
    const w = words.find((w) => v.norm.includes(w));
    if (!w) continue;
    const flat = v.raw.replace(/\s+/g, " ").trim();
    const idx = normalizeName(flat).indexOf(w);
    const start = Math.max(0, idx - 30);
    const end = Math.min(flat.length, idx + w.length + 30);
    return { label: v.label, snippet: `${start > 0 ? "…" : ""}${flat.slice(start, end)}${end < flat.length ? "…" : ""}` };
  }
  return null;
};
