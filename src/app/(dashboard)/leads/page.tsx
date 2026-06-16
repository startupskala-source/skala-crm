"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Loader2,
  Pencil,
  Trash2,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
  FilterX,
  TrendingUp,
  DollarSign,
  Calendar,
  User,
  Building2,
  Tag,
  FileText,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  getInitials,
} from "@/lib/utils";

import type {
  Lead,
  LeadSource,
  Priority,
  Pipeline,
  PipelineStage,
  Contact,
  Company,
  Tag as TagType,
} from "@/types";

// ============================================================================
// Helpers
// ============================================================================

const SOURCE_OPTIONS: { value: LeadSource; label: string }[] = [
  { value: "WEBSITE", label: "Website" },
  { value: "REFERRAL", label: "Indicacao" },
  { value: "SOCIAL_MEDIA", label: "Redes Sociais" },
  { value: "EMAIL_CAMPAIGN", label: "Campanha de Email" },
  { value: "COLD_CALL", label: "Ligacao" },
  { value: "ADVERTISEMENT", label: "Anuncio" },
  { value: "PARTNER", label: "Parceiro" },
  { value: "EVENT", label: "Evento" },
  { value: "ORGANIC", label: "Organico" },
  { value: "OTHER", label: "Outro" },
];

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: "LOW", label: "Baixa" },
  { value: "MEDIUM", label: "Media" },
  { value: "HIGH", label: "Alta" },
  { value: "URGENT", label: "Urgente" },
];

const DEFAULT_LIMIT = 10;

function priorityBadgeVariant(priority: Priority) {
  switch (priority) {
    case "LOW":
      return "secondary" as const;
    case "MEDIUM":
      return "warning" as const;
    case "HIGH":
      return "default" as const;
    case "URGENT":
      return "destructive" as const;
  }
}

function priorityLabel(priority: Priority): string {
  const opt = PRIORITY_OPTIONS.find((o) => o.value === priority);
  return opt?.label ?? priority;
}

function sourceBadgeVariant(source: LeadSource) {
  switch (source) {
    case "WEBSITE":
    case "ORGANIC":
      return "info" as const;
    case "REFERRAL":
    case "PARTNER":
      return "success" as const;
    case "SOCIAL_MEDIA":
    case "EMAIL_CAMPAIGN":
    case "ADVERTISEMENT":
      return "warning" as const;
    case "COLD_CALL":
    case "EVENT":
      return "secondary" as const;
    default:
      return "outline" as const;
  }
}

function sourceLabel(source: LeadSource): string {
  const opt = SOURCE_OPTIONS.find((o) => o.value === source);
  return opt?.label ?? source;
}

function scoreColor(score: number): string {
  if (score >= 80) return "text-green-600 dark:text-green-400";
  if (score >= 50) return "text-yellow-600 dark:text-yellow-400";
  return "text-muted-foreground";
}

function scoreProgressColor(score: number): string {
  if (score >= 80) return "bg-green-500";
  if (score >= 50) return "bg-yellow-500";
  return "bg-muted-foreground";
}

interface LeadFormData {
  title: string;
  value: number | null;
  source: LeadSource | "";
  priority: Priority | "";
  score: number;
  expectedCloseDate: string;
  contactId: string;
  companyId: string;
  stageId: string;
  description: string;
  tagIds: string[];
}

const EMPTY_FORM: LeadFormData = {
  title: "",
  value: null,
  source: "",
  priority: "",
  score: 0,
  expectedCloseDate: "",
  contactId: "",
  companyId: "",
  stageId: "",
  description: "",
  tagIds: [],
};

