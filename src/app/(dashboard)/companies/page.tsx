"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Building2,
  Plus,
  Search,
  X,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Globe,
  MapPin,
  Users,
  Loader2,
  Ban,
  Filter,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { formatDate, formatCurrency, formatPhone, formatDateTime } from "@/lib/utils";
import type { Company, CompanySize } from "@/types";

// ============================================================================
// Types
// ============================================================================

interface CompanyFormData {
  name: string;
  domain: string;
  industry: string;
  size: CompanySize | "";
  cnpj: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  revenue: string;
  description: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface CompanyResponse {
  id: string;
  name: string;
  domain: string | null;
  industry: string | null;
  size: CompanySize | null;
  cnpj: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  logo: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  country: string | null;
  revenue: number | null;
  description: string | null;
  userId: string;
  _count: {
    contacts: number;
    leads: number;
    deals: number;
  };
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Constants
// ============================================================================

const COMPANY_SIZE_OPTIONS: { value: CompanySize; label: string }[] = [
  { value: "MICRO", label: "Micro" },
  { value: "SMALL", label: "Pequena" },
  { value: "MEDIUM", label: "Média" },
  { value: "LARGE", label: "Grande" },
  { value: "ENTERPRISE", label: "Enterprise" },
];

const SIZE_VARIANTS: Record<CompanySize, "default" | "secondary" | "success" | "warning" | "info"> = {
  MICRO: "secondary",
  SMALL: "default",
  MEDIUM: "info",
  LARGE: "warning",
  ENTERPRISE: "success",
};

const SIZE_LABELS: Record<CompanySize, string> = {
  MICRO: "Micro",
  SMALL: "Pequena",
  MEDIUM: "Média",
  LARGE: "Grande",
  ENTERPRISE: "Enterprise",
};

const INITIAL_FORM_DATA: CompanyFormData = {
  name: "",
  domain: "",
  industry: "",
  size: "",
  cnpj: "",
  phone: "",
  email: "",
  website: "",
  address: "",
  city: "",
  state: "",
  zipCode: "",
  country: "Brasil",
  revenue: "",
  description: "",
};

const LIMIT = 10;

// ============================================================================
// Skeleton Component
// ============================================================================

function TableSkeleton() {
  return (
    <div className="space-y-4">
      {/* Header skeleton */}
      <div className="hidden md:grid md:grid-cols-8 gap-4 px-4 py-3 bg-muted/50 rounded-lg">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-4 bg-muted animate-pulse rounded" />
        ))}
      </div>
      {/* Rows skeleton */}
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="hidden md:grid md:grid-cols-8 gap-4 px-4 py-4 border-b border-border/50 items-center"
        >
          {Array.from({ length: 8 }).map((_, j) => (
            <div key={j} className="h-4 bg-muted animate-pulse rounded" />
          ))}
        </div>
      ))}
      {/* Mobile cards skeleton */}
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="md:hidden border border-border/50 rounded-lg p-4 space-y-3">
          <div className="h-5 bg-muted animate-pulse rounded w-3/4" />
          <div className="h-4 bg-muted animate-pulse rounded w-1/2" />
          <div className="h-4 bg-muted animate-pulse rounded w-2/3" />
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Empty State Component
// ============================================================================

function EmptyState({
  hasFilters,
  onClearFilters,
  onNew,
}: {
  hasFilters: boolean;
  onClearFilters: () => void;
  onNew: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="rounded-full bg-muted p-4 mb-4">
        <Building2 className="h-10 w-10 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-2">
        {hasFilters ? "Nenhuma empresa encontrada" : "Nenhuma empresa cadastrada"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-6">
        {hasFilters
          ? "Tente ajustar os filtros ou a busca para encontrar o que procura."
          : "Adicione sua primeira empresa para começar a gerenciar seus contatos comerciais."}
      </p>
      <div className="flex gap-3">
        {hasFilters && (
          <Button variant="outline" onClick={onClearFilters}>
            <X className="h-4 w-4 mr-2" />
            Limpar filtros
          </Button>
        )}
        <Button onClick={onNew}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Empresa
        </Button>
      </div>
    </div>
  );
}

// ============================================================================
// Error State Component
// ============================================================================

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="rounded-full bg-destructive/10 p-4 mb-4">
        <Ban className="h-10 w-10 text-destructive" />
      </div>
      <h3 className="text-lg font-semibold mb-2">Erro ao carregar empresas</h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-6">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        Tentar novamente
      </Button>
    </div>
  );
}

// ============================================================================
// Company Form Component (for create/edit modal)
// ============================================================================

