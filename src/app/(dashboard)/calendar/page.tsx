"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  isToday,
  addMonths,
  subMonths,
  parseISO,
  getHours,
  getMinutes,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle,
  Phone,
  Mail,
  Video,
  FileText,
  CheckSquare,
  Calendar,
  Clock,
  Building2,
  User,
  MoreHorizontal,
  Edit,
  Trash2,
  Target,
  DollarSign,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn, formatDate } from "@/lib/utils";
import type { Activity, ActivityType } from "@/types";

// ─── Types ─────────────────────────────────────────────────────────────────

interface ActivityItem {
  id: string;
  type: ActivityType;
  title: string;
  description: string | null;
  date: string;
  duration: number | null;
  userId: string;
  contactId: string | null;
  companyId: string | null;
  leadId: string | null;
  dealId: string | null;
  contact: { id: string; name: string; email: string | null } | null;
  company: { id: string; name: string } | null;
  lead: { id: string; title: string } | null;
  deal: { id: string; title: string; value: number } | null;
  createdAt: string;
  _source?: "activity" | "task";
  _taskStatus?: string;
}

interface TaskItem {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  dueDate: string | null;
  category: string;
  createdAt: string;
}

interface ContactOption {
  id: string;
  name: string;
  email: string | null;
}

interface CompanyOption {
  id: string;
  name: string;
}

interface LeadOption {
  id: string;
  title: string;
}

