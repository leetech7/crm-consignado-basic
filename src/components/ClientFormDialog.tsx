import { useEffect, useRef, useState } from "react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { Copy, Calculator, RefreshCcw, FileText, Image as ImageIcon, Maximize2, Minimize2, ListChecks } from "lucide-react";
import { DocsSiapeBaneseDialog } from "@/components/DocsSiapeBaneseDialog";
import { ReportImageDialog } from "@/components/ReportImageDialog";
import { PortabilityReportDialog } from "@/components/PortabilityReportDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MaskedNumberInput } from "@/components/MaskedNumberInput";
import { normalizeMatricula } from "@/lib/matricula";
import { calculateChannelRps, calculateStoreValue } from "@/lib/channelRps";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { STAGES, ORGAOS, ORIGENS, TIPO_CONTRATOS, ESTADOS_CIVIS, onlyDigits, formatCPF, isValidCPF, findDuplicate, type Client, type PipelineStage } from "@/lib/pipeline";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
import { StageFlag } from "@/components/StageFlag";
import { UrgentToggle } from "@/components/UrgentToggle";
import { useAgeFactors, factorForAge } from "@/lib/ageFactors";

// Formata o telefone progressivamente da esquerda para a direita.
// Aceita digitação livre, sem prefixar DDI automaticamente.
// Formatos suportados:
//   - 10 dígitos: (11) 9999-9999
//   - 11 dígitos: (11) 99999-9999
//   - 12 dígitos: +55 (11) 9999-9999
//   - 13 dígitos: +55 (11) 99999-9999
const formatPhoneInput = (raw: string): string => {
  const d = onlyDigits(raw).slice(0, 13);
  if (!d) return "";

  let ddi = "";
  let rest = d;
  if (d.length > 11) {
    ddi = d.slice(0, d.length - 11);
    rest = d.slice(d.length - 11);
  }

  const ddd = rest.slice(0, 2);
  const sub = rest.slice(2);

  let out = "";
  if (ddi) out += `+${ddi} `;
  if (ddd) {
    out += `(${ddd}`;
    if (ddd.length === 2) out += ")";
  }
  if (sub) {
    out += " ";
    if (sub.length <= 4) out += sub;
    else if (sub.length <= 8) out += `${sub.slice(0, 4)}-${sub.slice(4)}`;
    else out += `${sub.slice(0, 5)}-${sub.slice(5)}`;
  }
  return out;
};
import { ProposalDialog } from "@/components/ProposalDialog";
import { ClientAttachments } from "@/components/ClientAttachments";
import type { ExtractedContract } from "@/lib/extract.functions";
import type { PendingFile } from "@/components/ClientAttachments";
import { ClientContracts } from "@/components/ClientContracts";

import { toast } from "sonner";

const copyToClipboard = async (text: string) => {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copiado para a área de transferência");
  } catch {
    toast.error("Não foi possível copiar");
  }
};

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  client?: Client | null;
  onSaved?: () => void;
}

const empty = {
  nome: "",
  cpf: "",
  matricula: "",
  idade: "",
  data_nascimento: "",
  telefone: "",
  orgao: "",
  orgao_nome: "",
  origem: "",
  email: "",
  estado_civil: "",
  tipo_contrato: "",
  banco_recebimento: "",
  agencia_recebimento: "",
  conta_recebimento: "",
  endereco: "",
  observacoes: "",
  proximo_contato_data: "",
  proximo_contato_hora: "",
  taxa_rps: "",
  canal_pct: "",
  loja_rps_pct: "",
  valor_bruto: "",
  compra_divida: "",
  margem_disponivel: "",
  margem_rcc: "",
  margem_rmc: "",
  nova_margem: "",
  saldo_a: "",
  juros_divida: "",
  juros_divida_pct: "",
  total_parcelas_compra: "",
  fator: "",
  stage: "novo" as PipelineStage,
};

const draftKey = (id?: string | null) => `crm:client-draft:${id ?? "new"}`;

const readDraft = (id?: string | null): typeof empty | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(draftKey(id));
    return raw ? (JSON.parse(raw) as typeof empty) : null;
  } catch {
    return null;
  }
};

const clearDraft = (id?: string | null) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(draftKey(id));
  } catch {
    /* ignore */
  }
};

