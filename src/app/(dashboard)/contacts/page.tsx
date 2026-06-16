"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  Search,
  Plus,
  Loader2,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Edit,
  Trash2,
  Users,
  AlertTriangle,
  RotateCcw,
  X,
  Building2,
  Mail,
  Phone,
  Calendar,
  Tag,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn, formatDate, formatPhone, getInitials } from "@/lib/utils";

// ─── Types ─────────────────────────────────────────────────────────────────

interface Company {
  id: string;
  name: string;
}

interface TagItem {
  tag: {
    id: string;
    name: string;
    color: string;
  };
}

interface Contact {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  position: string | null;
  department: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  country: string | null;
  source: string | null;
  status: string;
  notes: string | null;
  companyId: string | null;
  createdAt: string;
  updatedAt: string;
  company: { id: string; name: string; industry: string | null } | null;
  tags: TagItem[];
  _count?: {
    leads: number;
    deals: number;
    activities: number;
  };
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ContactsResponse {
  data: Contact[];
  pagination: Pagination;
}

// ─── Constants ─────────────────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Ativo" },
  { value: "INACTIVE", label: "Inativo" },
  { value: "LEAD", label: "Lead" },
  { value: "CUSTOMER", label: "Cliente" },
  { value: "CHURNED", label: "Perdido" },
] as const;

const SOURCE_OPTIONS = [
  { value: "WEBSITE", label: "Website" },
  { value: "REFERRAL", label: "Indicação" },
  { value: "SOCIAL_MEDIA", label: "Redes Sociais" },
  { value: "EMAIL_CAMPAIGN", label: "Campanha de Email" },
  { value: "COLD_CALL", label: "Ligação Fria" },
  { value: "ADVERTISEMENT", label: "Anúncio" },
  { value: "PARTNER", label: "Parceiro" },
  { value: "EVENT", label: "Evento" },
  { value: "ORGANIC", label: "Orgânico" },
  { value: "OTHER", label: "Outro" },
] as const;

const STATUS_BADGE_VARIANT: Record<string, "success" | "warning" | "info" | "destructive" | "secondary" | "default"> = {
  ACTIVE: "success",
  LEAD: "info",
  CUSTOMER: "success",
  INACTIVE: "secondary",
  CHURNED: "destructive",
};

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Ativo",
  INACTIVE: "Inativo",
  LEAD: "Lead",
  CUSTOMER: "Cliente",
  CHURNED: "Perdido",
};

const ITEMS_PER_PAGE = 10;

// ─── Form Schema ───────────────────────────────────────────────────────────

const contactFormSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório").max(255),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  mobile: z.string().optional().or(z.literal("")),
  position: z.string().optional().or(z.literal("")),
  department: z.string().optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  city: z.string().optional().or(z.literal("")),
  state: z.string().optional().or(z.literal("")),
  zipCode: z.string().optional().or(z.literal("")),
  country: z.string().optional().or(z.literal("")),
  source: z.string().optional().or(z.literal("")),
  status: z.string().min(1, "Status é obrigatório"),
  companyId: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
  tagIds: z.array(z.string()).optional().default([]),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

// ─── Helpers ───────────────────────────────────────────────────────────────

function statusBadgeVariant(status: string): "success" | "warning" | "info" | "destructive" | "secondary" | "default" {
  return STATUS_BADGE_VARIANT[status] || "default";
}

function statusLabel(status: string): string {
  return STATUS_LABEL[status] || status;
}

function sourceLabel(source: string): string {
  const option = SOURCE_OPTIONS.find((o) => o.value === source);
  return option?.label || source;
}

// ─── Skeleton Component ────────────────────────────────────────────────────

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-lg border p-4">
          <div className="h-10 w-10 rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-48 rounded bg-muted" />
            <div className="h-3 w-32 rounded bg-muted" />
          </div>
          <div className="hidden h-3 w-24 rounded bg-muted md:block" />
          <div className="hidden h-3 w-28 rounded bg-muted lg:block" />
          <div className="hidden h-6 w-16 rounded-full bg-muted lg:block" />
          <div className="h-8 w-16 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

// ─── Empty State ───────────────────────────────────────────────────────────

function EmptyState({ onNewContact }: { onNewContact: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
        <Users className="h-10 w-10 text-muted-foreground" />
      </div>
      <h3 className="mb-2 text-lg font-semibold">Nenhum contato encontrado</h3>
      <p className="mb-6 max-w-md text-sm text-muted-foreground">
        Comece adicionando seu primeiro contato ou ajuste os filtros de busca.
      </p>
      <Button onClick={onNewContact}>
        <Plus className="mr-2 h-4 w-4" />
        Novo Contato
      </Button>
    </div>
  );
}