interface DealOption {
  id: string;
  title: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ─── Constants ──────────────────────────────────────────────────────────────

const ACTIVITY_TYPES: { value: ActivityType; label: string; icon: React.ReactNode }[] = [
  { value: "CALL", label: "Ligação", icon: <Phone className="h-4 w-4" /> },
  { value: "EMAIL", label: "Email", icon: <Mail className="h-4 w-4" /> },
  { value: "MEETING", label: "Reunião", icon: <Video className="h-4 w-4" /> },
  { value: "NOTE", label: "Nota", icon: <FileText className="h-4 w-4" /> },
  { value: "TASK", label: "Tarefa", icon: <CheckSquare className="h-4 w-4" /> },
];

const ACTIVITY_TYPE_ICONS: Record<string, React.ReactNode> = {
  CALL: <Phone className="h-4 w-4" />,
  EMAIL: <Mail className="h-4 w-4" />,
  MEETING: <Video className="h-4 w-4" />,
  NOTE: <FileText className="h-4 w-4" />,
  TASK: <CheckSquare className="h-4 w-4" />,
  DEAL_CREATED: <DollarSign className="h-4 w-4" />,
  DEAL_WON: <DollarSign className="h-4 w-4" />,
  DEAL_LOST: <DollarSign className="h-4 w-4" />,
  STAGE_CHANGED: <Target className="h-4 w-4" />,
  CONTACT_CREATED: <User className="h-4 w-4" />,
  LEAD_CREATED: <Target className="h-4 w-4" />,
};

const ACTIVITY_TYPE_COLORS: Record<string, string> = {
  CALL: "text-blue-500 bg-blue-500/10 border-blue-200 dark:border-blue-800",
  EMAIL: "text-purple-500 bg-purple-500/10 border-purple-200 dark:border-purple-800",
  MEETING: "text-orange-500 bg-orange-500/10 border-orange-200 dark:border-orange-800",
  NOTE: "text-green-500 bg-green-500/10 border-green-200 dark:border-green-800",
  TASK: "text-rose-500 bg-rose-500/10 border-rose-200 dark:border-rose-800",
};

const TASK_CATEGORY_ICONS: Record<string, React.ReactNode> = {
  CALL: <Phone className="h-4 w-4" />,
  EMAIL: <Mail className="h-4 w-4" />,
  MEETING: <Video className="h-4 w-4" />,
  FOLLOW_UP: <Calendar className="h-4 w-4" />,
  PROPOSAL: <FileText className="h-4 w-4" />,
  DEMO: <Video className="h-4 w-4" />,
  OTHER: <CheckSquare className="h-4 w-4" />,
};

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatTime(dateStr: string): string {
  const d = parseISO(dateStr);
  return `${String(getHours(d)).padStart(2, "0")}:${String(getMinutes(d)).padStart(2, "0")}`;
}

function formatDuration(minutes: number | null): string {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}min`;
  if (h > 0) return `${h}h`;
  return `${m}min`;
}

function getActivityTypeIcon(type: string): React.ReactNode {
  return ACTIVITY_TYPE_ICONS[type] || <FileText className="h-4 w-4" />;
}

// ─── WEEKDAY HEADERS ────────────────────────────────────────────────────────

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

// ─── CALENDAR DAY CARD ──────────────────────────────────────────────────────

function CalendarDay({
  day,
  currentMonth,
  activities,
  selected,
  onClick,
}: {
  day: Date;
  currentMonth: Date;
  activities: ActivityItem[];
  selected: boolean;
  onClick: (day: Date) => void;
}) {
  const isCurrentMonth = isSameMonth(day, currentMonth);
  const isSelectedDay = selected;
  const isTodayDay = isToday(day);
  const hasActivities = activities.length > 0;

  return (
    <button
      type="button"
      onClick={() => onClick(day)}
      className={cn(
        "relative flex h-10 w-full flex-col items-center justify-center rounded-md text-sm transition-colors",
        !isCurrentMonth && "text-muted-foreground/40",
        isCurrentMonth && !isSelectedDay && "hover:bg-accent",
        isTodayDay && !isSelectedDay && "font-bold text-primary",
        isSelectedDay && "bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
      )}
    >
      <span>{format(day, "d")}</span>
      {hasActivities && (
        <span
          className={cn(
            "mt-0.5 h-1.5 w-1.5 rounded-full",
            isSelectedDay
              ? "bg-primary-foreground"
              : "bg-primary"
          )}
        />
      )}
    </button>
  );
}

// ─── ACTIVITY LIST ITEM ─────────────────────────────────────────────────────

function ActivityListItem({
  activity,
  onEdit,
  onDelete,
}: {
  activity: ActivityItem;
  onEdit: (a: ActivityItem) => void;
  onDelete: (a: ActivityItem) => void;
}) {
  const typeColor = ACTIVITY_TYPE_COLORS[activity.type] || ACTIVITY_TYPE_COLORS.NOTE;

  return (
    <div
      className={cn(
        "group relative flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-accent/50",
        typeColor
      )}
    >
      {/* Type icon */}
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background">
        {getActivityTypeIcon(activity.type)}
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-medium leading-tight">{activity.title}</p>
            {activity.description && (
              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                {activity.description}
              </p>
            )}
          </div>

          {/* Actions */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
                <span className="sr-only">Ações</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(activity)}>
                <Edit className="mr-2 h-4 w-4" />
                Editar
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => onDelete(activity)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Meta info */}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatTime(activity.date)}
          </span>
          {activity.duration && (
            <span>{formatDuration(activity.duration)}</span>
          )}
          {activity.contact && (
            <span className="flex items-center gap-1">
              <User className="h-3 w-3" />
              {activity.contact.name}
            </span>
          )}
          {activity.company && (
            <span className="flex items-center gap-1">
              <Building2 className="h-3 w-3" />
              {activity.company.name}
            </span>
          )}
          {activity._source === "task" && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
              Tarefa
            </Badge>
          )}
        </div>

        {/* Related entities */}
        {(activity.lead || activity.deal) && (
          <div className="mt-1.5 flex flex-wrap gap-2">
            {activity.lead && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 gap-1">
                <Target className="h-2.5 w-2.5" />
                {activity.lead.title}
              </Badge>
            )}
            {activity.deal && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 gap-1">
                <DollarSign className="h-2.5 w-2.5" />
                {activity.deal.title}
              </Badge>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── SKELETON ────────────────────────────────────────────────────────────────

function CalendarSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="h-8 w-40 animate-pulse rounded bg-muted" />
        <div className="flex items-center gap-2">
          <div className="h-9 w-20 animate-pulse rounded-md bg-muted" />
          <div className="h-9 w-9 animate-pulse rounded-md bg-muted" />
          <div className="h-9 w-9 animate-pulse rounded-md bg-muted" />
          <div className="h-9 w-32 animate-pulse rounded-md bg-muted" />
        </div>
      </div>
      {/* Calendar grid skeleton */}
      <div className="rounded-lg border">
        <div className="grid grid-cols-7 gap-px bg-muted">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-8 animate-pulse bg-background" />
          ))}
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse bg-background" />
          ))}
        </div>
      </div>
    </div>
  );
}

function ActivityListSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex items-start gap-3 rounded-lg border p-3">
          <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── EMPTY STATE ─────────────────────────────────────────────────────────────

function EmptyDayState({ date }: { date: Date }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-muted">
        <Calendar className="h-7 w-7 text-muted-foreground" />
      </div>
      <h3 className="mb-1 text-base font-semibold">
        Nenhuma atividade neste dia
      </h3>
      <p className="mb-4 max-w-xs text-sm text-muted-foreground">
        Não há atividades ou tarefas para{" "}
        <span className="font-medium">
          {format(date, "dd 'de' MMMM", { locale: ptBR })}
        </span>
        . Clique em "Nova Atividade" para adicionar.
      </p>
    </div>
  );
}

function EmptyMonthState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
        <Calendar className="h-10 w-10 text-muted-foreground" />
      </div>
      <h3 className="mb-2 text-lg font-semibold">Nenhuma atividade neste mês</h3>
      <p className="mb-6 max-w-md text-sm text-muted-foreground">
        Não há atividades ou tarefas cadastradas para este mês. Clique em "Nova
        Atividade" para começar.
      </p>
    </div>
  );
}

// ─── ERROR STATE ──────────────────────────────────────────────────────────────

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-10 w-10 text-destructive" />
      </div>
      <h3 className="mb-2 text-lg font-semibold">Erro ao carregar agenda</h3>
      <p className="mb-6 max-w-md text-sm text-muted-foreground">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        <Loader2 className="mr-2 h-4 w-4" />
        Tentar novamente
      </Button>
    </div>
  );
}

// ─── ACTIVITY FORM MODAL ─────────────────────────────────────────────────────

interface ActivityFormData {
  type: ActivityType;
  title: string;
  description: string;
  date: string;
  time: string;
  duration: string;
  contactId: string;
  companyId: string;
  leadId: string;
  dealId: string;
}

const EMPTY_FORM: ActivityFormData = {
  type: "CALL",
  title: "",
  description: "",
  date: format(new Date(), "yyyy-MM-dd"),
  time: format(new Date(), "HH:mm"),
  duration: "30",
  contactId: "",
  companyId: "",
  leadId: "",
  dealId: "",
};

function ActivityFormModal({
  open,
  onOpenChange,
  editingActivity,
  selectedDate,
  contacts,
  companies,
  leads,
  deals,
  saving,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingActivity: ActivityItem | null;
  selectedDate: Date | null;
  contacts: ContactOption[];
  companies: CompanyOption[];
  leads: LeadOption[];
  deals: DealOption[];
  saving: boolean;
  onSubmit: (data: ActivityFormData) => Promise<void>;
}) {
  const [form, setForm] = useState<ActivityFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof ActivityFormData, string>>>({});

  const isEditing = !!editingActivity;

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      if (editingActivity) {
        const d = parseISO(editingActivity.date);
        setForm({
          type: editingActivity.type,
          title: editingActivity.title,
          description: editingActivity.description || "",
          date: format(d, "yyyy-MM-dd"),
          time: format(d, "HH:mm"),
          duration: String(editingActivity.duration || 30),
          contactId: editingActivity.contactId || "",
          companyId: editingActivity.companyId || "",
          leadId: editingActivity.leadId || "",
          dealId: editingActivity.dealId || "",
        });
      } else {
        setForm({
          ...EMPTY_FORM,
          date: selectedDate
            ? format(selectedDate, "yyyy-MM-dd")
            : format(new Date(), "yyyy-MM-dd"),
          time: format(new Date(), "HH:mm"),
        });
      }
      setErrors({});
    }
  }, [open, editingActivity, selectedDate]);

  const updateField = <K extends keyof ActivityFormData>(
    key: K,
    value: ActivityFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    const newErrors: Partial<Record<keyof ActivityFormData, string>> = {};
    if (!form.title.trim()) {
      newErrors.title = "O título é obrigatório";
    }
    if (!form.date) {
      newErrors.date = "A data é obrigatória";
    }
    if (!form.time) {
      newErrors.time = "O horário é obrigatório";
    }
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    await onSubmit(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar Atividade" : "Nova Atividade"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Altere as informações da atividade abaixo."
              : "Preencha os dados para criar uma nova atividade."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Type */}
          <div className="space-y-2">
            <Label htmlFor="type">Tipo</Label>
            <Select
              value={form.type}
              onValueChange={(v) => updateField("type", v as ActivityType)}
            >
              <SelectTrigger id="type">
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                {ACTIVITY_TYPES.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    <div className="flex items-center gap-2">
                      {opt.icon}
                      {opt.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">
              Título <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="Título da atividade"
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
              placeholder="Descreva a atividade..."
              rows={3}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
            />
          </div>

          {/* Date, Time, Duration */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">
                Data <span className="text-destructive">*</span>
              </Label>
              <Input
                id="date"
                type="date"
                value={form.date}
                onChange={(e) => updateField("date", e.target.value)}
                className={errors.date ? "border-destructive" : ""}
              />
              {errors.date && (
                <p className="text-xs text-destructive">{errors.date}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="time">
                Hora <span className="text-destructive">*</span>
              </Label>
              <Input
                id="time"
                type="time"
                value={form.time}
                onChange={(e) => updateField("time", e.target.value)}
                className={errors.time ? "border-destructive" : ""}
              />
              {errors.time && (
                <p className="text-xs text-destructive">{errors.time}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="duration">Duração (min)</Label>
              <Input
                id="duration"
                type="number"
                min={0}
                placeholder="30"
                value={form.duration}
                onChange={(e) => updateField("duration", e.target.value)}
              />
            </div>
          </div>

          <Separator />

          {/* Related entities */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Contact */}
            <div className="space-y-2">
              <Label htmlFor="contactId">Contato</Label>
              <Select
                value={form.contactId}
                onValueChange={(v) => updateField("contactId", v)}
              >
                <SelectTrigger id="contactId">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Sem contato</SelectItem>
                  {contacts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                  {contacts.length === 0 && (
                    <SelectItem value="" disabled>
                      Nenhum contato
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
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Sem empresa</SelectItem>
                  {companies.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                  {companies.length === 0 && (
                    <SelectItem value="" disabled>
                      Nenhuma empresa
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Lead */}
            <div className="space-y-2">
              <Label htmlFor="leadId">Lead</Label>
              <Select
                value={form.leadId}
                onValueChange={(v) => updateField("leadId", v)}
              >
                <SelectTrigger id="leadId">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Sem lead</SelectItem>
                  {leads.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.title}
                    </SelectItem>
                  ))}
                  {leads.length === 0 && (
                    <SelectItem value="" disabled>
                      Nenhum lead
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Deal */}
            <div className="space-y-2">
              <Label htmlFor="dealId">Negócio</Label>
              <Select
                value={form.dealId}
                onValueChange={(v) => updateField("dealId", v)}
              >
                <SelectTrigger id="dealId">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Sem negócio</SelectItem>
                  {deals.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.title}
                    </SelectItem>
                  ))}
                  {deals.length === 0 && (
                    <SelectItem value="" disabled>
                      Nenhum negócio
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          {/* Actions */}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditing ? "Salvar alterações" : "Criar atividade"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── DELETE CONFIRMATION ─────────────────────────────────────────────────────

function DeleteDialog({
  open,
  onOpenChange,
  activityTitle,
  deleting,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activityTitle: string;
  deleting: boolean;
  onConfirm: () => Promise<void>;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir atividade</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir{" "}
            <strong className="font-semibold">{activityTitle}</strong>? Esta ação
            não pode ser desfeita.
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
            {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ─── MAIN PAGE ───────────────────────────────────────────────────────────────

export default function CalendarPage() {
  const { data: session } = useSession();

  // ── Calendar state ──
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  // ── Data state ──
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Form state ──
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ActivityItem | null>(null);
  const [saving, setSaving] = useState(false);

  // ── Delete state ──
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [activityToDelete, setActivityToDelete] = useState<ActivityItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ── Select options ──
  const [contacts, setContacts] = useState<ContactOption[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [leads, setLeads] = useState<LeadOption[]>([]);
  const [deals, setDeals] = useState<DealOption[]>([]);

  // ── Calendar helpers ──
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const daysInCalendar = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  // ── Activities for selected day ──
  const selectedDayActivities = activities.filter((a) =>
    isSameDay(parseISO(a.date), selectedDate)
  );

  // ── Activities grouped by day ──
  const activitiesByDay = activities.reduce<Record<string, ActivityItem[]>>(
    (acc, act) => {
      const key = format(parseISO(act.date), "yyyy-MM-dd");
      if (!acc[key]) acc[key] = [];
      acc[key].push(act);
      return acc;
    },
    {}
  );

  // ── Fetch activities ──
  const fetchActivities = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch activities for the visible month range
      const dateFrom = format(calendarStart, "yyyy-MM-dd");
      const dateTo = format(calendarEnd, "yyyy-MM-dd");

      const [activitiesRes, tasksRes] = await Promise.all([
        fetch(
          `/api/activities?dateFrom=${dateFrom}&dateTo=${dateTo}&limit=100&sortBy=date&sortOrder=asc`
        ),
        fetch(
          `/api/tasks?status=TODO,IN_PROGRESS&limit=50&sortBy=dueDate&sortOrder=asc`
        ),
      ]);

      if (!activitiesRes.ok) {
        const errData = await activitiesRes.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao buscar atividades");
      }

      const activitiesJson = await activitiesRes.json();
      const activitiesData: ActivityItem[] = (activitiesJson.data || []).filter(
        (a: ActivityItem) => a.date
      );

      // Process tasks that have a dueDate into activity-like items
      let taskActivities: ActivityItem[] = [];
      if (tasksRes.ok) {
        const tasksJson = await tasksRes.json();
        const tasksData: TaskItem[] = tasksJson.data || [];

        taskActivities = tasksData
          .filter((t) => t.dueDate)
          .map((t) => ({
            id: t.id,
            type: "TASK" as ActivityType,
            title: t.title,
            description: t.description,
            date: t.dueDate!,
            duration: null,
            userId: "",
            contactId: null,
            companyId: null,
            leadId: null,
            dealId: null,
            contact: null,
            company: null,
            lead: null,
            deal: null,
            createdAt: t.createdAt,
            _source: "task" as const,
            _taskStatus: t.status,
          }));
      }

      // Merge activities and tasks, deduplicate by id (tasks take precedence for id collisions)
      const merged = [...activitiesData];
      for (const ta of taskActivities) {
        if (!merged.some((m) => m.id === ta.id && m._source !== "task")) {
          merged.push(ta);
        }
      }

      setActivities(merged);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      setError(message);
      setActivities([]);
    } finally {
      setLoading(false);
    }
  }, [calendarStart, calendarEnd]);

  // ── Fetch select options ──
  const fetchSelectOptions = useCallback(async () => {
    try {
      const [contactsRes, companiesRes, leadsRes, dealsRes] = await Promise.all([
        fetch("/api/contacts?limit=200"),
        fetch("/api/companies?limit=200"),
        fetch("/api/leads?limit=200"),
        fetch("/api/deals?limit=200"),
      ]);

      if (contactsRes.ok) {
        const json = await contactsRes.json();
        setContacts(
          (json.data || []).map((c: { id: string; name: string; email: string | null }) => ({
            id: c.id,
            name: c.name,
            email: c.email,
          }))
        );
      }

      if (companiesRes.ok) {
        const json = await companiesRes.json();
        setCompanies(json.data || []);
      }

      if (leadsRes.ok) {
        const json = await leadsRes.json();
        setLeads(
          (json.data || []).map((l: { id: string; title: string }) => ({
            id: l.id,
            title: l.title,
          }))
        );
      }

      if (dealsRes.ok) {
        const json = await dealsRes.json();
        setDeals(
          (json.data || []).map((d: { id: string; title: string }) => ({
            id: d.id,
            title: d.title,
          }))
        );
      }
    } catch {
      // Non-critical – just form selects
      console.warn("Failed to load select options");
    }
  }, []);

  // ── Initial load ──
  useEffect(() => {
    fetchActivities();
    fetchSelectOptions();
  }, [fetchActivities, fetchSelectOptions]);

  // ── Navigation ──
  const goToPreviousMonth = () => setCurrentMonth((prev) => subMonths(prev, 1));
  const goToNextMonth = () => setCurrentMonth((prev) => addMonths(prev, 1));
  const goToToday = () => {
    const today = new Date();
    setCurrentMonth(today);
    setSelectedDate(today);
  };

  // ── Select day ──
  const handleSelectDay = (day: Date) => {
    setSelectedDate(day);
  };

  // ── Open create modal ──
  const openCreateModal = () => {
    setEditingActivity(null);
    setFormModalOpen(true);
  };

  // ── Open edit modal ──
  const openEditModal = (activity: ActivityItem) => {
    setEditingActivity(activity);
    setFormModalOpen(true);
  };

  // ── Open delete dialog ──
  const openDeleteDialog = (activity: ActivityItem) => {
    setActivityToDelete(activity);
    setDeleteDialogOpen(true);
  };

  // ── Submit form (create / update) ──
  const handleFormSubmit = async (data: ActivityFormData) => {
    if (!session?.user?.id) {
      toast.error("Usuário não autenticado");
      return;
    }

    setSaving(true);
    try {
      const dateTimeStr = `${data.date}T${data.time}:00.000Z`;
      const body: Record<string, unknown> = {
        type: data.type,
        title: data.title.trim(),
        description: data.description.trim() || undefined,
        date: dateTimeStr,
        duration: data.duration ? parseInt(data.duration) : undefined,
        contactId: data.contactId || undefined,
        companyId: data.companyId || undefined,
        leadId: data.leadId || undefined,
        dealId: data.dealId || undefined,
      };

      if (editingActivity) {
        // Update
        const res = await fetch(`/api/activities/${editingActivity.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Erro ao atualizar atividade");
        }

