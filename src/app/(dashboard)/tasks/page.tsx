"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Loader2,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
  FilterX,
  CheckCircle2,
  Circle,
  Calendar,
  UserIcon,
  Tag,
  AlertTriangle,
  ListTodo,
  MoreHorizontal,
  Clock,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { cn, formatDate, formatDateTime, getInitials } from "@/lib/utils";

import type { Task, TaskStatus, Priority, TaskCategory } from "@/types";

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_LIMIT = 10;

const STATUS_OPTIONS: { value: TaskStatus | ""; label: string }[] = [
  { value: "", label: "Todas" },
  { value: "TODO", label: "Pendentes" },
  { value: "IN_PROGRESS", label: "Em Andamento" },
  { value: "DONE", label: "Concluídas" },
  { value: "CANCELLED", label: "Canceladas" },
];

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: "LOW", label: "Baixa" },
  { value: "MEDIUM", label: "Média" },
  { value: "HIGH", label: "Alta" },
  { value: "URGENT", label: "Urgente" },
];

const CATEGORY_OPTIONS: { value: TaskCategory; label: string }[] = [
  { value: "CALL", label: "Ligação" },
  { value: "EMAIL", label: "Email" },
  { value: "MEETING", label: "Reunião" },
  { value: "FOLLOW_UP", label: "Follow-up" },
  { value: "PROPOSAL", label: "Proposta" },
  { value: "DEMO", label: "Demo" },
  { value: "OTHER", label: "Outro" },
];

// ============================================================================
// Helpers
// ============================================================================

function statusLabel(status: TaskStatus): string {
  const map: Record<TaskStatus, string> = {
    TODO: "Pendente",
    IN_PROGRESS: "Em Andamento",
    DONE: "Concluída",
    CANCELLED: "Cancelada",
  };
  return map[status] ?? status;
}

function statusBadgeVariant(
  status: TaskStatus
): "default" | "secondary" | "success" | "destructive" | "warning" | "info" | "outline" {
  switch (status) {
    case "TODO":
      return "secondary";
    case "IN_PROGRESS":
      return "info";
    case "DONE":
      return "success";
    case "CANCELLED":
      return "destructive";
    default:
      return "secondary";
  }
}

function priorityBadgeVariant(
  priority: Priority
): "default" | "secondary" | "warning" | "destructive" {
  switch (priority) {
    case "LOW":
      return "secondary";
    case "MEDIUM":
      return "warning";
    case "HIGH":
      return "default";
    case "URGENT":
      return "destructive";
  }
}

function priorityLabel(priority: Priority): string {
  const opt = PRIORITY_OPTIONS.find((o) => o.value === priority);
  return opt?.label ?? priority;
}

function categoryLabel(category: TaskCategory): string {
  const opt = CATEGORY_OPTIONS.find((o) => o.value === category);
  return opt?.label ?? category;
}

function categoryBadgeVariant(
  _category: TaskCategory
): "default" | "secondary" | "outline" {
  return "outline";
}

function isOverdue(dueDate: Date | string | null | undefined): boolean {
  if (!dueDate) return false;
  return new Date(dueDate) < new Date(new Date().toDateString());
}

function isPending(status: TaskStatus): boolean {
  return status === "TODO" || status === "IN_PROGRESS";
}

interface TaskFormData {
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority | "";
  category: TaskCategory | "";
  dueDate: string;
  userId: string;
}

const EMPTY_FORM: TaskFormData = {
  title: "",
  description: "",
  status: "TODO",
  priority: "",
  category: "",
  dueDate: "",
  userId: "",
};