export function ClientFormDialog({ open, onOpenChange, client, onSaved }: Props) {
  const { user } = useAuth();
  const [form, setForm] = useState(empty);
  const [urgente, setUrgente] = useState(false);
  useEffect(() => { setUrgente(!!client?.urgente); }, [client?.id, client?.urgente]);
  const [busy, setBusy] = useState(false);
  const [openProposal, setOpenProposal] = useState(false);
  const [openReport, setOpenReport] = useState(false);
  const [openPortabilityReport, setOpenPortabilityReport] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [contractsKey, setContractsKey] = useState(0);
  const [pendingContracts, setPendingContracts] = useState<ExtractedContract[]>([]);
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);

  const [valorBrutoTouched, setValorBrutoTouched] = useState(false);
  const [fatorTouched, setFatorTouched] = useState(false);
  const [fatorListOpen, setFatorListOpen] = useState(false);
  const [fatorSearch, setFatorSearch] = useState("");
  const [restored, setRestored] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const hydratedRef = useRef(false);
  const { data: ageFactors } = useAgeFactors();

  // Autosave: grava rascunho no navegador enquanto o formulário está aberto
  useEffect(() => {
    if (!open || !hydratedRef.current) return;
    const t = setTimeout(() => {
      try {
        window.localStorage.setItem(draftKey(client?.id), JSON.stringify(form));
        setSavedAt(new Date());
      } catch {
        /* ignore */
      }
    }, 600);
    return () => clearTimeout(t);
  }, [form, open, client?.id]);

  // Auto-preenche fator a partir da idade (a menos que editado manualmente)
  useEffect(() => {
    if (fatorTouched) return;
    const idadeNum = parseInt(form.idade, 10);
    const f = factorForAge(ageFactors, Number.isFinite(idadeNum) ? idadeNum : null);
    if (f == null) return;
    const formatted = f.toFixed(5);
    setForm((prev) => (prev.fator === formatted ? prev : { ...prev, fator: formatted }));
  }, [form.idade, ageFactors, fatorTouched]);

  const factorNum = Number(form.fator);
  const factorInvalid = form.fator !== "" && Number.isNaN(factorNum);

  // Auto-calcula valor bruto = nova margem / fator (a menos que o usuário tenha editado manualmente)
  useEffect(() => {
    const m = parseFloat(form.nova_margem);
    const f = parseFloat(form.fator);
    if (Number.isNaN(f) || f <= 0) {
      // Evita divisão por zero/fator inválido e limpa valor bruto se estava calculado
      setForm((prev) => (prev.valor_bruto === "" ? prev : { ...prev, valor_bruto: "" }));
      return;
    }
    const calc = Number.isNaN(m) ? "" : (m / f).toFixed(2);
    setForm((prev) => (prev.valor_bruto === calc ? prev : { ...prev, valor_bruto: calc }));
  }, [form.nova_margem, form.fator]);

  // Juros da dívida (R$) = compra de dívida × % juros da dívida
  useEffect(() => {
    const c = parseFloat(form.compra_divida);
    const p = parseFloat(form.juros_divida_pct);
    if (Number.isNaN(c) || Number.isNaN(p)) return;
    const calc = (c * p / 100).toFixed(2);
    setForm((prev) => (prev.juros_divida === calc ? prev : { ...prev, juros_divida: calc }));
  }, [form.compra_divida, form.juros_divida_pct]);

  // Saldo A = valor bruto − compra de dívida − juros da dívida (só recalcula quando esses campos mudam)
  const saldoInputs = `${form.valor_bruto}|${form.compra_divida}|${form.juros_divida}`;
  const saldoPrev = useRef<string | null>(null);
  useEffect(() => {
    if (saldoPrev.current === null) { saldoPrev.current = saldoInputs; if (form.saldo_a !== "") return; }
    if (saldoPrev.current === saldoInputs && form.saldo_a !== "") return;
    saldoPrev.current = saldoInputs;
    if (!form.valor_bruto && !form.compra_divida && !form.juros_divida) return;
    const calc = ((parseFloat(form.valor_bruto) || 0) - (parseFloat(form.compra_divida) || 0) - (parseFloat(form.juros_divida) || 0)).toFixed(2);
    setForm((prev) => (prev.saldo_a === calc ? prev : { ...prev, saldo_a: calc }));
  }, [saldoInputs]);

  // Nova margem (após compra) = total das parcelas da compra + margem disponível
  useEffect(() => {
    const t = parseFloat(form.total_parcelas_compra);
    const m = parseFloat(form.margem_disponivel);
    if (Number.isNaN(t) && Number.isNaN(m)) return;
    const calc = ((Number.isNaN(t) ? 0 : t) + (Number.isNaN(m) ? 0 : m)).toFixed(2);
    setForm((prev) => (prev.nova_margem === calc ? prev : { ...prev, nova_margem: calc }));
  }, [form.total_parcelas_compra, form.margem_disponivel]);

  useEffect(() => {
    if (!open) {
      hydratedRef.current = false;
      return;
    }
    setPendingContracts([]);
    setPendingFiles([]);
    const draft = readDraft(client?.id);
    if (client) {
      const pc = client.proximo_contato ? new Date(client.proximo_contato) : null;
      const pad = (n: number) => String(n).padStart(2, "0");
      const dateStr = pc ? `${pc.getFullYear()}-${pad(pc.getMonth() + 1)}-${pad(pc.getDate())}` : "";
      const timeStr = pc ? `${pad(pc.getHours())}:${pad(pc.getMinutes())}` : "";
      setForm(draft ? { ...empty, ...draft } : {
        nome: client.nome ?? "",
        cpf: client.cpf ? formatCPF(client.cpf) : "",
        matricula: client.matricula ?? "",
        idade: client.idade?.toString() ?? "",
        data_nascimento: client.data_nascimento ?? "",
        telefone: client.telefone ?? "",
        orgao: client.orgao ?? "",
        orgao_nome: client.orgao_nome ?? "",
        origem: client.origem ?? "",
        email: client.email ?? "",
        estado_civil: client.estado_civil ?? "",
        tipo_contrato: client.tipo_contrato ?? "",
        banco_recebimento: client.banco_recebimento ?? "",
        agencia_recebimento: client.agencia_recebimento ?? "",
        conta_recebimento: client.conta_recebimento ?? "",
        endereco: client.endereco ?? "",
        observacoes: client.observacoes ?? "",
        proximo_contato_data: dateStr,
        proximo_contato_hora: timeStr === "00:00" ? "" : timeStr,
        taxa_rps: client.taxa_rps?.toString() ?? "",
        canal_pct: client.canal_pct?.toString() ?? "",
        loja_rps_pct: client.loja_rps_pct?.toString() ?? "",
        valor_bruto: client.valor_bruto?.toString() ?? "",
        compra_divida: client.compra_divida?.toString() ?? "",
        margem_disponivel: client.margem_disponivel?.toString() ?? "",
        margem_rcc: client.margem_rcc?.toString() ?? "",
        margem_rmc: client.margem_rmc?.toString() ?? "",
        nova_margem: client.nova_margem?.toString() ?? "",
        saldo_a: (client as { saldo_a?: number | null }).saldo_a?.toString() ?? "",
        juros_divida: client.juros_divida?.toString() ?? "",
        total_parcelas_compra: client.total_parcelas_compra != null ? Number(client.total_parcelas_compra).toFixed(2) : "",
        juros_divida_pct: client.juros_divida_pct != null ? Number(client.juros_divida_pct).toFixed(2) : "",
        fator: client.fator != null ? Number(client.fator).toFixed(5) : "",
        stage: client.stage,
      });
    } else setForm(draft ? { ...empty, ...draft } : empty);
    setRestored(!!draft);
    setSavedAt(null);
    setValorBrutoTouched(!!(draft?.valor_bruto || client?.valor_bruto));
    // Considera o fator existente como manual se já veio salvo (não sobrescreve ao trocar idade)
    setFatorTouched(!!(draft?.fator || client?.fator));
    hydratedRef.current = true;
  }, [client, open]);


  const update = (k: keyof typeof form, v: string) => {
    if (k === "fator") setFatorTouched(true);
    setForm((f) => ({ ...f, [k]: v }));
  };

  const calcAge = (dob: string): string => {
    if (!dob) return "";
    const d = new Date(dob);
    if (isNaN(d.getTime())) return "";
    const today = new Date();
    let age = today.getFullYear() - d.getFullYear();
    const m = today.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
    return age >= 0 && age < 150 ? String(age) : "";
  };

  const formatFactorDisplay = (raw: string): string => {
    if (!raw) return "";
    const n = parseFloat(raw);
    if (!Number.isFinite(n) || n <= 0) return "";
    const d = Math.round(n * 100000).toString().padStart(6, "0");
    return `${parseInt(d.slice(0, -5), 10)},${d.slice(-5)}`;
  };

  const handleDobChange = (v: string) => {
    setForm((f) => ({ ...f, data_nascimento: v, idade: calcAge(v) || f.idade }));
  };

  const [dupWarn, setDupWarn] = useState<string | null>(null);
  const checkDup = async () => {
    if (!form.nome.trim() && !form.cpf) return;
    const { data } = await supabase.from("clients").select("id,nome,cpf");
    const dup = findDuplicate(form.nome, form.cpf, data ?? [], client?.id);
    setDupWarn(dup ? (dup.kind === "cpf" ? `Já existe um cliente com este CPF: ${dup.nome}` : `Já existe um cliente com este nome: ${dup.nome}`) : null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (form.cpf && !isValidCPF(form.cpf)) {
      toast.error("CPF inválido. Verifique os dígitos.");
      return;
    }
    if (form.fator !== "" && Number.isNaN(Number(form.fator))) {
      toast.error("Fator inválido. Informe um número válido ou deixe em branco.");
      return;
    }
    {
      const { data: existing } = await supabase.from("clients").select("id,nome,cpf");
      const dup = findDuplicate(form.nome, form.cpf, existing ?? [], client?.id);
      if (dup?.kind === "cpf") {
        toast.error(`Já existe um cliente com este CPF: ${dup.nome}`);
        return;
      }
      if (dup?.kind === "nome" && !window.confirm(`Já existe um cliente com este nome (${dup.nome}). Salvar mesmo assim?`)) return;
    }
    setBusy(true);
    const payload = {
      owner_id: client?.owner_id ?? user.id,
      nome: form.nome.trim(),
      cpf: form.cpf ? formatCPF(form.cpf) : null,
      matricula: normalizeMatricula(form.matricula),
      idade: form.idade ? parseInt(form.idade) : null,
      data_nascimento: form.data_nascimento || null,
      telefone: form.telefone || null,
      orgao: form.orgao || null,
      orgao_nome: form.orgao_nome.trim() || null,
      origem: form.origem || null,
      email: form.email.trim() || null,
      estado_civil: form.estado_civil || null,
      tipo_contrato: form.tipo_contrato || null,
      banco_recebimento: form.banco_recebimento.trim() || null,
      agencia_recebimento: form.agencia_recebimento.trim() || null,
      conta_recebimento: form.conta_recebimento.trim() || null,
      endereco: form.endereco || null,
      observacoes: form.observacoes || null,
      proximo_contato: form.proximo_contato_data
        ? new Date(`${form.proximo_contato_data}T${form.proximo_contato_hora || "09:00"}`).toISOString()
        : null,
      taxa_rps: form.taxa_rps ? parseFloat(form.taxa_rps) : 0,
      canal_pct: form.canal_pct ? Number(form.canal_pct) : null,
      loja_rps_pct: form.loja_rps_pct ? Number(form.loja_rps_pct) : null,
      valor_bruto: form.valor_bruto ? parseFloat(form.valor_bruto) : 0,
      valor_rps_total: form.saldo_a && form.taxa_rps
        ? Number((parseFloat(form.saldo_a) * parseFloat(form.taxa_rps) / 100).toFixed(2))
        : 0,
      compra_divida: form.compra_divida ? parseFloat(form.compra_divida) : 0,
      margem_disponivel: form.margem_disponivel ? parseFloat(form.margem_disponivel) : 0,
      margem_rcc: form.margem_rcc ? parseFloat(form.margem_rcc) : 0,
      margem_rmc: form.margem_rmc ? parseFloat(form.margem_rmc) : 0,
      nova_margem: form.nova_margem ? parseFloat(form.nova_margem) : null,
      saldo_a: form.saldo_a ? parseFloat(form.saldo_a) : null,
      juros_divida: form.juros_divida ? parseFloat(form.juros_divida) : null,
      total_parcelas_compra: form.total_parcelas_compra ? Math.round(parseFloat(form.total_parcelas_compra) * 100) / 100 : null,
      juros_divida_pct: form.juros_divida_pct ? Math.round(parseFloat(form.juros_divida_pct) * 100) / 100 : null,
      fator: form.fator ? Number(parseFloat(form.fator).toFixed(5)) : null,
      stage: form.stage,
    };

    try {
      const { data: saved, error } = client
        ? await supabase.from("clients").update(payload).eq("id", client.id).select("id").single()
        : await supabase.from("clients").insert(payload).select("id").single();

      if (error) {
        toast.error(error.message);
        return;
      }

      // Contratos extraídos da IA em cliente novo: grava agora que existe o id.
      if (!client && saved?.id && pendingContracts.length) {
        const { error: cErr } = await supabase.from("client_contracts").insert(
          pendingContracts.map((c) => ({ ...c, client_id: saved.id, created_by: user.id, origem: "ia" })),
        );
        if (cErr) toast.error(`Cliente salvo, mas os contratos não puderam ser gravados: ${cErr.message}`);
      }

      // Anexos enviados antes de salvar o cliente: move do rascunho para a pasta do cliente.
      if (!client && saved?.id) {
        for (const f of pendingFiles) {
          const newName = `${saved.id}/${crypto.randomUUID()}-${f.file_name.replace(/[^\w.\-]+/g, "_")}`;
          const { error: mvErr } = await supabase.storage.from("client-attachments").move(f.storage_path, newName);
          if (mvErr) {
            toast.error(`Anexo "${f.file_name}" não pôde ser vinculado: ${mvErr.message}`);
            continue;
          }
          const { error: aErr } = await supabase.from("client_attachments").insert({
            client_id: saved.id,
            uploaded_by: user.id,
            storage_path: newName,
            file_name: f.file_name,
            mime_type: f.mime_type,
            size_bytes: f.size_bytes,
            categoria: f.categoria,
          });
          if (aErr) toast.error(`Anexo "${f.file_name}" não pôde ser registrado: ${aErr.message}`);
        }
      }
      setPendingContracts([]);
      setPendingFiles([]);

      toast.success(client ? "Cliente atualizado" : "Cliente cadastrado");
      hydratedRef.current = false;
      clearDraft(client?.id);
      setRestored(false);
      setSavedAt(null);
      setForm(empty);
      onOpenChange(false);
      onSaved?.();
    } catch (err: any) {
      toast.error(err?.message || "Erro inesperado ao salvar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  const discardDraft = () => {
    hydratedRef.current = false;
    clearDraft(client?.id);
    setRestored(false);
    setSavedAt(null);
    setPendingContracts([]);
    setPendingFiles([]);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`overflow-y-auto rounded-xl p-4 sm:p-6 lg:p-8 transition-all duration-200 ${
          isFullscreen
            ? "!inset-0 !h-screen !max-h-screen !w-screen !max-w-none !translate-x-0 !translate-y-0 rounded-none"
            : "!w-[calc(100vw-1rem)] !max-w-[calc(100vw-1rem)] sm:!w-[calc(100vw-2rem)] sm:!max-w-[1440px] max-h-[94dvh]"
        }`}
        onInteractOutside={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onFocusOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => {
          if (isFullscreen) {
            e.preventDefault();
            setIsFullscreen(false);
          } else {
            e.preventDefault();
          }
        }}
      >
        <DialogHeader className="flex-row items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <DialogTitle>{client ? "Editar cliente" : "Novo cliente"}</DialogTitle>
            <p className="text-xs text-muted-foreground">
              {restored
                ? "Rascunho recuperado — suas alterações não salvas foram restauradas."
                : savedAt
                  ? `Rascunho salvo automaticamente às ${savedAt.toLocaleTimeString("pt-BR")}`
                  : "As alterações são guardadas automaticamente neste navegador."}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 gap-1.5"
            onClick={() => setIsFullscreen((v) => !v)}
            title={isFullscreen ? "Sair da tela cheia" : "Expandir para tela cheia"}
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            <span className="hidden sm:inline">{isFullscreen ? "Reduzir" : "Expandir"}</span>
          </Button>
        </DialogHeader>

        <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 lg:gap-6 xl:grid-cols-3">
          <div className="lg:col-span-2 xl:col-span-3 space-y-2 rounded-md border border-border/50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Anexos (extrato de consignados, contracheque, RG, etc.)</Label>
              <Button type="button" variant="outline" size="sm" className="shrink-0 gap-1.5" onClick={() => setDocsOpen(true)}>
                <ListChecks className="h-4 w-4" />Docs para Siape - Banese
              </Button>
            </div>
            <ClientAttachments
              clientId={client?.id}
              pending={!client}
              current={{ nome: form.nome, cpf: form.cpf, matricula: form.matricula, data_nascimento: form.data_nascimento, orgao: form.orgao, orgao_nome: form.orgao_nome, email: form.email, estado_civil: form.estado_civil, margem_disponivel: form.margem_disponivel, margem_rcc: form.margem_rcc, margem_rmc: form.margem_rmc, banco_recebimento: form.banco_recebimento, agencia_recebimento: form.agencia_recebimento, conta_recebimento: form.conta_recebimento }}
              onApply={(f) => setForm((prev) => ({ ...prev, ...f, idade: f.data_nascimento ? calcAge(f.data_nascimento) || prev.idade : prev.idade }))}
              onContractsSaved={() => setContractsKey((k) => k + 1)}
              onPendingContracts={setPendingContracts}
              onPendingFilesChange={setPendingFiles}
            />
          <DocsSiapeBaneseDialog open={docsOpen} onOpenChange={setDocsOpen} />
        </div>

          <div className="lg:col-span-2 xl:col-span-3 grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] sm:gap-5">
            <div className="min-w-0 space-y-1.5">
              <Label>Nome *</Label>
              <Input required value={form.nome} onChange={(e) => { update("nome", e.target.value); setDupWarn(null); }} onBlur={checkDup} />
              {dupWarn && <p className="text-xs font-medium text-destructive">{dupWarn}</p>}
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label>CPF</Label>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <Input
                  value={form.cpf}
                  onChange={(e) => update("cpf", formatCPF(e.target.value))}
                  onBlur={(e) => {
                    const v = e.target.value;
                    if (v && !isValidCPF(v)) toast.error("CPF inválido");
                    else checkDup();
                  }}
                  onPaste={(e) => {
                    e.preventDefault();
                    const text = e.clipboardData.getData("text");
                    update("cpf", formatCPF(text));
                  }}
                  onKeyDown={(e) => {
                    // Permite teclas de controle/navegação; bloqueia letras e símbolos
                    if (
                      ["Backspace", "Tab", "ArrowLeft", "ArrowRight", "Home", "End", "Delete"].includes(e.key) ||
                      e.ctrlKey ||
                      e.metaKey
                    ) {
                      return;
                    }
                    if (!/^\d$/.test(e.key)) {
                      e.preventDefault();
                    }
                  }}
                  placeholder="000.000.000-00"
                  inputMode="numeric"
                  maxLength={14}
                  aria-invalid={!!form.cpf && !isValidCPF(form.cpf)}
                  className={`${form.cpf && !isValidCPF(form.cpf) ? "border-destructive focus-visible:ring-destructive" : ""}`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0 h-8 w-8"
                  disabled={!form.cpf}
                  onClick={() => copyToClipboard(form.cpf)}
                  title="Copiar CPF"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              {form.cpf && !isValidCPF(form.cpf) && (
                <p className="text-xs text-destructive">CPF inválido</p>
              )}
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label>Telefone</Label>
              <div className="flex items-center gap-1.5">
                <Input
                  className="min-w-0 flex-1"
                  value={form.telefone}
                  onChange={(e) => update("telefone", formatPhoneInput(e.target.value))}
                  placeholder="+55 (11) 99999-9999"
                  inputMode="tel"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0 h-7 w-7"
                  disabled={!form.telefone}
                  onClick={() => copyToClipboard(form.telefone)}
                  title="Copiar telefone"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="cliente-matricula">Matrícula</Label>
              <Input id="cliente-matricula" type="text" value={form.matricula} onChange={(e) => update("matricula", e.target.value)} />
            </div>
          </div>

          {/* Linha 2: nascimento, idade, telefone, convênio e origem em grade compacta */}
          <div className="lg:col-span-2 xl:col-span-3 grid grid-cols-[9.5rem_7rem_minmax(0,1fr)] gap-x-3 gap-y-2.5 lg:grid-cols-[9.5rem_7rem_minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] [&_label]:text-xs [&_input]:h-9 [&_input]:text-sm">
            <div className="min-w-0 space-y-1">
              <Label>Nascimento</Label>
              <div className="flex items-center gap-1.5">
                <Input
                  className="min-w-0 flex-1"
                  type="date"
                  value={form.data_nascimento}
                  onChange={(e) => handleDobChange(e.target.value)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0 h-7 w-7"
                  disabled={!form.data_nascimento}
                  onClick={() => copyToClipboard(form.data_nascimento)}
                  title="Copiar data de nascimento"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <div className="min-w-0 space-y-1">
              <Label>Idade</Label>
              <div className="flex items-center gap-1.5">
                <Input
                  className="min-w-0 flex-1"
                  type="number"
                  value={form.idade}
                  onChange={(e) => update("idade", e.target.value)}
                  readOnly={!!form.data_nascimento}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0 h-7 w-7"
                  disabled={!form.idade}
                  onClick={() => copyToClipboard(form.idade)}
                  title="Copiar idade"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <div className="min-w-0 space-y-1 lg:w-3/5">
              <Label>Convênio</Label>
              <Select value={form.orgao || undefined} onValueChange={(v) => update("orgao", v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  {ORGAOS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                  {form.orgao && !ORGAOS.includes(form.orgao as typeof ORGAOS[number]) && (
                    <SelectItem value={form.orgao} disabled>(legado: {form.orgao})</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0 space-y-1 col-span-3 lg:col-span-1 lg:w-7/10">
              <Label htmlFor="cliente-orgao">Órgão</Label>
              <Input id="cliente-orgao" value={form.orgao_nome} onChange={(e) => update("orgao_nome", e.target.value)} />
            </div>
            <div className="min-w-0 space-y-1 col-span-3 lg:col-span-1">
              <Label>Origem</Label>
              <Select value={form.origem || undefined} onValueChange={(v) => update("origem", v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="De onde veio..." /></SelectTrigger>
                <SelectContent>
                  {ORIGENS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                  {form.origem && !ORIGENS.includes(form.origem as typeof ORIGENS[number]) && (
                    <SelectItem value={form.origem} disabled>(legado: {form.origem})</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="lg:col-span-2 xl:col-span-3 grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,3fr)] [&_label]:text-xs">
            <div className="min-w-0 space-y-1">
              <Label htmlFor="cliente-email">E-mail</Label>
              <div className="flex items-center gap-1.5">
                <Input id="cliente-email" type="email" className="h-9 text-sm" value={form.email} placeholder="nome@exemplo.com" onChange={(e) => update("email", e.target.value)} />
                <Button type="button" variant="outline" size="icon" className="h-9 w-9 shrink-0" disabled={!form.email} onClick={() => copyToClipboard(form.email)} title="Copiar e-mail">
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              {form.email && !EMAIL_RE.test(form.email.trim()) && <p className="text-xs text-destructive">E-mail inválido</p>}
            </div>
            <div className="min-w-0 space-y-1">
              <Label>Estado civil</Label>
              <Select value={form.estado_civil || undefined} onValueChange={(v) => update("estado_civil", v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  {ESTADOS_CIVIS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                  {form.estado_civil && !ESTADOS_CIVIS.includes(form.estado_civil as typeof ESTADOS_CIVIS[number]) && (
                    <SelectItem value={form.estado_civil} disabled>{form.estado_civil}</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0 space-y-1 sm:col-span-2 lg:col-span-1">
              <Label htmlFor="cliente-endereco">Endereço</Label>
              <Input id="cliente-endereco" className="h-9 text-sm" value={form.endereco} onChange={(e) => update("endereco", e.target.value)} />
            </div>
          </div>
          <fieldset className="col-span-full min-w-0">
            <legend className="mb-2 text-xs font-semibold text-muted-foreground">Recebimento do salário / benefício</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)]">
              <div className="col-span-2 min-w-0 space-y-1 sm:col-span-1">
                <Label htmlFor="banco-recebimento" className="text-xs">Banco de recebimento</Label>
                <Input id="banco-recebimento" className="h-9 text-sm" value={form.banco_recebimento} onChange={(e) => update("banco_recebimento", e.target.value)} />
              </div>
              <div className="min-w-0 space-y-1">
                <Label htmlFor="agencia-recebimento" className="text-xs">Agência</Label>
                <Input id="agencia-recebimento" className="h-9 text-sm" value={form.agencia_recebimento} onChange={(e) => update("agencia_recebimento", e.target.value)} />
              </div>
              <div className="min-w-0 space-y-1">
                <Label htmlFor="conta-recebimento" className="text-xs">Conta de recebimento</Label>
                <Input id="conta-recebimento" className="h-9 text-sm" value={form.conta_recebimento} onChange={(e) => update("conta_recebimento", e.target.value)} />
              </div>
            </div>
          </fieldset>
          <div className="space-y-1.5">
            <Label>Agendado para</Label>
            <Input
              type="date"
              value={form.proximo_contato_data}
              onChange={(e) => update("proximo_contato_data", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Horário</Label>
            <Input
              type="time"
              className="px-3 py-2 text-base"
              value={form.proximo_contato_hora}
              onChange={(e) => update("proximo_contato_hora", e.target.value)}
              placeholder="--:--"
              disabled={!form.proximo_contato_data}
            />
            <p className="text-xs text-muted-foreground">Opcional (padrão 09:00)</p>
          </div>
          <div className="col-span-full rounded-md border border-success/40 bg-success/10 p-3">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-success">Valores</div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 [&_input]:h-9 [&_input]:text-sm [&_input]:text-right [&_input]:font-mono [&_label]:text-xs">
              <div className="min-w-0 space-y-1">
                <Label>Margem disponível</Label>
                <MaskedNumberInput kind="brl" allowNegative value={form.margem_disponivel} onChange={(v) => update("margem_disponivel", v)} />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>Compra de dívida (saldo)</Label>
                <MaskedNumberInput kind="brl" value={form.compra_divida} onChange={(v) => update("compra_divida", v)} />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>% de juros da dívida</Label>
                <MaskedNumberInput kind="pct" value={form.juros_divida_pct} onChange={(v) => update("juros_divida_pct", v)} />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>Juros da dívida (R$)</Label>
                <MaskedNumberInput kind="brl" value={form.juros_divida} readOnly className="bg-muted/50 text-calc" title="Compra de dívida × % de juros da dívida" />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>Total das parcelas da compra</Label>
                <MaskedNumberInput kind="brl" value={form.total_parcelas_compra} onChange={(v) => update("total_parcelas_compra", v)} />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>Nova margem (após compra)</Label>
                <MaskedNumberInput kind="brl" value={form.nova_margem} readOnly className="bg-muted/50 text-calc" />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>Fator</Label>
                <Popover open={fatorListOpen} onOpenChange={setFatorListOpen}>
                <PopoverAnchor asChild>
                <div className="relative">
                  <Input
                    className={`pr-8 ${factorInvalid ? "border-destructive focus-visible:ring-destructive" : ""}`}
                    type="text"
                    inputMode="numeric"
                    value={formatFactorDisplay(form.fator)}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 10);
                      if (!digits) { update("fator", ""); return; }
                      update("fator", (parseInt(digits, 10) / 100000).toFixed(5));
                    }}
                    onFocus={(e) => {
                      const el = e.currentTarget;
                      requestAnimationFrame(() => { const len = el.value.length; el.setSelectionRange(len, len); });
                    }}
                    onClick={(e) => { const el = e.currentTarget; const len = el.value.length; el.setSelectionRange(len, len); setFatorListOpen(true); }}
                    placeholder="0,00000"
                    title="Opcional. Dígitos entram pela direita (234 → 0,00234)"
                    aria-invalid={factorInvalid}
                  />
                  <Button type="button" variant="ghost" size="icon" className="absolute right-0.5 top-1 h-7 w-7" disabled={!form.fator} onClick={() => copyToClipboard(formatFactorDisplay(form.fator))} title="Copiar fator">
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
                </PopoverAnchor>
                <PopoverContent side="right" align="start" className="w-[min(16rem,calc(100vw-2rem))] p-2" onOpenAutoFocus={(e) => e.preventDefault()}>
                  <Input className="mb-2 h-8 text-xs" inputMode="numeric" placeholder="Buscar idade" value={fatorSearch} onChange={(e) => setFatorSearch(e.target.value.replace(/\D/g, ""))} />
                  {ageFactors.length === 0 ? (
                    <p className="p-2 text-xs text-muted-foreground">Nenhum fator cadastrado. <a href="/app/fatores" className="text-primary underline">Abrir Fatores</a></p>
                  ) : (
                    <div className="max-h-64 overflow-y-auto text-sm">
                      <div className="sticky top-0 grid grid-cols-2 bg-popover px-2 py-1 text-[11px] font-semibold text-muted-foreground"><span>Idade</span><span className="text-right">Fator</span></div>
                      {ageFactors.filter((r) => !fatorSearch || String(r.idade).startsWith(fatorSearch)).map((r) => {
                        const isAge = String(r.idade) === form.idade;
                        return (
                          <button type="button" key={r.idade} ref={isAge ? (el) => el?.scrollIntoView({ block: "center" }) : undefined}
                            onClick={() => { update("fator", Number(r.fator).toFixed(5)); setFatorListOpen(false); }}
                            className={`grid w-full grid-cols-2 rounded px-2 py-1 text-left hover:bg-accent ${isAge ? "bg-primary/15 font-semibold text-primary" : ""}`}>
                            <span>{r.idade} anos</span><span className="text-right font-mono">{formatFactorDisplay(String(r.fator))}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </PopoverContent>
                </Popover>
                {factorInvalid && <p className="text-[11px] text-destructive">Fator inválido</p>}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <Label className="truncate">Valor bruto</Label>
                  
                </div>
                <div className="relative">
                  <MaskedNumberInput kind="brl" readOnly className="pr-8 bg-muted/50 text-calc" value={form.valor_bruto} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0.5 top-1 h-7 w-7"
                    title="Recalcular: Nova margem ÷ Fator"
                    disabled={!form.nova_margem || !form.fator || Number(form.fator) <= 0}
                    onClick={() => { setValorBrutoTouched(false); update("valor_bruto", ""); }}
                  >
                    <RefreshCcw className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <div className="min-w-0 space-y-1">
                <Label>Saldo A</Label>
                <MaskedNumberInput
                  kind="brl"
                  readOnly
                  className="bg-muted/50 text-calc"
                  title="Valor bruto − Compra de dívida − Juros da dívida (R$)"
                  value={form.saldo_a}
                />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>RPS %</Label>
                <MaskedNumberInput kind="pct" value={form.taxa_rps} onChange={(v) => update("taxa_rps", v)} />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>Valor do RPS</Label>
                <Input
                  readOnly
                  className="bg-muted font-bold italic text-calc"
                  title="Saldo A × RPS %"
                  value={
                    form.saldo_a && form.taxa_rps
                      ? (parseFloat(form.saldo_a) * parseFloat(form.taxa_rps) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                      : "R$ 0,00"
                  }
                />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>Líquido cliente</Label>
                <Input
                  readOnly
                  className="bg-muted font-semibold text-calc"
                  title="Saldo A − Valor do RPS"
                  value={(() => {
                    const sa = parseFloat(form.saldo_a) || 0;
                    const tx = parseFloat(form.taxa_rps) || 0;
                    const rps = sa * tx / 100;
                    return (sa - rps).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
                  })()}
                />
              </div>

              <div className="min-w-0 space-y-1">
                <Label>Canal %</Label>
                <MaskedNumberInput kind="pct" value={form.canal_pct} onChange={(v) => update("canal_pct", v)} title="Canal %" />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>RPS canal</Label>
                <MaskedNumberInput kind="brl" readOnly className="bg-muted/50 text-calc" title="Valor bruto × Canal %" value={calculateChannelRps(Number(form.valor_bruto), Number(form.canal_pct)).toFixed(2)} />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>% Loja RPS</Label>
                <MaskedNumberInput kind="pct" value={form.loja_rps_pct} onChange={(v) => update("loja_rps_pct", v)} title="% Loja RPS" />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>Valor loja</Label>
                <MaskedNumberInput kind="brl" readOnly className="bg-muted/50 text-calc" title="Saldo A × % Loja RPS" value={calculateStoreValue(Number(form.saldo_a), Number(form.loja_rps_pct)).toFixed(2)} />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>Margem RCC</Label>
                <MaskedNumberInput kind="brl" allowNegative value={form.margem_rcc} onChange={(v) => update("margem_rcc", v)} />
              </div>
              <div className="min-w-0 space-y-1">
                <Label>Margem RMC</Label>
                <MaskedNumberInput kind="brl" allowNegative value={form.margem_rmc} onChange={(v) => update("margem_rmc", v)} />
              </div>
            </div>
          </div>
          <div className="lg:col-span-2 xl:col-span-3 flex flex-wrap items-end gap-x-3 gap-y-2">
            <div className="min-w-0 flex-1 space-y-1.5">
              <Label>Estágio</Label>
              <div className="flex flex-wrap gap-1.5">
                {client?.id && <UrgentToggle clientId={client.id} value={urgente} onChange={setUrgente} showLabel className="h-6" />}
                {STAGES.map((s) => (
                  <button key={s.id} type="button" onClick={() => update("stage", s.id)} title={s.label} className="transition-transform hover:scale-105">
                    <StageFlag stage={s.id} active={form.stage === s.id} />
                  </button>
                ))}
              </div>
            </div>
            <div className="w-full shrink-0 space-y-1.5 sm:w-56">
              <Label>Tipo de contrato</Label>
              <Select value={form.tipo_contrato || undefined} onValueChange={(v) => update("tipo_contrato", v)}>
                <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  {TIPO_CONTRATOS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  {form.tipo_contrato && !TIPO_CONTRATOS.includes(form.tipo_contrato as typeof TIPO_CONTRATOS[number]) && (
                    <SelectItem value={form.tipo_contrato} disabled>(legado: {form.tipo_contrato})</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="lg:col-span-2 xl:col-span-3 space-y-1.5">
            <Label>Observações</Label>
            <Textarea rows={5} className="min-h-[120px] sm:min-h-[180px]" value={form.observacoes} onChange={(e) => update("observacoes", e.target.value)} />
          </div>
          {client && (
            <div className="lg:col-span-2 xl:col-span-3 space-y-2 rounded-md border border-border/50 p-3">
              <Label>Contratos consignados vigentes</Label>
              <ClientContracts clientId={client.id} reloadKey={contractsKey} />
            </div>
          )}
          <DialogFooter className="lg:col-span-2 xl:col-span-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Button type="button" variant="secondary" className="w-full" onClick={() => setOpenProposal(true)}>
              <FileText className="mr-2 h-4 w-4" />Gerar proposta
            </Button>
            <Button type="button" variant="secondary" className="w-full" onClick={() => setOpenReport(true)}>
              <ImageIcon className="mr-2 h-4 w-4" />Simulação (imagem)
            </Button>
            {client && <Button type="button" variant="secondary" className="w-full" onClick={() => setOpenPortabilityReport(true)}><FileText className="mr-2 h-4 w-4" />Relatório dos contratos</Button>}
            <Button type="button" variant="outline" className="w-full" onClick={discardDraft}>Cancelar</Button>
            <Button type="submit" className="w-full" disabled={busy} style={{ background: "var(--gradient-primary)" }}>
              {busy ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>

        </form>
        <ProposalDialog
          open={openProposal}
          onOpenChange={setOpenProposal}
          nome={form.nome}
          telefone={form.telefone}
          valorBruto={parseFloat(form.valor_bruto) || 0}
          taxaRps={parseFloat(form.taxa_rps) || 0}
          compraDivida={parseFloat(form.compra_divida) || 0}
          clientId={client?.id ?? null}
        />
        <ReportImageDialog
          open={openReport}
          onOpenChange={setOpenReport}
          nome={form.nome}
          telefone={form.telefone}
          orgao={form.orgao}
          valorBruto={parseFloat(form.valor_bruto) || 0}
          taxaRps={parseFloat(form.taxa_rps) || 0}
          compraDivida={parseFloat(form.compra_divida) || 0}
          margem={parseFloat(form.margem_disponivel) || 0}
          fator={form.fator ? parseFloat(form.fator) : null}
        />
        {client && <PortabilityReportDialog open={openPortabilityReport} onOpenChange={setOpenPortabilityReport} client={client} />}
      </DialogContent>
    </Dialog>

  );
}
