"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import {
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
  GripVertical,
  Loader2,
  AlertCircle,
  PackageOpen,
  Search,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

interface PipelineData {
  id: string;
  name: string;
  description?: string | null;
  isDefault: boolean;
  stages: StageData[];
  _count?: { stages: number };
}

interface StageData {
  id: string;
  name: string;
  color: string;
  order: number;
  probability: number;
  _count?: { leads: number; deals: number };
}

interface DealUser {
  id: string;
  name: string;
  avatar?: string | null;
}

interface DealContact {
  id: string;
  name: string;
  email?: string;
  phone?: string;
}

interface DealCompany {
  id: string;
  name: string;
}

interface DealStage {
  id: string;
  name: string;
  color: string;
  order: number;
  pipeline?: { id: string; name: string };
}

interface DealData {
  id: string;
  title: string;
  value: number;
  status: "OPEN" | "WON" | "LOST";
  probability: number;
  expectedCloseDate?: string | null;
  closedDate?: string | null;
  lostReason?: string | null;
  description?: string | null;
  userId: string;
  contactId?: string | null;
  companyId?: string | null;
  stageId: string;
  contact?: DealContact | null;
  company?: DealCompany | null;
  stage?: DealStage | null;
  user?: DealUser | null;
  createdAt: string;
  updatedAt: string;
}

interface ContactOption {
  id: string;
  name: string;
  email?: string | null;
}

interface CompanyOption {
  id: string;
  name: string;
}

interface DealFormData {
  title: string;
  value: string;
  stageId: string;
  probability: string;
  contactId: string;
  companyId: string;
  expectedCloseDate: string;
  status: "OPEN" | "WON" | "LOST";
  lostReason: string;
  description: string;
}

const EMPTY_FORM: DealFormData = {
  title: "",
  value: "",
  stageId: "",
  probability: "50",
  contactId: "",
  companyId: "",
  expectedCloseDate: "",
  status: "OPEN",
  lostReason: "",
  description: "",
};

const STATUS_OPTIONS = [
  { value: "OPEN", label: "Aberto" },
  { value: "WON", label: "Ganho" },
  { value: "LOST", label: "Perdido" },
] as const;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getStatusBadgeVariant(status: string) {
  switch (status) {
    case "WON":
      return "success" as const;
    case "LOST":
      return "destructive" as const;
    default:
      return "info" as const;
  }
}

function getStatusLabel(status: string) {
  switch (status) {
    case "WON":
      return "Ganho";
    case "LOST":
      return "Perdido";
    default:
      return "Aberto";
  }
}

function getStageTotalValue(deals: DealData[]): number {
  return deals.reduce((acc, d) => acc + d.value, 0);
}

// ─── Skeleton Column ─────────────────────────────────────────────────────────