// ============================================================================
// Skeleton
// ============================================================================
function TaskCardSkeleton() {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="flex items-start gap-4 rounded-lg border p-4"
        >
          <div className="mt-1 h-5 w-5 rounded bg-muted shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-3/5 rounded bg-muted" />
            <div className="h-4 w-4/5 rounded bg-muted" />
            <div className="flex gap-2">
              <div className="h-5 w-16 rounded-full bg-muted" />
              <div className="h-5 w-20 rounded-full bg-muted" />
              <div className="h-5 w-24 rounded bg-muted" />
            </div>
          </div>
          <div className="h-8 w-8 rounded bg-muted shrink-0" />
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Empty State
// ============================================================================
function EmptyState({
  hasFilters,
  onClearFilters,
  onNewTask,
}: {
  hasFilters: boolean;
  onClearFilters: () => void;
  onNewTask: () => void;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-16">
        <div className="rounded-full bg-muted p-4 mb-4">
          <ListTodo className="h-10 w-10 text-muted-foreground" />
        </div>
        {hasFilters ? (
          <>
            <h3 className="text-lg font-semibold mb-1">
              Nenhuma tarefa encontrada
            </h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm mb-6">
              Nenhuma tarefa corresponde aos filtros aplicados. Tente ajustar
              sua busca ou limpar os filtros.
            </p>
            <Button variant="outline" onClick={onClearFilters}>
              <FilterX className="h-4 w-4 mr-2" />
              Limpar filtros
            </Button>
          </>
        ) : (
          <>
            <h3 className="text-lg font-semibold mb-1">
              Nenhuma tarefa cadastrada
            </h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm mb-6">
              Você ainda não possui tarefas. Crie sua primeira tarefa
              para organizar seu dia a dia.
            </p>
            <Button onClick={onNewTask}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Tarefa
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Error State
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
        <h3 className="text-lg font-semibold mb-1">
          Erro ao carregar tarefas
        </h3>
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
        Mostrando{" "}
        <span className="font-medium">{startItem}</span> a{" "}
        <span className="font-medium">{endItem}</span> de{" "}
        <span className="font-medium">{total}</span> tarefas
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
// Task Form Modal
// ============================================================================
interface TaskFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: Task | null;
  saving: boolean;
  onSubmit: (data: TaskFormData) => Promise<void>;
  sessionUser: { id: string; name: string } | null;
}

function TaskFormModal({
  open,
  onOpenChange,
  task,
  saving,
  onSubmit,
  sessionUser,
}: TaskFormModalProps) {
  const [form, setForm] = useState<TaskFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<
    Partial<Record<keyof TaskFormData, string>>
  >({});

  const isEditing = !!task;

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      if (task) {
        setForm({
          title: task.title,
          description: task.description ?? "",
          status: task.status,
          priority: task.priority ?? "",
          category: task.category ?? "",
          dueDate: task.dueDate
            ? new Date(task.dueDate).toISOString().split("T")[0]
            : "",
          userId: task.userId,
        });
      } else {
        setForm({
          ...EMPTY_FORM,
          userId: sessionUser?.id ?? "",
        });
      }
      setErrors({});
    }
  }, [open, task, sessionUser]);

  const updateField = <K extends keyof TaskFormData>(
    key: K,
    value: TaskFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    const newErrors: Partial<Record<keyof TaskFormData, string>> = {};
    if (!form.title.trim()) {
      newErrors.title = "O título é obrigatório";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    await onSubmit(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar Tarefa" : "Nova Tarefa"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Altere as informações da tarefa abaixo."
              : "Preencha os dados para criar uma nova tarefa."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">
              Título <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="Ex: Ligar para cliente"
              value={form.title}
              onChange={(e) => updateField("title", e.target.value)}
              className={errors.title ? "border-destructive" : ""}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title}</p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              placeholder="Detalhes da tarefa..."
              rows={3}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full inline-block",
                            opt.value === "LOW" && "bg-blue-500",
                            opt.value === "MEDIUM" && "bg-yellow-500",
                            opt.value === "HIGH" && "bg-orange-500",
                            opt.value === "URGENT" && "bg-red-500"
                          )}
                        />
                        {opt.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label htmlFor="category">Categoria</Label>
              <Select
                value={form.category}
                onValueChange={(v) =>
                  updateField("category", v as TaskCategory)
                }
              >
                <SelectTrigger id="category">
                  <SelectValue placeholder="Selecione a categoria" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Status */}
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => updateField("status", v as TaskStatus)}
              >
                <SelectTrigger id="status">
                  <SelectValue placeholder="Selecione o status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.filter((o) => o.value !== "").map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Due Date */}
            <div className="space-y-2">
              <Label htmlFor="dueDate">Data de Vencimento</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="dueDate"
                  type="date"
                  className="pl-9"
                  value={form.dueDate}
                  onChange={(e) => updateField("dueDate", e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Assignee (Responsible) */}
          <div className="space-y-2">
            <Label htmlFor="userId">Responsável</Label>
            <Select
              value={form.userId}
              onValueChange={(v) => updateField("userId", v)}
            >
              <SelectTrigger id="userId">
                <SelectValue placeholder="Selecione o responsável" />
              </SelectTrigger>
              <SelectContent>
                {sessionUser && (
                  <SelectItem value={sessionUser.id}>
                    <div className="flex items-center gap-2">
                      <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
                      {sessionUser.name}
                    </div>
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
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
              {isEditing ? "Salvar alterações" : "Criar Tarefa"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Delete Dialog
// ============================================================================
function DeleteDialog({
  open,
  onOpenChange,
  taskTitle,
  deleting,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskTitle: string;
  deleting: boolean;
  onConfirm: () => Promise<void>;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir Tarefa</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir a tarefa{" "}
            <strong className="font-semibold">{taskTitle}</strong>? Esta
            ação não pode ser desfeita.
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
// Task Card Component
// ============================================================================
interface TaskCardProps {
  task: Task;
  onToggleDone: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  toggling: boolean;
}

function TaskCard({
  task,
  onToggleDone,
  onEdit,
  onDelete,
  toggling,
}: TaskCardProps) {
  const overdue = isOverdue(task.dueDate) && isPending(task.status);
  const done = task.status === "DONE" || task.status === "CANCELLED";

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-lg border p-4 transition-colors hover:bg-muted/30",
        done && "opacity-60"
      )}
    >
      {/* Checkbox */}
      <div className="pt-0.5">
        <Checkbox
          checked={task.status === "DONE"}
          disabled={toggling || task.status === "CANCELLED"}
          onCheckedChange={() => onToggleDone(task)}
          aria-label={
            task.status === "DONE"
              ? "Reabrir tarefa"
              : "Marcar como concluída"
          }
        />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3
              className={cn(
                "text-sm font-medium leading-tight",
                done && "line-through text-muted-foreground"
              )}
            >
              {task.title}
            </h3>
            {task.description && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                {task.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-2">
          {/* Priority badge */}
          {task.priority && (
            <Badge
              variant={priorityBadgeVariant(task.priority)}
              className="text-[10px] px-1.5 py-0 h-5"
            >
              {priorityLabel(task.priority)}
            </Badge>
          )}

          {/* Category badge */}
          {task.category && (
            <Badge
              variant={categoryBadgeVariant(task.category)}
              className="text-[10px] px-1.5 py-0 h-5"
            >
              <Tag className="h-3 w-3 mr-1" />
              {categoryLabel(task.category)}
            </Badge>
          )}

          {/* Status badge */}
          <Badge
            variant={statusBadgeVariant(task.status)}
            className="text-[10px] px-1.5 py-0 h-5"
          >
            {statusLabel(task.status)}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
          {/* Due date */}
          {task.dueDate && (
            <span
              className={cn(
                "flex items-center gap-1",
                overdue && "text-red-600 dark:text-red-400 font-medium"
              )}
            >
              <Calendar className="h-3 w-3" />
              {formatDate(task.dueDate)}
              {overdue && (
                <span className="text-[10px] font-semibold uppercase">
                  (Atrasada)
                </span>
              )}
            </span>
          )}

          {/* Assigned user */}
          {task.user && (
            <span className="flex items-center gap-1">
              <Avatar className="h-4 w-4">
                <AvatarFallback className="text-[8px]">
                  {getInitials(task.user.name)}
                </AvatarFallback>
              </Avatar>
              {task.user.name}
            </span>
          )}

          {/* Created at */}
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatDate(task.createdAt)}
          </span>
        </div>
      </div>

      {/* Actions */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
          >
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Ações</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onEdit(task)}>
            <Pencil className="h-4 w-4 mr-2" />
            Editar
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => onDelete(task)}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

// ============================================================================
// Main Page Component
// ============================================================================
export default function TasksPage() {
  const { data: session } = useSession();

  // ----- Data states -----
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: DEFAULT_LIMIT,
    total: 0,
    totalPages: 0,
  });

  // ----- UI states -----
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // ----- Search / Filters -----
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [filterPriority, setFilterPriority] = useState<string>("");
  const [filterCategory, setFilterCategory] = useState<string>("");

  // ----- Modal states -----
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  // ----- Fetch tasks -----
  const fetchTasks = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (search) params.set("search", search);
        if (filterStatus) params.set("status", filterStatus);
        if (filterPriority) params.set("priority", filterPriority);
        if (filterCategory) params.set("category", filterCategory);
        params.set("page", String(page));
        params.set("limit", String(DEFAULT_LIMIT));
        params.set("sortBy", "createdAt");
        params.set("sortOrder", "desc");

        const res = await fetch(`/api/tasks?${params.toString()}`);
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Erro ao carregar tarefas");
        }
        const data = await res.json();
        setTasks(data.data ?? []);
        setPagination(data.pagination);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Erro ao carregar tarefas";
        setError(message);
        setTasks([]);
      } finally {
        setLoading(false);
      }
    },
    [search, filterStatus, filterPriority, filterCategory]
  );

  // ----- Initial load -----
  useEffect(() => {
    fetchTasks(1);
  }, [fetchTasks]);

  // ----- Clear filters -----
  const clearFilters = useCallback(() => {
    setSearchInput("");
    setSearch("");
    setFilterStatus("");
    setFilterPriority("");
    setFilterCategory("");
  }, []);

  const hasActiveFilters = !!(
    search ||
    filterStatus ||
    filterPriority ||
    filterCategory
  );

  // ----- Search submit -----
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  // ----- Create / Edit submit -----
  const handleFormSubmit = async (data: TaskFormData) => {
    setSaving(true);
    try {
      if (selectedTask) {
        // Update
        const res = await fetch(`/api/tasks/${selectedTask.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: data.title,
            description: data.description || null,
            status: data.status,
            priority: data.priority || null,
            category: data.category || null,
            dueDate: data.dueDate || null,
            userId: data.userId || null,
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Erro ao atualizar tarefa");
        }

        toast.success("Tarefa atualizada com sucesso");
      } else {
        // Create
        const res = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: data.title,
            description: data.description || null,
            status: data.status || "TODO",
            priority: data.priority || null,
            category: data.category || null,
            dueDate: data.dueDate || null,
            userId: data.userId || session?.user?.id,
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Erro ao criar tarefa");
        }

        toast.success("Tarefa criada com sucesso");
      }

      setFormModalOpen(false);
      setSelectedTask(null);
      fetchTasks(pagination.page);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erro ao salvar tarefa";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  // ----- Toggle task done / reopen -----
  const handleToggleDone = async (task: Task) => {
    setTogglingId(task.id);
    try {
      const newStatus = task.status === "DONE" ? "TODO" : "DONE";
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao atualizar tarefa");
      }

      toast.success(
        newStatus === "DONE"
          ? "Tarefa concluída com sucesso"
          : "Tarefa reaberta"
      );
      fetchTasks(pagination.page);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erro ao atualizar tarefa";
      toast.error(message);
    } finally {
      setTogglingId(null);
    }
  };

  // ----- Delete task -----
  const handleDelete = async () => {
    if (!taskToDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/tasks/${taskToDelete.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao excluir tarefa");
      }

      toast.success("Tarefa excluída com sucesso");
      setDeleteDialogOpen(false);
      setTaskToDelete(null);

      // If last item on page, go back one page
      const newPage =
        tasks.length === 1 && pagination.page > 1
          ? pagination.page - 1
          : pagination.page;
      fetchTasks(newPage);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erro ao excluir tarefa";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  // ----- Open edit modal -----
  const openEdit = (task: Task) => {
    setSelectedTask(task);
    setFormModalOpen(true);
  };

  // ----- Open create modal -----
  const openCreate = () => {
    setSelectedTask(null);
    setFormModalOpen(true);
  };

  // ----- Open delete dialog -----
  const openDelete = (task: Task) => {
    setTaskToDelete(task);
    setDeleteDialogOpen(true);
  };

  // ----- Pending count -----
  const pendingCount = tasks.filter((t) => isPending(t.status)).length;

  return (
    <div className="space-y-6">
      {/* ==================== Header ==================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tarefas</h1>
          <p className="text-muted-foreground mt-1 flex items-center gap-2">
            Gerencie suas tarefas e atividades
            {!loading && (
              <span className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                {pendingCount} pendente{pendingCount !== 1 ? "s" : ""}
              </span>
            )}
          </p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus className="h-4 w-4 mr-2" />
          Nova Tarefa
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
                placeholder="Buscar por título ou descrição..."
                className="pl-9"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>

            <Select
              value={filterStatus}
              onValueChange={(v) =>
                setFilterStatus(v === "all" ? "" : v)
              }
            >
              <SelectTrigger className="w-full sm:w-[170px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {STATUS_OPTIONS.filter((o) => o.value !== "").map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filterPriority}
              onValueChange={(v) =>
                setFilterPriority(v === "all" ? "" : v)
              }
            >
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

            <Select
              value={filterCategory}
              onValueChange={(v) =>
                setFilterCategory(v === "all" ? "" : v)
              }
            >
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas categorias</SelectItem>
                {CATEGORY_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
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
                type="button"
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
            <TaskCardSkeleton />
          </CardContent>
        </Card>
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => fetchTasks(pagination.page)}
        />
      ) : tasks.length === 0 ? (
        <EmptyState
          hasFilters={hasActiveFilters}
          onClearFilters={clearFilters}
          onNewTask={openCreate}
        />
      ) : (
        <>
          {/* Task cards */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-medium">
                {pagination.total} tarefa{pagination.total !== 1 ? "s" : ""}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-3">
              {tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggleDone={handleToggleDone}
                  onEdit={openEdit}
                  onDelete={openDelete}
                  toggling={togglingId === task.id}
                />
              ))}
            </CardContent>
          </Card>

          {/* Pagination */}
          <Pagination
            pagination={pagination}
            onPageChange={fetchTasks}
          />
        </>
      )}

      {/* ==================== Form Modal ==================== */}
      <TaskFormModal
        open={formModalOpen}
        onOpenChange={(open) => {
          setFormModalOpen(open);
          if (!open) setSelectedTask(null);
        }}
        task={selectedTask}
        saving={saving}
        onSubmit={handleFormSubmit}
        sessionUser={
          session?.user
            ? { id: session.user.id, name: session.user.name ?? "Usuário" }
            : null
        }
      />

      {/* ==================== Delete Dialog ==================== */}
      <DeleteDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          setDeleteDialogOpen(open);
          if (!open) setTaskToDelete(null);
        }}
        taskTitle={taskToDelete?.title ?? ""}
        deleting={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