// ─── Error State ───────────────────────────────────────────────────────────

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-10 w-10 text-destructive" />
      </div>
      <h3 className="mb-2 text-lg font-semibold">Erro ao carregar contatos</h3>
      <p className="mb-6 max-w-md text-sm text-muted-foreground">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        <RotateCcw className="mr-2 h-4 w-4" />
        Tentar novamente
      </Button>
    </div>
  );
}

// ─── Pagination Component ──────────────────────────────────────────────────

function PaginationBar({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
}) {
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  const pages: (number | "...")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push("...");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
      pages.push(i);
    }
    if (page < totalPages - 2) pages.push("...");
    pages.push(totalPages);
  }

  return (
    <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
      <p className="text-sm text-muted-foreground">
        Mostrando {start} a {end} de {total} contatos
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        {pages.map((p, idx) =>
          p === "..." ? (
            <span key={`ellipsis-${idx}`} className="px-2 text-sm text-muted-foreground">
              ...
            </span>
          ) : (
            <Button
              key={p}
              variant={p === page ? "default" : "outline"}
              size="sm"
              className="min-w-[2rem]"
              onClick={() => onPageChange(p as number)}
            >
              {p}
            </Button>
          )
        )}
        <Button
          variant="outline"
          size="icon"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ─── Main Page Component ───────────────────────────────────────────────────

export default function ContactsPage() {
  const { data: session } = useSession();

  // ── Data state ──
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: ITEMS_PER_PAGE,
    total: 0,
    totalPages: 0,
  });

  // ── UI state ──
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Search / Filter state ──
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");

  // ── Modal state ──
  const [modalOpen, setModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [saving, setSaving] = useState(false);

  // ── Delete confirmation state ──
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ── Companies for select ──
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companiesLoaded, setCompaniesLoaded] = useState(false);

  // ── Form ──
  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      mobile: "",
      position: "",
      department: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      country: "Brasil",
      source: "",
      status: "ACTIVE",
      companyId: "",
      notes: "",
      tagIds: [],
    },
  });

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = form;
  const watchedTagIds = watch("tagIds");
  const watchedStatus = watch("status");

  // ── Debounce search ──
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // ── Reset page on filter change ──
  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [debouncedSearch, statusFilter, sourceFilter, companyFilter]);

  // ── Fetch contacts ──
  const fetchContacts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (statusFilter) params.set("status", statusFilter);
      if (sourceFilter) params.set("source", sourceFilter);
      if (companyFilter) params.set("companyId", companyFilter);
      params.set("page", String(pagination.page));
      params.set("limit", String(ITEMS_PER_PAGE));
      params.set("sortBy", "createdAt");
      params.set("sortOrder", "desc");

      const res = await fetch(`/api/contacts?${params.toString()}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao buscar contatos");
      }

      const json: ContactsResponse = await res.json();
      setContacts(json.data);
      setPagination(json.pagination);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      setError(message);
      setContacts([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, sourceFilter, companyFilter, pagination.page]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  // ── Fetch companies ──
  const fetchCompanies = useCallback(async () => {
    try {
      const res = await fetch("/api/companies?limit=100&sortBy=name&sortOrder=asc");
      if (res.ok) {
        const json = await res.json();
        setCompanies(json.data || []);
      }
    } catch {
      // Silently fail — companies are optional
    } finally {
      setCompaniesLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (modalOpen && !companiesLoaded) {
      fetchCompanies();
    }
  }, [modalOpen, companiesLoaded, fetchCompanies]);

  // ── Modal open for create ──
  const openCreateModal = () => {
    setEditingContact(null);
    reset({
      name: "",
      email: "",
      phone: "",
      mobile: "",
      position: "",
      department: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      country: "Brasil",
      source: "",
      status: "ACTIVE",
      companyId: "",
      notes: "",
      tagIds: [],
    });
    setModalOpen(true);
  };

  // ── Modal open for edit ──
  const openEditModal = (contact: Contact) => {
    setEditingContact(contact);
    reset({
      name: contact.name,
      email: contact.email || "",
      phone: contact.phone || "",
      mobile: contact.mobile || "",
      position: contact.position || "",
      department: contact.department || "",
      address: contact.address || "",
      city: contact.city || "",
      state: contact.state || "",
      zipCode: contact.zipCode || "",
      country: contact.country || "Brasil",
      source: contact.source || "",
      status: contact.status,
      companyId: contact.companyId || "",
      notes: contact.notes || "",
      tagIds: contact.tags.map((t) => t.tag.id),
    });
    setModalOpen(true);
  };

  // ── Close modal ──
  const closeModal = () => {
    setModalOpen(false);
    setEditingContact(null);
  };

  // ── Submit form ──
  const onSubmit = async (values: ContactFormValues) => {
    if (!session?.user?.id) {
      toast.error("Você precisa estar logado");
      return;
    }

    setSaving(true);
    try {
      const body = {
        ...values,
        email: values.email || null,
        phone: values.phone || null,
        mobile: values.mobile || null,
        position: values.position || null,
        department: values.department || null,
        address: values.address || null,
        city: values.city || null,
        state: values.state || null,
        zipCode: values.zipCode || null,
        country: values.country || "Brasil",
        source: values.source || null,
        companyId: values.companyId || null,
        notes: values.notes || null,
        tagIds: values.tagIds || [],
        userId: session.user.id,
      };

      let res: Response;

      if (editingContact) {
        res = await fetch(`/api/contacts/${editingContact.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } else {
        res = await fetch("/api/contacts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao salvar contato");
      }

      toast.success(
        editingContact
          ? "Contato atualizado com sucesso"
          : "Contato criado com sucesso"
      );

      closeModal();
      fetchContacts();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  // ── Delete contact ──
  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/contacts/${deleteTarget.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao excluir contato");
      }

      toast.success("Contato excluído com sucesso");
      setDeleteTarget(null);
      fetchContacts();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  // ── Clear all filters ──
  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
    setSourceFilter("");
    setCompanyFilter("");
  };

  const hasActiveFilters = !!(statusFilter || sourceFilter || companyFilter || debouncedSearch);

  // ── Render ──
  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Contatos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gerencie seus contatos e clientes
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Contato
        </Button>
      </div>

      {/* ── Search and Filters ── */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, email ou telefone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sourceFilter} onValueChange={setSourceFilter}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Origem" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as origens</SelectItem>
                  {SOURCE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={companyFilter} onValueChange={setCompanyFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Empresa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as empresas</SelectItem>
                  {companies.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button variant="ghost" size="icon" onClick={clearFilters} title="Limpar filtros">
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Content Area ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>
            {loading
              ? "Carregando..."
              : `${pagination.total} contato${pagination.total !== 1 ? "s" : ""}`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <TableSkeleton />
          ) : error ? (
            <ErrorState message={error} onRetry={fetchContacts} />
          ) : contacts.length === 0 ? (
            <EmptyState onNewContact={openCreateModal} />
          ) : (
            <>
              {/* ── Table (Desktop) ── */}
              <div className="hidden md:block">
                <table className="w-full">
                  <thead>
                    <tr className="border-b text-left text-sm font-medium text-muted-foreground">
                      <th className="pb-3 pr-4">Nome</th>
                      <th className="pb-3 pr-4">Email</th>
                      <th className="pb-3 pr-4">Telefone</th>
                      <th className="pb-3 pr-4">Empresa</th>
                      <th className="pb-3 pr-4">Status</th>
                      <th className="pb-3 pr-4">Tags</th>
                      <th className="pb-3 pr-4">Criado em</th>
                      <th className="pb-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contacts.map((contact) => (
                      <tr key={contact.id} className="border-b last:border-0 hover:bg-muted/50">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="text-xs">
                                {getInitials(contact.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-medium">{contact.name}</p>
                              {contact.position && (
                                <p className="text-xs text-muted-foreground">
                                  {contact.position}
                                  {contact.department && ` - ${contact.department}`}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          {contact.email ? (
                            <span className="flex items-center gap-1.5 text-sm">
                              <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              {contact.email}
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">---</span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          {contact.phone ? (
                            <span className="flex items-center gap-1.5 text-sm">
                              <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              {formatPhone(contact.phone)}
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">---</span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          {contact.company ? (
                            <span className="flex items-center gap-1.5 text-sm">
                              <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              {contact.company.name}
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">---</span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={statusBadgeVariant(contact.status)}>
                            {statusLabel(contact.status)}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4">
                          {contact.tags.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {contact.tags.slice(0, 3).map((t) => (
                                <Badge
                                  key={t.tag.id}
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {t.tag.name}
                                </Badge>
                              ))}
                              {contact.tags.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                  +{contact.tags.length - 3}
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">---</span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Calendar className="h-3.5 w-3.5 shrink-0" />
                            {formatDate(contact.createdAt)}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Ações</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEditModal(contact)}>
                                <Edit className="mr-2 h-4 w-4" />
                                Editar
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => setDeleteTarget(contact)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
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

              {/* ── Cards (Mobile) ── */}
              <div className="space-y-3 md:hidden">
                {contacts.map((contact) => (
                  <div key={contact.id} className="rounded-lg border p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback>{getInitials(contact.name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{contact.name}</p>
                          {contact.email && (
                            <p className="text-xs text-muted-foreground">{contact.email}</p>
                          )}
                        </div>
                      </div>
                      <Badge variant={statusBadgeVariant(contact.status)}>
                        {statusLabel(contact.status)}
                      </Badge>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                      {contact.phone && <span>{formatPhone(contact.phone)}</span>}
                      {contact.company && <span>{contact.company.name}</span>}
                      {contact.source && <span>{sourceLabel(contact.source)}</span>}
                      <span>{formatDate(contact.createdAt)}</span>
                    </div>
                    {contact.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {contact.tags.map((t) => (
                          <Badge key={t.tag.id} variant="secondary" className="text-xs">
                            {t.tag.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                    <div className="mt-3 flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => openEditModal(contact)}
                      >
                        <Edit className="mr-1 h-3.5 w-3.5" />
                        Editar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 text-destructive"
                        onClick={() => setDeleteTarget(contact)}
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        Excluir
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* ── Pagination ── */}
              <div className="mt-6">
                <PaginationBar
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  total={pagination.total}
                  limit={ITEMS_PER_PAGE}
                  onPageChange={(p) =>
                    setPagination((prev) => ({ ...prev, page: p }))
                  }
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* ── Create/Edit Modal ── */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingContact ? "Editar Contato" : "Novo Contato"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Information */}
            <div>
              <h3 className="mb-3 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Informações Básicas
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="name">
                    Nome <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="name"
                    {...register("name")}
                    className={errors.name ? "border-destructive" : ""}
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" {...register("email")} />
                  {errors.email && (
                    <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="phone">Telefone</Label>
                  <Input id="phone" {...register("phone")} />
                </div>

                <div>
                  <Label htmlFor="mobile">Celular</Label>
                  <Input id="mobile" {...register("mobile")} />
                </div>

                <div>
                  <Label htmlFor="position">Cargo</Label>
                  <Input id="position" {...register("position")} />
                </div>

                <div>
                  <Label htmlFor="department">Departamento</Label>
                  <Input id="department" {...register("department")} />
                </div>
              </div>
            </div>

            {/* Address */}
            <div>
              <h3 className="mb-3 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Endereço
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="address">Endereço</Label>
                  <Input id="address" {...register("address")} />
                </div>

                <div>
                  <Label htmlFor="city">Cidade</Label>
                  <Input id="city" {...register("city")} />
                </div>

                <div>
                  <Label htmlFor="state">Estado</Label>
                  <Input id="state" {...register("state")} />
                </div>

                <div>
                  <Label htmlFor="zipCode">CEP</Label>
                  <Input id="zipCode" {...register("zipCode")} />
                </div>

                <div>
                  <Label htmlFor="country">País</Label>
                  <Input id="country" {...register("country")} />
                </div>
              </div>
            </div>

            {/* Classification */}
            <div>
              <h3 className="mb-3 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Classificação
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="source">Origem</Label>
                  <Select
                    value={watch("source")}
                    onValueChange={(v) => setValue("source", v)}
                  >
                    <SelectTrigger id="source">
                      <SelectValue placeholder="Selecione a origem" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Sem origem</SelectItem>
                      {SOURCE_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="status">
                    Status <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={watch("status")}
                    onValueChange={(v) => setValue("status", v, { shouldValidate: true })}
                  >
                    <SelectTrigger id="status">
                      <SelectValue placeholder="Selecione o status" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.status && (
                    <p className="mt-1 text-xs text-destructive">{errors.status.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="company">Empresa</Label>
                  <Select
                    value={watch("companyId")}
                    onValueChange={(v) => setValue("companyId", v)}
                  >
                    <SelectTrigger id="company">
                      <SelectValue placeholder="Selecione a empresa" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Sem empresa</SelectItem>
                      {companies.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Tags */}
            <div>
              <Label>Tags</Label>
              {companiesLoaded && companies.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {companies.slice(0, 20).map((c) => (
                    <Badge
                      key={c.id}
                      variant={watchedTagIds?.includes(c.id) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => {
                        const current = watchedTagIds || [];
                        if (current.includes(c.id)) {
                          setValue(
                            "tagIds",
                            current.filter((id) => id !== c.id)
                          );
                        } else {
                          setValue("tagIds", [...current, c.id]);
                        }
                      }}
                    >
                      {c.name}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">
                  Nenhuma tag disponível. Crie tags no menu de configurações.
                </p>
              )}
            </div>

            {/* Notes */}
            <div>
              <Label htmlFor="notes">Notas</Label>
              <Textarea
                id="notes"
                {...register("notes")}
                rows={4}
                placeholder="Adicione observações sobre este contato..."
              />
            </div>

            {/* Form Actions */}
            <div className="flex justify-end gap-3 border-t pt-4">
              <Button type="button" variant="outline" onClick={closeModal}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingContact ? "Atualizar" : "Criar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation ── */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir contato</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir{" "}
              <strong>{deleteTarget?.name}</strong>? Esta ação não pode ser
              desfeita e todos os dados relacionados serão removidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