function SkeletonColumn() {
  return (
    <div className="flex w-[280px] shrink-0 flex-col rounded-lg border bg-muted/30">
      <div className="flex items-center gap-2 p-3">
        <div className="h-3 w-3 animate-pulse rounded-full bg-muted-foreground/20" />
        <div className="h-4 w-24 animate-pulse rounded bg-muted-foreground/20" />
        <div className="ml-auto h-5 w-8 animate-pulse rounded-full bg-muted-foreground/20" />
      </div>
      <div className="space-y-2 p-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-lg border bg-card p-3"
          >
            <div className="mb-2 h-4 w-3/4 rounded bg-muted-foreground/20" />
            <div className="mb-3 h-5 w-1/2 rounded bg-muted-foreground/20" />
            <div className="mb-2 h-3 w-2/3 rounded bg-muted-foreground/20" />
            <div className="h-2 w-full rounded-full bg-muted-foreground/20" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function PipelinePage() {
  const { data: session } = useSession();

  // ── Data state ──────────────────────────────────────────────────────────
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pipelines, setPipelines] = useState<PipelineData[]>([]);
  const [selectedPipelineId, setSelectedPipelineId] = useState<string>("");
  const [deals, setDeals] = useState<DealData[]>([]);
  const [contacts, setContacts] = useState<ContactOption[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [dealsLoading, setDealsLoading] = useState(false);

  // ── Deal form state ─────────────────────────────────────────────────────
  const [formOpen, setFormOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<DealData | null>(null);
  const [form, setForm] = useState<DealFormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // ── Delete dialog state ─────────────────────────────────────────────────
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingDeal, setDeletingDeal] = useState<DealData | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // ── Selected pipeline stages (computed) ─────────────────────────────────
  const selectedPipeline = pipelines.find((p) => p.id === selectedPipelineId);
  const stages = selectedPipeline?.stages ?? [];
  const sortedStages = [...stages].sort((a, b) => a.order - b.order);

  // ── Deals grouped by stage (computed) ───────────────────────────────────
  const stageDealsMap: Record<string, DealData[]> = {};
  for (const stage of sortedStages) {
    stageDealsMap[stage.id] = deals.filter((d) => d.stageId === stage.id);
  }

  // ── Fetch pipelines ─────────────────────────────────────────────────────
  const fetchPipelines = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/pipelines");
      if (!res.ok) throw new Error("Falha ao carregar pipelines");
      const json = await res.json();
      const data: PipelineData[] = json.data ?? json;
      setPipelines(data);

      // Auto-select first (or default) pipeline
      if (data.length > 0) {
        const defaultPipe =
          data.find((p) => p.isDefault) ?? data[0];
        setSelectedPipelineId((prev) => prev || defaultPipe.id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao carregar pipelines"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Fetch deals ─────────────────────────────────────────────────────────
  const fetchDeals = useCallback(async () => {
    if (!selectedPipelineId) return;
    try {
      setDealsLoading(true);
      const res = await fetch(
        `/api/deals?pipelineId=${selectedPipelineId}&limit=100&sortBy=createdAt&sortOrder=desc`
      );
      if (!res.ok) throw new Error("Falha ao carregar negócios");
      const json = await res.json();
      const data: DealData[] = json.data ?? [];
      setDeals(data);
    } catch (err) {
      toast.error("Erro ao carregar negócios");
    } finally {
      setDealsLoading(false);
    }
  }, [selectedPipelineId]);

  // ── Fetch contacts ──────────────────────────────────────────────────────
  const fetchContacts = useCallback(async () => {
    try {
      const res = await fetch("/api/contacts?limit=200");
      if (!res.ok) return;
      const json = await res.json();
      const data: ContactOption[] = (json.data ?? []).map(
        (c: { id: string; name: string; email?: string | null }) => ({
          id: c.id,
          name: c.name,
          email: c.email,
        })
      );
      setContacts(data);
    } catch {
      // Silently fail – contacts are optional for the form
    }
  }, []);

  // ── Fetch companies ─────────────────────────────────────────────────────
  const fetchCompanies = useCallback(async () => {
    try {
      const res = await fetch("/api/companies?limit=200");
      if (!res.ok) return;
      const json = await res.json();
      const data: CompanyOption[] = (json.data ?? []).map(
        (c: { id: string; name: string }) => ({
          id: c.id,
          name: c.name,
        })
      );
      setCompanies(data);
    } catch {
      // Silently fail
    }
  }, []);

  // ── On mount ────────────────────────────────────────────────────────────
  useEffect(() => {
    fetchPipelines();
    fetchContacts();
    fetchCompanies();
  }, [fetchPipelines, fetchContacts, fetchCompanies]);

  // ── When pipeline changes, refetch deals ────────────────────────────────
  useEffect(() => {
    fetchDeals();
  }, [fetchDeals]);

  // ── Form helpers ────────────────────────────────────────────────────────
  const updateForm = (field: keyof DealFormData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingDeal(null);
  };

  const openCreateDialog = () => {
    resetForm();
    const firstStage = sortedStages[0];
    setForm((prev) => ({
      ...prev,
      stageId: firstStage?.id ?? "",
      probability: String(firstStage?.probability ?? 50),
    }));
    setFormOpen(true);
  };

  const openEditDialog = (deal: DealData) => {
    setEditingDeal(deal);
    setForm({
      title: deal.title,
      value: String(deal.value),
      stageId: deal.stageId,
      probability: String(deal.probability),
      contactId: deal.contactId ?? "",
      companyId: deal.companyId ?? "",
      expectedCloseDate: deal.expectedCloseDate
        ? deal.expectedCloseDate.slice(0, 10)
        : "",
      status: deal.status,
      lostReason: deal.lostReason ?? "",
      description: deal.description ?? "",
    });
    setFormOpen(true);
  };

  // ── Save deal (create / update) ─────────────────────────────────────────
  const saveDeal = async () => {
    // Validation
    if (!form.title.trim()) {
      toast.error("O título é obrigatório");
      return;
    }
    const numericValue = parseFloat(form.value);
    if (isNaN(numericValue) || numericValue <= 0) {
      toast.error("Informe um valor válido");
      return;
    }
    if (!form.stageId) {
      toast.error("Selecione um estágio");
      return;
    }
    if (!session?.user?.id) {
      toast.error("Usuário não autenticado");
      return;
    }

    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        title: form.title.trim(),
        value: numericValue,
        stageId: form.stageId,
        probability: parseInt(form.probability) || 50,
        status: form.status,
        description: form.description.trim() || undefined,
        contactId: form.contactId || undefined,
        companyId: form.companyId || undefined,
        expectedCloseDate: form.expectedCloseDate || undefined,
        lostReason:
          form.status === "LOST" && form.lostReason.trim()
            ? form.lostReason.trim()
            : undefined,
      };

      if (editingDeal) {
        // ── Update ────────────────────────────────────────────────────
        const res = await fetch(`/api/deals/${editingDeal.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Erro ao atualizar negócio");
        }
        toast.success("Negócio atualizado com sucesso");
      } else {
        // ── Create ────────────────────────────────────────────────────
        body.userId = session.user.id;
        const res = await fetch("/api/deals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Erro ao criar negócio");
        }
        toast.success("Negócio criado com sucesso");
      }

      setFormOpen(false);
      resetForm();
      fetchDeals();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erro ao salvar negócio"
      );
    } finally {
      setSaving(false);
    }
  };

  // ── Delete deal ─────────────────────────────────────────────────────────
  const confirmDelete = (deal: DealData) => {
    setDeletingDeal(deal);
    setDeleteDialogOpen(true);
  };

  const executeDelete = async () => {
    if (!deletingDeal) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/deals/${deletingDeal.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao excluir negócio");
      }
      toast.success("Negócio excluído com sucesso");
      setDeleteDialogOpen(false);
      setDeletingDeal(null);
      fetchDeals();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erro ao excluir negócio"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  // ── Drag & drop ─────────────────────────────────────────────────────────
  const handleDragEnd = async (result: DropResult) => {
    const { source, destination, draggableId } = result;

    // Dropped outside
    if (!destination) return;

    const sourceStageId = source.droppableId;
    const destStageId = destination.droppableId;

    // Same position
    if (
      sourceStageId === destStageId &&
      source.index === destination.index
    ) {
      return;
    }

    // ── Optimistic update ────────────────────────────────────────────
    const dealToMove = deals.find((d) => d.id === draggableId);
    if (!dealToMove) return;

    const updatedDeals = deals.map((d) =>
      d.id === draggableId ? { ...d, stageId: destStageId } : d
    );
    setDeals(updatedDeals);

    // ── API call ──────────────────────────────────────────────────────
    try {
      const res = await fetch(`/api/deals/${draggableId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stageId: destStageId }),
      });
      if (!res.ok) throw new Error();
      toast.success("Negócio movido para " +
        (sortedStages.find((s) => s.id === destStageId)?.name ?? "outro estágio"));
    } catch {
      // Revert
      setDeals(deals);
      toast.error("Erro ao mover negócio");
    }
  };

  // ── Loading state ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-8 w-32 animate-pulse rounded bg-muted-foreground/20" />
            <div className="mt-1 h-4 w-48 animate-pulse rounded bg-muted-foreground/20" />
          </div>
          <div className="h-10 w-36 animate-pulse rounded-md bg-muted-foreground/20" />
        </div>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonColumn key={i} />
          ))}
        </div>
      </div>
    );
  }

  // ── Error state ─────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
          <AlertCircle className="h-8 w-8 text-destructive" />
        </div>
        <h2 className="text-xl font-semibold">Erro ao carregar pipeline</h2>
        <p className="max-w-md text-center text-muted-foreground">{error}</p>
        <Button onClick={fetchPipelines} variant="outline">
          Tentar novamente
        </Button>
      </div>
    );
  }

  // ── No pipelines ────────────────────────────────────────────────────────
  if (pipelines.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <PackageOpen className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-semibold">Nenhum pipeline encontrado</h2>
        <p className="max-w-md text-center text-muted-foreground">
          Crie um pipeline para começar a gerenciar seus negócios.
        </p>
      </div>
    );
  }

  // ── Has pipelines: render board ─────────────────────────────────────────

  const totalDeals = deals.length;
  const isEmpty = !dealsLoading && totalDeals === 0;

  return (
    <div className="flex flex-col gap-4">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pipeline</h1>
          <p className="text-sm text-muted-foreground">
            Gerencie seus negócios em cada etapa do funil de vendas
          </p>
        </div>

        <div className="flex items-center gap-2">
          {pipelines.length > 1 && (
            <Select
              value={selectedPipelineId}
              onValueChange={setSelectedPipelineId}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Selecione o pipeline" />
              </SelectTrigger>
              <SelectContent>
                {pipelines.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Button onClick={openCreateDialog}>
            <Plus className="mr-1 h-4 w-4" />
            Novo Negócio
          </Button>
        </div>
      </div>

      {/* ── Loading deals ──────────────────────────────────────────────── */}
      {dealsLoading && (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {sortedStages.map((stage) => (
            <div
              key={stage.id}
              className="flex w-[280px] shrink-0 flex-col rounded-lg border bg-muted/30"
            >
              <div className="flex items-center gap-2 p-3">
                <div
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: stage.color }}
                />
                <span className="text-sm font-semibold">{stage.name}</span>
                <Badge variant="secondary" className="ml-auto">
                  <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                </Badge>
              </div>
              <div className="space-y-2 p-2">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-lg border bg-card p-3"
                  >
                    <div className="mb-2 h-4 w-3/4 rounded bg-muted-foreground/20" />
                    <div className="mb-2 h-5 w-1/2 rounded bg-muted-foreground/20" />
                    <div className="h-2 w-full rounded-full bg-muted-foreground/20" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Empty state (loaded but no deals) ──────────────────────────── */}
      {!dealsLoading && isEmpty && (
        <div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed py-20">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <PackageOpen className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold">Nenhum negócio</h3>
          <p className="max-w-sm text-center text-sm text-muted-foreground">
            Nenhum negócio encontrado neste pipeline. Clique em &quot;Novo
            Negócio&quot; para adicionar o primeiro.
          </p>
          <Button onClick={openCreateDialog} variant="outline">
            <Plus className="mr-1 h-4 w-4" />
            Criar Primeiro Negócio
          </Button>
        </div>
      )}

      {/* ── Kanban Board ──────────────────────────────────────────────── */}
      {!dealsLoading && !isEmpty && (
        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-4">
            {sortedStages.map((stage) => {
              const stageDeals = stageDealsMap[stage.id] ?? [];
              return (
                <div
                  key={stage.id}
                  className="flex w-[280px] shrink-0 flex-col rounded-lg border bg-muted/30"
                >
                  {/* Column header */}
                  <div className="flex items-center gap-2 p-3">
                    <div
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: stage.color }}
                    />
                    <span className="text-sm font-semibold">{stage.name}</span>
                    <Badge variant="secondary" className="ml-auto text-xs">
                      {stageDeals.length}
                    </Badge>
                  </div>

                  {/* Column body – Droppable */}
                  <Droppable droppableId={stage.id}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={cn(
                          "flex min-h-[120px] flex-col gap-2 p-2 transition-colors",
                          snapshot.isDraggingOver &&
                            "rounded-md bg-accent/50"
                        )}
                      >
                        {stageDeals.length === 0 &&
                          !snapshot.isDraggingOver && (
                            <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
                              Arraste negócios para cá
                            </div>
                          )}

                        {stageDeals.map((deal, index) => (
                          <Draggable
                            key={deal.id}
                            draggableId={deal.id}
                            index={index}
                          >
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                style={{
                                  ...provided.draggableProps.style,
                                }}
                              >
                                <Card
                                  className={cn(
                                    "group relative overflow-hidden border-l-4 p-3 transition-shadow hover:shadow-md",
                                    snapshot.isDragging && "shadow-lg"
                                  )}
                                  style={{
                                    borderLeftColor: stage.color,
                                  }}
                                >
                                  {/* Drag handle */}
                                  <div
                                    {...provided.dragHandleProps}
                                    className="absolute right-2 top-2 cursor-grab text-muted-foreground/40 opacity-0 transition-opacity group-hover:opacity-100 active:cursor-grabbing"
                                  >
                                    <GripVertical className="h-4 w-4" />
                                  </div>

                                  {/* Card menu */}
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="absolute right-2 top-7 h-6 w-6 opacity-0 transition-opacity group-hover:opacity-100"
                                      >
                                        <MoreHorizontal className="h-3.5 w-3.5" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem
                                        onClick={() => openEditDialog(deal)}
                                      >
                                        <Pencil className="mr-2 h-4 w-4" />
                                        Editar
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        className="text-destructive focus:text-destructive"
                                        onClick={() => confirmDelete(deal)}
                                      >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Excluir
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>

                                  {/* Card content */}
                                  <div className="space-y-2 pr-5">
                                    {/* Title */}
                                    <p className="text-sm font-medium leading-tight">
                                      {deal.title}
                                    </p>

                                    {/* Value */}
                                    <p className="text-base font-bold text-primary">
                                      {formatCurrency(deal.value)}
                                    </p>

                                    {/* Contact / Company */}
                                    {(deal.contact || deal.company) && (
                                      <p className="truncate text-xs text-muted-foreground">
                                        {deal.contact?.name}
                                        {deal.contact && deal.company
                                          ? " - "
                                          : ""}
                                        {deal.company?.name}
                                      </p>
                                    )}

                                    {/* Status badge */}
                                    <div className="flex items-center gap-2">
                                      <Badge
                                        variant={getStatusBadgeVariant(
                                          deal.status
                                        )}
                                        className="text-[10px]"
                                      >
                                        {getStatusLabel(deal.status)}
                                      </Badge>
                                    </div>

                                    {/* Probability */}
                                    <div className="space-y-1">
                                      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                                        <span>Probabilidade</span>
                                        <span>{deal.probability}%</span>
                                      </div>
                                      <Progress
                                        value={deal.probability}
                                        className="h-1.5"
                                      />
                                    </div>

                                    {/* Expected close date */}
                                    {deal.expectedCloseDate && (
                                      <p className="text-[10px] text-muted-foreground">
                                        Fechamento previsto:{" "}
                                        {formatDate(deal.expectedCloseDate)}
                                      </p>
                                    )}
                                  </div>
                                </Card>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              );
            })}
          </div>
        </DragDropContext>
      )}

      {/* ── Deal Dialog (Create / Edit) ────────────────────────────────── */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>
              {editingDeal ? "Editar Negócio" : "Novo Negócio"}
            </DialogTitle>
            <DialogDescription>
              {editingDeal
                ? "Altere as informações do negócio abaixo."
                : "Preencha as informações para criar um novo negócio."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Title */}
            <div className="grid gap-2">
              <Label htmlFor="title">
                Título <span className="text-destructive">*</span>
              </Label>
              <Input
                id="title"
                placeholder="Ex: Contrato de Consultoria"
                value={form.title}
                onChange={(e) => updateForm("title", e.target.value)}
              />
            </div>

            {/* Value */}
            <div className="grid gap-2">
              <Label htmlFor="value">
                Valor <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">
                  R$
                </span>
                <Input
                  id="value"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="1000,00"
                  className="pl-10"
                  value={form.value}
                  onChange={(e) => updateForm("value", e.target.value)}
                />
              </div>
            </div>

            {/* Stage / Probability row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="stageId">Estágio</Label>
                <Select
                  value={form.stageId}
                  onValueChange={(val) => {
                    updateForm("stageId", val);
                    const stage = sortedStages.find((s) => s.id === val);
                    if (stage) {
                      updateForm("probability", String(stage.probability));
                    }
                  }}
                >
                  <SelectTrigger id="stageId">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {sortedStages.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        <div className="flex items-center gap-2">
                          <div
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: s.color }}
                          />
                          {s.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="probability">Probabilidade (%)</Label>
                <Input
                  id="probability"
                  type="number"
                  min="0"
                  max="100"
                  value={form.probability}
                  onChange={(e) => updateForm("probability", e.target.value)}
                />
              </div>
            </div>

            {/* Contact */}
            <div className="grid gap-2">
              <Label htmlFor="contactId">Contato</Label>
              <Select
                value={form.contactId}
                onValueChange={(val) => updateForm("contactId", val)}
              >
                <SelectTrigger id="contactId">
                  <SelectValue placeholder="Selecione um contato" />
                </SelectTrigger>
                <SelectContent>
                  {contacts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                      {c.email ? ` (${c.email})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Company */}
            <div className="grid gap-2">
              <Label htmlFor="companyId">Empresa</Label>
              <Select
                value={form.companyId}
                onValueChange={(val) => updateForm("companyId", val)}
              >
                <SelectTrigger id="companyId">
                  <SelectValue placeholder="Selecione uma empresa" />
                </SelectTrigger>
                <SelectContent>
                  {companies.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Expected close date */}
            <div className="grid gap-2">
              <Label htmlFor="expectedCloseDate">
                Data Esperada de Fechamento
              </Label>
              <Input
                id="expectedCloseDate"
                type="date"
                value={form.expectedCloseDate}
                onChange={(e) =>
                  updateForm("expectedCloseDate", e.target.value)
                }
              />
            </div>

            {/* Status */}
            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={form.status}
                onValueChange={(val) =>
                  updateForm(
                    "status",
                    val as "OPEN" | "WON" | "LOST"
                  )
                }
              >
                <SelectTrigger id="status">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Lost reason (if LOST) */}
            {form.status === "LOST" && (
              <div className="grid gap-2">
                <Label htmlFor="lostReason">Motivo de Perda</Label>
                <Textarea
                  id="lostReason"
                  placeholder="Descreva o motivo da perda..."
                  value={form.lostReason}
                  onChange={(e) => updateForm("lostReason", e.target.value)}
                />
              </div>
            )}

            {/* Description */}
            <div className="grid gap-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                placeholder="Descrição do negócio..."
                value={form.description}
                onChange={(e) => updateForm("description", e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setFormOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button onClick={saveDeal} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editingDeal ? "Salvar Alterações" : "Criar Negócio"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation Dialog ─────────────────────────────────── */}
      <AlertDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Negócio</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o negócio &quot;
              {deletingDeal?.title}&quot;? Esta ação não pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={executeDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