interface CompanyFormProps {
  formData: CompanyFormData;
  onChange: (data: CompanyFormData) => void;
  errors: Partial<Record<keyof CompanyFormData, string>>;
}

function CompanyForm({ formData, onChange, errors }: CompanyFormProps) {
  const handleChange = (field: keyof CompanyFormData, value: string) => {
    onChange({ ...formData, [field]: value });
  };

  return (
    <div className="grid gap-4 py-2 max-h-[60vh] overflow-y-auto pr-2">
      {/* Nome (obrigatório) */}
      <div className="grid gap-2">
        <Label htmlFor="name">
          Nome <span className="text-destructive">*</span>
        </Label>
        <Input
          id="name"
          placeholder="Nome da empresa"
          value={formData.name}
          onChange={(e) => handleChange("name", e.target.value)}
          className={errors.name ? "border-destructive" : ""}
        />
        {errors.name && (
          <span className="text-xs text-destructive">{errors.name}</span>
        )}
      </div>

      {/* Domínio e Setor */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="domain">Domínio</Label>
          <Input
            id="domain"
            placeholder="exemplo.com.br"
            value={formData.domain}
            onChange={(e) => handleChange("domain", e.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="industry">Setor</Label>
          <Input
            id="industry"
            placeholder="Tecnologia, Saúde, ..."
            value={formData.industry}
            onChange={(e) => handleChange("industry", e.target.value)}
          />
        </div>
      </div>

      {/* Porte */}
      <div className="grid gap-2">
        <Label htmlFor="size">Porte</Label>
        <Select
          value={formData.size}
          onValueChange={(value) => handleChange("size", value)}
        >
          <SelectTrigger id="size">
            <SelectValue placeholder="Selecione o porte" />
          </SelectTrigger>
          <SelectContent>
            {COMPANY_SIZE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* CNPJ e Telefone */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="cnpj">CNPJ</Label>
          <Input
            id="cnpj"
            placeholder="00.000.000/0000-00"
            value={formData.cnpj}
            onChange={(e) => handleChange("cnpj", e.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="phone">Telefone</Label>
          <Input
            id="phone"
            placeholder="(11) 99999-9999"
            value={formData.phone}
            onChange={(e) => handleChange("phone", e.target.value)}
          />
        </div>
      </div>

      {/* Email e Website */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="contato@exemplo.com"
            value={formData.email}
            onChange={(e) => handleChange("email", e.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="website">Website</Label>
          <Input
            id="website"
            placeholder="https://exemplo.com"
            value={formData.website}
            onChange={(e) => handleChange("website", e.target.value)}
          />
        </div>
      </div>

      {/* Endereço, Cidade, Estado, CEP, País */}
      <div className="grid gap-2">
        <Label htmlFor="address">Endereço</Label>
        <Input
          id="address"
          placeholder="Rua, número, bairro"
          value={formData.address}
          onChange={(e) => handleChange("address", e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="city">Cidade</Label>
          <Input
            id="city"
            placeholder="São Paulo"
            value={formData.city}
            onChange={(e) => handleChange("city", e.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="state">Estado</Label>
          <Input
            id="state"
            placeholder="SP"
            value={formData.state}
            onChange={(e) => handleChange("state", e.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="zipCode">CEP</Label>
          <Input
            id="zipCode"
            placeholder="00000-000"
            value={formData.zipCode}
            onChange={(e) => handleChange("zipCode", e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="country">País</Label>
        <Input
          id="country"
          placeholder="Brasil"
          value={formData.country}
          onChange={(e) => handleChange("country", e.target.value)}
        />
      </div>

      {/* Faturamento */}
      <div className="grid gap-2">
        <Label htmlFor="revenue">Faturamento (R$)</Label>
        <Input
          id="revenue"
          type="number"
          placeholder="1000000"
          value={formData.revenue}
          onChange={(e) => handleChange("revenue", e.target.value)}
        />
      </div>

      {/* Descrição */}
      <div className="grid gap-2">
        <Label htmlFor="description">Descrição</Label>
        <Textarea
          id="description"
          placeholder="Descrição da empresa..."
          value={formData.description}
          onChange={(e) => handleChange("description", e.target.value)}
          rows={3}
        />
      </div>
    </div>
  );
}

// ============================================================================
// Skeleton Loading
// ============================================================================

function CompaniesPageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div>
          <div className="h-8 w-40 bg-gray-200 rounded" />
          <div className="h-4 w-60 bg-gray-100 rounded mt-2" />
        </div>
        <div className="h-10 w-32 bg-gray-200 rounded" />
      </div>
      <div className="h-10 w-full bg-gray-100 rounded" />
      <div className="space-y-2">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-16 bg-gray-100 rounded" />
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Main Page Component
// ============================================================================

export default function CompaniesPageWrapper() {
  return (
    <Suspense fallback={<CompaniesPageSkeleton />}>
      <CompaniesPage />
    </Suspense>
  );
}

function CompaniesPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  // ---------- State ----------
  const [companies, setCompanies] = useState<CompanyResponse[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search / Filter state
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [searchInput, setSearchInput] = useState(searchParams.get("search") || "");
  const [industryFilter, setIndustryFilter] = useState(searchParams.get("industry") || "");
  const [sizeFilter, setSizeFilter] = useState(searchParams.get("size") || "");

  // Modal state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<CompanyResponse | null>(null);
  const [deletingCompany, setDeletingCompany] = useState<CompanyResponse | null>(null);
  const [formData, setFormData] = useState<CompanyFormData>(INITIAL_FORM_DATA);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof CompanyFormData, string>>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Current page
  const [currentPage, setCurrentPage] = useState(
    parseInt(searchParams.get("page") || "1")
  );

  // ---------- Computed ----------
  const hasFilters = !!(search || industryFilter || sizeFilter);

  // ---------- Fetch companies ----------
  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (industryFilter) params.set("industry", industryFilter);
      if (sizeFilter) params.set("size", sizeFilter);
      params.set("page", String(currentPage));
      params.set("limit", String(LIMIT));

      const response = await fetch(`/api/companies?${params.toString()}`);

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao buscar empresas");
      }

      const result = await response.json();
      setCompanies(result.data || []);
      setPagination(result.pagination || { page: 1, limit: LIMIT, total: 0, totalPages: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado ao carregar empresas");
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  }, [search, industryFilter, sizeFilter, currentPage]);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  // ---------- URL sync ----------
  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (industryFilter) params.set("industry", industryFilter);
    if (sizeFilter) params.set("size", sizeFilter);
    if (currentPage > 1) params.set("page", String(currentPage));

    const queryString = params.toString();
    router.replace(`/companies${queryString ? `?${queryString}` : ""}`, { scroll: false });
  }, [search, industryFilter, sizeFilter, currentPage, router]);

  // ---------- Form helpers ----------
  const resetForm = () => {
    setFormData(INITIAL_FORM_DATA);
    setFormErrors({});
    setEditingCompany(null);
  };

  const openCreateModal = () => {
    resetForm();
    setFormModalOpen(true);
  };

  const openEditModal = (company: CompanyResponse) => {
    setEditingCompany(company);
    setFormData({
      name: company.name,
      domain: company.domain || "",
      industry: company.industry || "",
      size: company.size || "",
      cnpj: company.cnpj || "",
      phone: company.phone || "",
      email: company.email || "",
      website: company.website || "",
      address: company.address || "",
      city: company.city || "",
      state: company.state || "",
      zipCode: company.zipCode || "",
      country: company.country || "Brasil",
      revenue: company.revenue ? String(company.revenue) : "",
      description: company.description || "",
    });
    setFormErrors({});
    setFormModalOpen(true);
  };

  const openDeleteModal = (company: CompanyResponse) => {
    setDeletingCompany(company);
    setDeleteModalOpen(true);
  };

  // ---------- Validation ----------
  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof CompanyFormData, string>> = {};
    if (!formData.name.trim()) {
      errors.name = "O nome da empresa é obrigatório";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // ---------- Save (create / update) ----------
  const handleSave = async () => {
    if (!validateForm()) return;
    if (!session?.user?.id) {
      toast.error("Usuário não autenticado");
      return;
    }

    setSaving(true);
    const isEditing = !!editingCompany;

    try {
      const body: Record<string, unknown> = {
        name: formData.name.trim(),
        domain: formData.domain.trim() || undefined,
        industry: formData.industry.trim() || undefined,
        size: formData.size || undefined,
        cnpj: formData.cnpj.trim() || undefined,
        phone: formData.phone.trim() || undefined,
        email: formData.email.trim() || undefined,
        website: formData.website.trim() || undefined,
        address: formData.address.trim() || undefined,
        city: formData.city.trim() || undefined,
        state: formData.state.trim() || undefined,
        zipCode: formData.zipCode.trim() || undefined,
        country: formData.country.trim() || undefined,
        description: formData.description.trim() || undefined,
        revenue: formData.revenue ? Number(formData.revenue) : undefined,
      };

      if (!isEditing) {
        body.userId = session.user.id;
      }

      const url = isEditing ? `/api/companies/${editingCompany.id}` : "/api/companies";
      const method = isEditing ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao salvar empresa");
      }

      toast.success(isEditing ? "Empresa atualizada com sucesso" : "Empresa criada com sucesso");
      setFormModalOpen(false);
      resetForm();
      fetchCompanies();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar empresa");
    } finally {
      setSaving(false);
    }
  };

  // ---------- Delete ----------
  const handleDelete = async () => {
    if (!deletingCompany) return;

    setDeleting(true);
    try {
      const response = await fetch(`/api/companies/${deletingCompany.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        // Check if it's a 409 (related records)
        if (response.status === 409 && errData.relatedCounts) {
          const counts = errData.relatedCounts;
          const details = [
            counts.contacts > 0 && `${counts.contacts} contato(s)`,
            counts.leads > 0 && `${counts.leads} lead(s)`,
            counts.deals > 0 && `${counts.deals} negócio(s)`,
          ]
            .filter(Boolean)
            .join(", ");
          throw new Error(
            `Empresa possui registros relacionados: ${details}. Remova-os antes de excluir.`
          );
        }
        throw new Error(errData.error || "Erro ao excluir empresa");
      }

      toast.success("Empresa excluída com sucesso");
      setDeleteModalOpen(false);
      setDeletingCompany(null);
      // If we're on a page that would be empty after deletion, go back
      if (companies.length === 1 && currentPage > 1) {
        setCurrentPage((p) => p - 1);
      } else {
        fetchCompanies();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir empresa");
    } finally {
      setDeleting(false);
    }
  };

  // ---------- Search handlers ----------
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setSearch("");
    setCurrentPage(1);
  };

  const handleIndustryChange = (value: string) => {
    setIndustryFilter(value);
    setCurrentPage(1);
  };

  const handleSizeChange = (value: string) => {
    setSizeFilter(value);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setIndustryFilter("");
    setSizeFilter("");
    setCurrentPage(1);
  };

  // ---------- Pagination ----------
  const goToPage = (page: number) => {
    if (page < 1 || page > pagination.totalPages) return;
    setCurrentPage(page);
  };

  // ---------- Render ----------
  return (
    <div className="space-y-6">
      {/* ===== Header ===== */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Empresas</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gerencie suas empresas e organizações
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Empresa
        </Button>
      </div>

      {/* ===== Search & Filters ===== */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <form onSubmit={handleSearchSubmit} className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, domínio, email ou CNPJ..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9 pr-8"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </form>

            <div className="flex gap-3">
              <div className="w-full sm:w-[180px]">
                <Select value={industryFilter} onValueChange={handleIndustryChange}>
                  <SelectTrigger>
                    <Filter className="h-3.5 w-3.5 mr-1" />
                    <SelectValue placeholder="Setor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os setores</SelectItem>
                    <SelectItem value="Tecnologia">Tecnologia</SelectItem>
                    <SelectItem value="Saúde">Saúde</SelectItem>
                    <SelectItem value="Finanças">Finanças</SelectItem>
                    <SelectItem value="Educação">Educação</SelectItem>
                    <SelectItem value="Varejo">Varejo</SelectItem>
                    <SelectItem value="Indústria">Indústria</SelectItem>
                    <SelectItem value="Serviços">Serviços</SelectItem>
                    <SelectItem value="Construção">Construção</SelectItem>
                    <SelectItem value="Agronegócio">Agronegócio</SelectItem>
                    <SelectItem value="Outro">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="w-full sm:w-[180px]">
                <Select value={sizeFilter} onValueChange={handleSizeChange}>
                  <SelectTrigger>
                    <Filter className="h-3.5 w-3.5 mr-1" />
                    <SelectValue placeholder="Porte" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os portes</SelectItem>
                    {COMPANY_SIZE_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ===== Content Area ===== */}
      {loading ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Carregando empresas...</CardTitle>
          </CardHeader>
          <CardContent>
            <TableSkeleton />
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent>
            <ErrorState message={error} onRetry={fetchCompanies} />
          </CardContent>
        </Card>
      ) : companies.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              hasFilters={hasFilters}
              onClearFilters={clearFilters}
              onNew={openCreateModal}
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* ===== Table (Desktop) ===== */}
          <Card className="hidden md:block">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border/50 bg-muted/30">
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                        Nome
                      </th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                        Domínio
                      </th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                        Setor
                      </th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                        Porte
                      </th>
                      <th className="text-center text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                        Contatos
                      </th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                        Cidade
                      </th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                        Criado em
                      </th>
                      <th className="text-right text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                        Ações
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {companies.map((company) => (
                      <tr
                        key={company.id}
                        className="border-b border-border/30 hover:bg-muted/20 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                              <Building2 className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-sm font-medium">{company.name}</p>
                              {company.email && (
                                <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                                  {company.email}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {company.domain ? (
                            <div className="flex items-center gap-1.5">
                              <Globe className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              <span className="text-sm">{company.domain}</span>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground/50">--</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {company.industry ? (
                            <span className="text-sm">{company.industry}</span>
                          ) : (
                            <span className="text-sm text-muted-foreground/50">--</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {company.size ? (
                            <Badge variant={SIZE_VARIANTS[company.size]}>
                              {SIZE_LABELS[company.size]}
                            </Badge>
                          ) : (
                            <span className="text-sm text-muted-foreground/50">--</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="text-sm font-medium">
                              {company._count.contacts}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {company.city ? (
                            <div className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              <span className="text-sm">
                                {company.city}
                                {company.state ? `, ${company.state}` : ""}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground/50">--</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-muted-foreground">
                            {formatDateTime(company.createdAt)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditModal(company)}
                              title="Editar"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openDeleteModal(company)}
                              title="Excluir"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* ===== Cards (Mobile) ===== */}
          <div className="md:hidden space-y-3">
            {companies.map((company) => (
              <Card key={company.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{company.name}</p>
                        {company.email && (
                          <p className="text-xs text-muted-foreground">{company.email}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEditModal(company)}
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => openDeleteModal(company)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {company.industry && (
                      <div>
                        <span className="text-muted-foreground">Setor:</span>{" "}
                        <span>{company.industry}</span>
                      </div>
                    )}
                    {company.size && (
                      <div>
                        <span className="text-muted-foreground">Porte:</span>{" "}
                        <Badge variant={SIZE_VARIANTS[company.size]} className="text-[10px] px-1.5 py-0">
                          {SIZE_LABELS[company.size]}
                        </Badge>
                      </div>
                    )}
                    {company.city && (
                      <div>
                        <span className="text-muted-foreground">Cidade:</span>{" "}
                        <span>
                          {company.city}
                          {company.state ? `, ${company.state}` : ""}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="text-muted-foreground">Contatos:</span>{" "}
                      <span>{company._count.contacts}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* ===== Pagination ===== */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between py-2">
              <p className="text-sm text-muted-foreground">
                Mostrando {(currentPage - 1) * LIMIT + 1} a{" "}
                {Math.min(currentPage * LIMIT, pagination.total)} de{" "}
                {pagination.total} empresas
              </p>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>

                {generatePaginationRange(currentPage, pagination.totalPages).map(
                  (page, index) =>
                    page === "..." ? (
                      <span key={`ellipsis-${index}`} className="px-2 text-muted-foreground">
                        ...
                      </span>
                    ) : (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        size="icon"
                        className="h-9 w-9"
                        onClick={() => goToPage(page as number)}
                      >
                        {page}
                      </Button>
                    )
                )}

                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage >= pagination.totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ===== Create / Edit Modal ===== */}
      <Dialog
        open={formModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setFormModalOpen(false);
            resetForm();
          }
        }}
      >
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>
              {editingCompany ? "Editar Empresa" : "Nova Empresa"}
            </DialogTitle>
            <DialogDescription>
              {editingCompany
                ? `Editando "${editingCompany.name}". Altere os dados abaixo.`
                : "Preencha os dados da nova empresa abaixo."}
            </DialogDescription>
          </DialogHeader>

          <CompanyForm
            formData={formData}
            onChange={setFormData}
            errors={formErrors}
          />

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setFormModalOpen(false);
                resetForm();
              }}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingCompany ? "Salvar alterações" : "Criar empresa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Delete Confirmation Modal ===== */}
      <AlertDialog
        open={deleteModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteModalOpen(false);
            setDeletingCompany(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir empresa</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir{" "}
              <strong>{deletingCompany?.name}</strong>? Esta ação não pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {deleting ? "Excluindo..." : "Sim, excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ============================================================================
// Pagination Range Helper
// ============================================================================

function generatePaginationRange(
  current: number,
  total: number
): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: (number | "...")[] = [];

  if (current <= 4) {
    pages.push(1, 2, 3, 4, 5, "...", total);
  } else if (current >= total - 3) {
    pages.push(1, "...", total - 4, total - 3, total - 2, total - 1, total);
  } else {
    pages.push(
      1,
      "...",
      current - 1,
      current,
      current + 1,
      "...",
      total
    );
  }

  return pages;
}