// ============================================================================
// Skeleton row for loading state
// ============================================================================
function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 rounded-lg border p-4 animate-pulse"
        >
          <div className="h-4 w-48 bg-muted rounded" />
          <div className="h-4 w-20 bg-muted rounded ml-auto" />
          <div className="h-6 w-16 bg-muted rounded-full" />
          <div className="h-5 w-14 bg-muted rounded" />
          <div className="h-4 w-8 bg-muted rounded" />
          <div className="h-5 w-24 bg-muted rounded" />
          <div className="h-4 w-24 bg-muted rounded" />
          <div className="h-4 w-20 bg-muted rounded" />
          <div className="h-4 w-24 bg-muted rounded" />
          <div className="h-8 w-16 bg-muted rounded" />
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Empty state
// ============================================================================
function EmptyState({
  hasFilters,
  onClearFilters,
  onNewLead,
}: {
  hasFilters: boolean;
  onClearFilters: () => void;
  onNewLead: () => void;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-16">
        <div className="rounded-full bg-muted p-4 mb-4">
          <TrendingUp className="h-10 w-10 text-muted-foreground" />
        </div>
        {hasFilters ? (
          <>
            <h3 className="text-lg font-semibold mb-1">Nenhum lead encontrado</h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm mb-6">
              Nenhum lead corresponde aos filtros aplicados. Tente ajustar sua busca
              ou limpar os filtros.
            </p>
            <Button variant="outline" onClick={onClearFilters}>
              <FilterX className="h-4 w-4 mr-2" />
              Limpar filtros
            </Button>
          </>
        ) : (
          <>
            <h3 className="text-lg font-semibold mb-1">Nenhum lead cadastrado</h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm mb-6">
              Voce ainda nao possui leads. Crie seu primeiro lead para comecar a
              acompanhar oportunidades de negocios.
            </p>
            <Button onClick={onNewLead}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Lead
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Error state
// ============================================================================
function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-16">
        <div className="rounded-full bg-destructive/10 p-4 mb-4">
          <AlertTriangle className="h-10 w-10 text-destructive" />
        </div>
        <h3 className="text-lg font-semibold mb-1">Erro ao carregar leads</h3>
        <p className="text-sm text-muted-foreground text-center max-w-sm mb-6">
          {message}
        </p>
        <Button variant="outline" onClick={onRetry}>
          Tentar novamente
        </Button>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Pagination
// ============================================================================
interface PaginationState {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

function Pagination({
  pagination,
  onPageChange,
}: {
  pagination: PaginationState;
  onPageChange: (page: number) => void;
}) {
  const { page, totalPages, total, limit } = pagination;

  if (totalPages <= 1) return null;

  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  return (
    <div className="flex items-center justify-between px-2 py-4">
      <p className="text-sm text-muted-foreground">
        Mostrando <span className="font-medium">{startItem}</span> a{" "}
        <span className="font-medium">{endItem}</span> de{" "}
        <span className="font-medium">{total}</span> leads
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          disabled={page <= 1}
          onClick={() => onPageChange(1)}
        >
          <ChevronsLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
          let pageNum: number;
          if (totalPages <= 5) {
            pageNum = i + 1;
          } else if (page <= 3) {
            pageNum = i + 1;
          } else if (page >= totalPages - 2) {
            pageNum = totalPages - 4 + i;
          } else {
            pageNum = page - 2 + i;
          }
          return (
            <Button
              key={pageNum}
              variant={pageNum === page ? "default" : "outline"}
              size="icon"
              className="h-8 w-8"
              onClick={() => onPageChange(pageNum)}
            >
              {pageNum}
            </Button>
          );
        })}

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          disabled={page >= totalPages}
          onClick={() => onPageChange(totalPages)}
        >
          <ChevronsRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ============================================================================
// Lead Form Modal
// ============================================================================
interface LeadFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead: Lead | null;
  stages: PipelineStage[];
  contacts: Contact[];
  companies: Company[];
  tags: TagType[];
  saving: boolean;
  onSubmit: (data: LeadFormData) => Promise<void>;
}

function LeadFormModal({
  open,
  onOpenChange,
  lead,
  stages,
  contacts,
  companies,
  tags,
  saving,
  onSubmit,
}: LeadFormModalProps) {
  const [form, setForm] = useState<LeadFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof LeadFormData, string>>>({});

  const isEditing = !!lead;

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      if (lead) {
        setForm({
          title: lead.title,
          value: lead.value ?? null,
          source: lead.source ?? "",
          priority: lead.priority ?? "",
          score: lead.score ?? 0,
          expectedCloseDate: lead.expectedCloseDate
            ? new Date(lead.expectedCloseDate).toISOString().split("T")[0]
            : "",
          contactId: lead.contactId ?? "",
          companyId: lead.companyId ?? "",
          stageId: lead.stageId ?? "",
          description: lead.description ?? "",
          tagIds: lead.tags?.map((t: TagType) => t.id) ?? [],
        });
      } else {
        setForm(EMPTY_FORM);
      }
      setErrors({});
    }
  }, [open, lead]);

  const updateField = <K extends keyof LeadFormData>(
    key: K,
    value: LeadFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    const newErrors: Partial<Record<keyof LeadFormData, string>> = {};
    if (!form.title.trim()) {
      newErrors.title = "O titulo e obrigatorio";
    }
    if (!form.stageId) {
      newErrors.stageId = "Selecione um estagio do pipeline";
    }
    if (form.score < 0 || form.score > 100) {
      newErrors.score = "O score deve estar entre 0 e 100";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    await onSubmit(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Lead" : "Novo Lead"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Altere as informacoes do lead abaixo."
              : "Preencha os dados para criar um novo lead."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">
              Titulo <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="Ex: Contrato de consultoria"
              value={form.title}
              onChange={(e) => updateField("title", e.target.value)}
              className={errors.title ? "border-destructive" : ""}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Value */}
            <div className="space-y-2">
              <Label htmlFor="value">Valor</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="value"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0,00"
                  className="pl-9"
                  value={form.value ?? ""}
                  onChange={(e) =>
                    updateField(
                      "value",
                      e.target.value ? Number(e.target.value) : null
                    )
                  }
                />
              </div>
            </div>

            {/* Score */}
            <div className="space-y-2">
              <Label htmlFor="score">Score (0-100)</Label>
              <Input
                id="score"
                type="number"
                min={0}
                max={100}
                placeholder="0"
                value={form.score}
                onChange={(e) =>
                  updateField("score", Math.min(100, Math.max(0, Number(e.target.value) || 0)))
                }
                className={errors.score ? "border-destructive" : ""}
              />
              {errors.score && (
                <p className="text-xs text-destructive">{errors.score}</p>
              )}
            </div>

            {/* Source */}
            <div className="space-y-2">
              <Label htmlFor="source">Origem</Label>
              <Select
                value={form.source}
                onValueChange={(v) => updateField("source", v as LeadSource)}
              >
                <SelectTrigger id="source">
                  <SelectValue placeholder="Selecione a origem" />
                </SelectTrigger>
                <SelectContent>
                  {SOURCE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Priority */}
            <div className="space-y-2">
              <Label htmlFor="priority">Prioridade</Label>
              <Select
                value={form.priority}
                onValueChange={(v) => updateField("priority", v as Priority)}
              >
                <SelectTrigger id="priority">
                  <SelectValue placeholder="Selecione a prioridade" />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Expected Close Date */}
            <div className="space-y-2">
              <Label htmlFor="expectedCloseDate">Data Esperada de Fechamento</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="expectedCloseDate"
                  type="date"
                  className="pl-9"
                  value={form.expectedCloseDate}
                  onChange={(e) =>
                    updateField("expectedCloseDate", e.target.value)
                  }
                />
              </div>
            </div>

            {/* Stage */}
            <div className="space-y-2">
              <Label htmlFor="stageId">
                Estagio do Pipeline <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.stageId}
                onValueChange={(v) => updateField("stageId", v)}
              >
                <SelectTrigger
                  id="stageId"
                  className={errors.stageId ? "border-destructive" : ""}
                >
                  <SelectValue placeholder="Selecione o estagio" />
                </SelectTrigger>
                <SelectContent>
                  {stages.length === 0 && (
                    <SelectItem value="" disabled>
                      Nenhum estagio disponivel
                    </SelectItem>
                  )}
                  {stages.map((stage) => (
                    <SelectItem key={stage.id} value={stage.id}>
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full inline-block"
                          style={{ backgroundColor: stage.color }}
                        />
                        {stage.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.stageId && (
                <p className="text-xs text-destructive">{errors.stageId}</p>
              )}
            </div>

            {/* Contact */}
            <div className="space-y-2">
              <Label htmlFor="contactId">Contato</Label>
              <Select
                value={form.contactId}
                onValueChange={(v) => updateField("contactId", v)}
              >
                <SelectTrigger id="contactId">
                  <SelectValue placeholder="Selecione um contato" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Sem contato</SelectItem>
                  {contacts.map((contact) => (
                    <SelectItem key={contact.id} value={contact.id}>
                      {contact.name}
                      {contact.email ? ` (${contact.email})` : ""}
                    </SelectItem>
                  ))}
                  {contacts.length === 0 && (
                    <SelectItem value="" disabled>
                      Nenhum contato encontrado
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Company */}
            <div className="space-y-2">
              <Label htmlFor="companyId">Empresa</Label>
              <Select
                value={form.companyId}
                onValueChange={(v) => updateField("companyId", v)}
              >
                <SelectTrigger id="companyId">
                  <SelectValue placeholder="Selecione uma empresa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Sem empresa</SelectItem>
                  {companies.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                  {companies.length === 0 && (
                    <SelectItem value="" disabled>
                      Nenhuma empresa encontrada
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex flex-wrap gap-2 min-h-[2.5rem] rounded-md border border-input bg-background p-2">
              {form.tagIds.length === 0 && (
                <span className="text-sm text-muted-foreground px-1">
                  Selecione tags abaixo
                </span>
              )}
              {form.tagIds.map((tagId) => {
                const tag = tags.find((t) => t.id === tagId);
                if (!tag) return null;
                return (
                  <Badge
                    key={tag.id}
                    variant="secondary"
                    className="gap-1 pr-1"
                    style={{
                      backgroundColor: tag.color + "20",
                      borderColor: tag.color,
                      color: tag.color,
                    }}
                  >
                    {tag.name}
                    <button
                      type="button"
                      className="ml-1 rounded-full hover:bg-muted p-0.5"
                      onClick={() =>
                        updateField(
                          "tagIds",
                          form.tagIds.filter((id) => id !== tagId)
                        )
                      }
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                );
              })}
            </div>
            <Select
              value=""
              onValueChange={(v) => {
                if (v && !form.tagIds.includes(v)) {
                  updateField("tagIds", [...form.tagIds, v]);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Adicionar tag..." />
              </SelectTrigger>
              <SelectContent>
                {tags
                  .filter((t) => !form.tagIds.includes(t.id))
                  .map((tag) => (
                    <SelectItem key={tag.id} value={tag.id}>
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full inline-block"
                          style={{ backgroundColor: tag.color }}
                        />
                        {tag.name}
                      </div>
                    </SelectItem>
                  ))}
                {tags.length === 0 && (
                  <SelectItem value="" disabled>
                    Nenhuma tag disponivel
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Descricao</Label>
            <Textarea
              id="description"
              placeholder="Informacoes adicionais sobre o lead..."
              rows={3}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
            />
          </div>

          <Separator />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {isEditing ? "Salvar alteracoes" : "Criar Lead"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Delete confirmation dialog
// ============================================================================
function DeleteDialog({
  open,
  onOpenChange,
  leadTitle,
  deleting,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadTitle: string;
  deleting: boolean;
  onConfirm: () => Promise<void>;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir Lead</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir o lead{" "}
            <strong className="font-semibold">{leadTitle}</strong>? Esta acao nao
            pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={deleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={async (e) => {
              e.preventDefault();
              await onConfirm();
            }}
          >
            {deleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ============================================================================
// Main Page Component
// ============================================================================
export default function LeadsPage() {
  const { data: session } = useSession();
  const router = useRouter();

  // ----- Data states -----
  const [leads, setLeads] = useState<Lead[]>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: DEFAULT_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [tags, setTags] = useState<TagType[]>([]);

  // ----- UI states -----
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // ----- Search / Filters -----
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filterSource, setFilterSource] = useState<string>("");
  const [filterPriority, setFilterPriority] = useState<string>("");
  const [filterStageId, setFilterStageId] = useState<string>("");

  // ----- Modal states -----
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);

  // ----- Fetch leads -----
  const fetchLeads = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (search) params.set("search", search);
        if (filterSource) params.set("source", filterSource);
        if (filterPriority) params.set("priority", filterPriority);
        if (filterStageId) params.set("stageId", filterStageId);
        params.set("page", String(page));
        params.set("limit", String(DEFAULT_LIMIT));

        const res = await fetch(`/api/leads?${params.toString()}`);
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Erro ao carregar leads");
        }
        const data = await res.json();
        // Normalize tags from Prisma join-table format { tag: Tag }[] to Tag[]
        const normalizedLeads = (data.data ?? []).map((lead: Record<string, unknown>) => ({
          ...lead,
          tags: Array.isArray(lead.tags)
            ? (lead.tags as Array<{ tag: TagType }>).map((t: { tag: TagType }) => t.tag)
            : lead.tags,
        }));
        setLeads(normalizedLeads);
        setPagination(data.pagination);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Erro ao carregar leads";
        setError(message);
        setLeads([]);
      } finally {
        setLoading(false);
      }
    },
    [search, filterSource, filterPriority, filterStageId]
  );

  // ----- Fetch supporting data (stages, contacts, companies, tags) -----
  const fetchSupportingData = useCallback(async () => {
    try {
      const [pipelinesRes, contactsRes, companiesRes] = await Promise.all([
        fetch("/api/pipelines"),
        fetch("/api/contacts?limit=100"),
        fetch("/api/companies?limit=100"),
      ]);

      if (pipelinesRes.ok) {
        const pipelinesData = await pipelinesRes.json();
        const pipelines: Pipeline[] = pipelinesData.data ?? [];
        const allStages: PipelineStage[] = pipelines.flatMap(
          (p) => p.stages ?? []
        );
        setStages(allStages);
      }

      if (contactsRes.ok) {
        const contactsData = await contactsRes.json();
        setContacts(contactsData.data ?? []);
      }

      if (companiesRes.ok) {
        const companiesData = await companiesRes.json();
        setCompanies(companiesData.data ?? []);
      }
    } catch {
      // Non-critical - these are for form selects
      console.warn("Failed to load supporting data for form selects");
    }
  }, []);

  // ----- Fetch tags from leads (if any) or separately -----
  const fetchTags = useCallback(async () => {
    try {
      const res = await fetch("/api/leads?limit=50");
      if (res.ok) {
        const data = await res.json();
        const leadTags: TagType[] = [];
        // Normalize and collect unique tags
        const allLeads = data.data ?? [];
        for (const lead of allLeads) {
          const tags = Array.isArray(lead.tags)
            ? (lead.tags as Array<{ tag: TagType }>).map((t: { tag: TagType }) => t.tag)
            : (lead.tags as TagType[] | undefined) ?? [];
          for (const tag of tags) {
            if (!leadTags.find((lt) => lt.id === tag.id)) {
              leadTags.push(tag);
            }
          }
        }
        setTags(leadTags);
      }
    } catch {
      // Non-critical
      console.warn("Failed to fetch tags");
    }
  }, []);

  // ----- Initial load -----
  useEffect(() => {
    fetchLeads(1);
    fetchSupportingData();
    fetchTags();
  }, [fetchLeads, fetchSupportingData, fetchTags]);

  // ----- Clear filters -----
  const clearFilters = useCallback(() => {
    setSearchInput("");
    setSearch("");
    setFilterSource("");
    setFilterPriority("");
    setFilterStageId("");
  }, []);

  const hasActiveFilters = !!(search || filterSource || filterPriority || filterStageId);

  // ----- Search submit -----
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  // ----- Create / Edit submit -----
  const handleFormSubmit = async (data: LeadFormData) => {
    setSaving(true);
    try {
      const userId = session?.user?.id;
      if (!userId) {
        toast.error("Usuario nao autenticado");
        return;
      }

      if (selectedLead) {
        // Update
        const res = await fetch(`/api/leads/${selectedLead.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...data,
            userId,
            source: data.source || null,
            priority: data.priority || null,
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Erro ao atualizar lead");
        }

        toast.success("Lead atualizado com sucesso");
      } else {
        // Create
        if (!data.stageId) {
          toast.error("Selecione um estagio do pipeline");
          return;
        }

        const res = await fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...data,
            userId,
            source: data.source || null,
            priority: data.priority || null,
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Erro ao criar lead");
        }

        toast.success("Lead criado com sucesso");
      }

      setFormModalOpen(false);
      setSelectedLead(null);
      fetchLeads(pagination.page);
      fetchSupportingData();
      fetchTags();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erro ao salvar lead";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  // ----- Delete lead -----
  const handleDelete = async () => {
    if (!leadToDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/leads/${leadToDelete.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao excluir lead");
      }

      toast.success("Lead excluido com sucesso");
      setDeleteDialogOpen(false);
      setLeadToDelete(null);

      // If last item on page, go back one page
      const newPage =
        leads.length === 1 && pagination.page > 1
          ? pagination.page - 1
          : pagination.page;
      fetchLeads(newPage);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erro ao excluir lead";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  // ----- Open edit modal -----
  const openEdit = (lead: Lead) => {
    setSelectedLead(lead);
    setFormModalOpen(true);
  };

  // ----- Open create modal -----
  const openCreate = () => {
    setSelectedLead(null);
    setFormModalOpen(true);
  };

  // ----- Open delete dialog -----
  const openDelete = (lead: Lead) => {
    setLeadToDelete(lead);
    setDeleteDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* ==================== Header ==================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Leads</h1>
          <p className="text-muted-foreground mt-1">
            Gerencie suas oportunidades de negocios
          </p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus className="h-4 w-4 mr-2" />
          Novo Lead
        </Button>
      </div>

      {/* ==================== Filters ==================== */}
      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por titulo, contato ou empresa..."
                className="pl-9"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>

            <Select value={filterSource} onValueChange={setFilterSource}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder="Origem" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas origens</SelectItem>
                {SOURCE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterPriority} onValueChange={setFilterPriority}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder="Prioridade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas prioridades</SelectItem>
                {PRIORITY_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterStageId} onValueChange={setFilterStageId}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Estagio" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos estagios</SelectItem>
                {stages.map((stage) => (
                  <SelectItem key={stage.id} value={stage.id}>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full inline-block"
                        style={{ backgroundColor: stage.color }}
                      />
                      {stage.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="icon"
                onClick={clearFilters}
                title="Limpar filtros"
              >
                <FilterX className="h-4 w-4" />
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      {/* ==================== Content ==================== */}
      {loading ? (
        <Card>
          <CardContent className="p-6">
            <TableSkeleton rows={5} />
          </CardContent>
        </Card>
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchLeads(pagination.page)} />
      ) : leads.length === 0 ? (
        <EmptyState
          hasFilters={hasActiveFilters}
          onClearFilters={clearFilters}
          onNewLead={openCreate}
        />
      ) : (
        <>
          {/* Table - desktop */}
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b text-sm">
                      <th className="text-left font-medium text-muted-foreground px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          Titulo <ArrowUpDown className="h-3 w-3" />
                        </div>
                      </th>
                      <th className="text-left font-medium text-muted-foreground px-4 py-3 whitespace-nowrap">
                        Valor
                      </th>
                      <th className="text-left font-medium text-muted-foreground px-4 py-3 whitespace-nowrap">
                        Origem
                      </th>
                      <th className="text-left font-medium text-muted-foreground px-4 py-3 whitespace-nowrap">
                        Prioridade
                      </th>
                      <th className="text-left font-medium text-muted-foreground px-4 py-3 whitespace-nowrap">
                        Score
                      </th>
                      <th className="text-left font-medium text-muted-foreground px-4 py-3 whitespace-nowrap">
                        Estagio
                      </th>
                      <th className="text-left font-medium text-muted-foreground px-4 py-3 whitespace-nowrap">
                        Contato
                      </th>
                      <th className="text-left font-medium text-muted-foreground px-4 py-3 whitespace-nowrap">
                        Empresa
                      </th>
                      <th className="text-left font-medium text-muted-foreground px-4 py-3 whitespace-nowrap">
                        Criado em
                      </th>
                      <th className="text-right font-medium text-muted-foreground px-4 py-3 whitespace-nowrap w-[80px]">
                        Acoes
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {leads.map((lead) => (
                      <tr
                        key={lead.id}
                        className="border-b last:border-0 hover:bg-muted/50 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="text-xs">
                                {getInitials(lead.title)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-sm leading-tight">
                                {lead.title}
                              </p>
                                  {lead.tags && lead.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {lead.tags.slice(0, 3).map((tag) => (
                                    <span
                                      key={tag.id}
                                      className="inline-block text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                                      style={{
                                        backgroundColor: tag.color + "20",
                                        color: tag.color,
                                      }}
                                    >
                                      {tag.name}
                                    </span>
                                  ))}
                                  {lead.tags.length > 3 && (
                                    <span className="text-[10px] text-muted-foreground">
                                      +{lead.tags.length - 3}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm font-medium">
                            {lead.value != null
                              ? formatCurrency(lead.value)
                              : "-"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {lead.source ? (
                            <Badge
                              variant={sourceBadgeVariant(lead.source)}
                              className="text-[10px] px-2 py-0"
                            >
                              {sourceLabel(lead.source)}
                            </Badge>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              -
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {lead.priority ? (
                            <Badge
                              variant={priorityBadgeVariant(lead.priority)}
                              className="text-[10px] px-2 py-0"
                            >
                              {priorityLabel(lead.priority)}
                            </Badge>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              -
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 min-w-[80px]">
                            <div className="h-2 w-12 rounded-full bg-secondary overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${lead.score}%`,
                                  backgroundColor:
                                    lead.score >= 80
                                      ? "#22c55e"
                                      : lead.score >= 50
                                        ? "#eab308"
                                        : "#6b7280",
                                }}
                              />
                            </div>
                            <span
                              className={`text-sm font-medium ${scoreColor(lead.score)}`}
                            >
                              {lead.score}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {lead.stage ? (
                            <div className="flex items-center gap-1.5">
                              <span
                                className="h-2.5 w-2.5 rounded-full inline-block shrink-0"
                                style={{
                                  backgroundColor: lead.stage.color,
                                }}
                              />
                              <span className="text-sm">{lead.stage.name}</span>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              -
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {lead.contact ? (
                            <div className="flex items-center gap-1.5">
                              <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              <span className="text-sm">
                                {lead.contact.name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              -
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {lead.company ? (
                            <div className="flex items-center gap-1.5">
                              <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              <span className="text-sm">
                                {lead.company.name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              -
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-muted-foreground whitespace-nowrap">
                            {formatDate(lead.createdAt)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <span className="sr-only">Acoes</span>
                                <svg
                                  width="16"
                                  height="16"
                                  viewBox="0 0 16 16"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="text-muted-foreground"
                                >
                                  <circle
                                    cx="8"
                                    cy="3"
                                    r="1.5"
                                    fill="currentColor"
                                  />
                                  <circle
                                    cx="8"
                                    cy="8"
                                    r="1.5"
                                    fill="currentColor"
                                  />
                                  <circle
                                    cx="8"
                                    cy="13"
                                    r="1.5"
                                    fill="currentColor"
                                  />
                                </svg>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEdit(lead)}>
                                <Pencil className="h-4 w-4 mr-2" />
                                Editar
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => openDelete(lead)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Excluir
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Pagination */}
          <Pagination
            pagination={pagination}
            onPageChange={fetchLeads}
          />
        </>
      )}

      {/* ==================== Form Modal ==================== */}
      <LeadFormModal
        open={formModalOpen}
        onOpenChange={(open) => {
          setFormModalOpen(open);
          if (!open) setSelectedLead(null);
        }}
        lead={selectedLead}
        stages={stages}
        contacts={contacts}
        companies={companies}
        tags={tags}
        saving={saving}
        onSubmit={handleFormSubmit}
      />

      {/* ==================== Delete Dialog ==================== */}
      <DeleteDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          setDeleteDialogOpen(open);
          if (!open) setLeadToDelete(null);
        }}
        leadTitle={leadToDelete?.title ?? ""}
        deleting={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