        toast.success("Atividade atualizada com sucesso");
      } else {
        // Create
        body.userId = session.user.id;

        const res = await fetch("/api/activities", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Erro ao criar atividade");
        }

        toast.success("Atividade criada com sucesso");
      }

      setFormModalOpen(false);
      setEditingActivity(null);
      fetchActivities();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao salvar atividade";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  // ── Delete activity ──
  const handleDelete = async () => {
    if (!activityToDelete) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/activities/${activityToDelete.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao excluir atividade");
      }

      toast.success("Atividade excluída com sucesso");
      setDeleteDialogOpen(false);
      setActivityToDelete(null);
      fetchActivities();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao excluir atividade";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  // ── Total activities in month ──
  const totalMonthActivities = activities.length;

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Agenda</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Visualize e gerencie suas atividades e tarefas
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="mr-2 h-4 w-4" />
          Nova Atividade
        </Button>
      </div>

      {/* ── Loading state ── */}
      {loading && <CalendarSkeleton />}

      {/* ── Error state ── */}
      {!loading && error && <ErrorState message={error} onRetry={fetchActivities} />}

      {/* ── Content (loaded successfully) ── */}
      {!loading && !error && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* ── Calendar Column ── */}
          <div className="lg:col-span-2">
            <Card>
              <CardContent className="p-0">
                {/* Month navigation */}
                <div className="flex items-center justify-between border-b px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={goToPreviousMonth}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <h2 className="min-w-[180px] text-center text-lg font-semibold capitalize">
                      {format(currentMonth, "MMMM 'de' yyyy", { locale: ptBR })}
                    </h2>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={goToNextMonth}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                  <Button variant="outline" size="sm" onClick={goToToday}>
                    Hoje
                  </Button>
                </div>

                {/* Weekday headers */}
                <div className="grid grid-cols-7 border-b">
                  {WEEKDAYS.map((day) => (
                    <div
                      key={day}
                      className="py-2 text-center text-xs font-medium text-muted-foreground"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {/* Days grid */}
                <div className="grid grid-cols-7">
                  {daysInCalendar.map((day, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "border-b border-r p-1",
                        (idx % 7 === 6 || idx === daysInCalendar.length - 1) &&
                          "border-r-0"
                      )}
                    >
                      <CalendarDay
                        day={day}
                        currentMonth={currentMonth}
                        activities={
                          activitiesByDay[format(day, "yyyy-MM-dd")] || []
                        }
                        selected={isSameDay(day, selectedDate)}
                        onClick={handleSelectDay}
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ── Selected Day Activities Column ── */}
          <div className="lg:col-span-1">
            <Card className="h-full">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  {format(selectedDate, "dd 'de' MMMM", { locale: ptBR })}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  {selectedDayActivities.length === 0
                    ? "Nenhuma atividade"
                    : `${selectedDayActivities.length} atividade${selectedDayActivities.length !== 1 ? "s" : ""}`}
                </p>
              </CardHeader>
              <CardContent>
                {selectedDayActivities.length === 0 ? (
                  <EmptyDayState date={selectedDate} />
                ) : (
                  <div className="space-y-3">
                    {selectedDayActivities.map((activity) => (
                      <ActivityListItem
                        key={`${activity._source || "act"}-${activity.id}`}
                        activity={activity}
                        onEdit={openEditModal}
                        onDelete={openDeleteDialog}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ── If no activities this month at all ── */}
      {!loading && !error && totalMonthActivities === 0 && (
        <Card>
          <CardContent>
            <EmptyMonthState />
          </CardContent>
        </Card>
      )}

      {/* ── Form Modal ── */}
      <ActivityFormModal
        open={formModalOpen}
        onOpenChange={(open) => {
          setFormModalOpen(open);
          if (!open) setEditingActivity(null);
        }}
        editingActivity={editingActivity}
        selectedDate={selectedDate}
        contacts={contacts}
        companies={companies}
        leads={leads}
        deals={deals}
        saving={saving}
        onSubmit={handleFormSubmit}
      />

      {/* ── Delete Dialog ── */}
      <DeleteDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          setDeleteDialogOpen(open);
          if (!open) setActivityToDelete(null);
        }}
        activityTitle={activityToDelete?.title ?? ""}
        deleting={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
