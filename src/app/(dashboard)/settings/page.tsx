"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  User,
  Settings,
  Users,
  GitBranch,
  Loader2,
  AlertTriangle,
  RotateCcw,
  Plus,
  Trash2,
  Edit,
  MoreHorizontal,
  Sun,
  Moon,
  Monitor,
  Bell,
  BellRing,
  BellOff,
  Mail,
  MessageSquare,
  Shield,
  Check,
  X,
  Camera,
  Save,
  ChevronDown,
  Palette,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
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
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn, getInitials } from "@/lib/utils";
import { useThemeCustom, themeColorOptions } from "@/hooks/use-theme-custom";
import { User as UserType, Pipeline, PipelineStage } from "@/types";

// ─── Types ─────────────────────────────────────────────────────────────────

interface ProfileFormData {
  name: string;
  email: string;
  phone: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface TeamUser extends Pick<UserType, "id" | "name" | "email" | "avatar" | "role" | "phone" | "isActive" | "createdAt"> {
  _count?: {
    contacts: number;
    leads: number;
    deals: number;
    tasks: number;
  };
}

interface PipelineWithStages extends Pipeline {
  stages?: PipelineStage[];
  _count?: { stages: number };
}

// ─── Constants ─────────────────────────────────────────────────────────────

const ROLE_OPTIONS = [
  { value: "ADMIN", label: "Administrador", color: "text-red-600" },
  { value: "MANAGER", label: "Gerente", color: "text-blue-600" },
  { value: "USER", label: "Usuário", color: "text-muted-foreground" },
] as const;

const ROLE_BADGE: Record<string, "default" | "destructive" | "secondary"> = {
  ADMIN: "destructive",
  MANAGER: "default",
  USER: "secondary",
};

const THEME_OPTIONS = [
  { value: "light", label: "Claro", icon: <Sun className="h-4 w-4" /> },
  { value: "dark", label: "Escuro", icon: <Moon className="h-4 w-4" /> },
  { value: "system", label: "Sistema", icon: <Monitor className="h-4 w-4" /> },
] as const;

// ─── Skeleton ──────────────────────────────────────────────────────────────

function ProfileSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="flex items-center gap-4">
        <div className="h-20 w-20 rounded-full bg-muted" />
        <div className="space-y-2">
          <div className="h-5 w-40 rounded bg-muted" />
          <div className="h-4 w-60 rounded bg-muted" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-10 rounded bg-muted" />
        <div className="h-10 rounded bg-muted" />
        <div className="h-10 rounded bg-muted" />
      </div>
    </div>
  );
}

function TeamSkeleton() {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-lg border p-4">
          <div className="h-10 w-10 rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-40 rounded bg-muted" />
            <div className="h-3 w-56 rounded bg-muted" />
          </div>
          <div className="h-6 w-24 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

function PipelineSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="rounded-lg border p-6">
          <div className="h-5 w-48 rounded bg-muted mb-3" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, j) => (
              <div key={j} className="h-8 w-24 rounded bg-muted" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Error State ──────────────────────────────────────────────────────────

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-8 w-8 text-destructive" />
      </div>
      <h3 className="mb-1 text-base font-semibold">Erro ao carregar</h3>
      <p className="mb-4 max-w-md text-sm text-muted-foreground">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        <RotateCcw className="mr-2 h-4 w-4" />
        Tentar novamente
      </Button>
    </div>
  );
}

// ─── Main Page Component ──────────────────────────────────────────────────

export default function SettingsPage() {
  const { data: session, update: updateSession } = useSession();
  const { theme, setTheme } = useTheme();
  const { themeColor, setThemeColor } = useThemeCustom();

  // ── Profile state ──
  const [profile, setProfile] = useState<ProfileFormData>({
    name: "",
    email: "",
    phone: "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);

  // ── Preferences state ──
  const [notifications, setNotifications] = useState({
    email: true,
    push: true,
    messages: true,
    marketing: false,
  });

  // ── Team state ──
  const [teamUsers, setTeamUsers] = useState<TeamUser[]>([]);
  const [teamLoading, setTeamLoading] = useState(true);
  const [teamError, setTeamError] = useState<string | null>(null);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({ name: "", email: "", password: "", role: "USER" });
  const [inviteSaving, setInviteSaving] = useState(false);
  const [editingRole, setEditingRole] = useState<{ userId: string; role: string } | null>(null);

  // ── Pipeline state ──
  const [pipelines, setPipelines] = useState<PipelineWithStages[]>([]);
  const [pipelineLoading, setPipelineLoading] = useState(true);
  const [pipelineError, setPipelineError] = useState<string | null>(null);
  const [pipelineModalOpen, setPipelineModalOpen] = useState(false);
  const [editingPipeline, setEditingPipeline] = useState<PipelineWithStages | null>(null);
  const [pipelineForm, setPipelineForm] = useState({ name: "", description: "", isDefault: false });
  const [pipelineSaving, setPipelineSaving] = useState(false);
  const [stageForm, setStageForm] = useState<{ name: string; color: string; order: number; probability: number }>({
    name: "", color: "#3B82F6", order: 0, probability: 50,
  });
  const [pipelineStages, setPipelineStages] = useState<{ name: string; color: string; order: number; probability: number }[]>([]);
  const [deletePipelineTarget, setDeletePipelineTarget] = useState<PipelineWithStages | null>(null);
  const [pipelineDeleting, setPipelineDeleting] = useState(false);

  const isAdmin = session?.user?.role === "ADMIN";
  const isManager = session?.user?.role === "MANAGER";

  // ── Fetch profile ──
  const fetchProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError(null);

    try {
      const res = await fetch("/api/auth/session");
      if (!res.ok) throw new Error("Erro ao carregar perfil");

      const data = await res.json();
      setProfile((prev) => ({
        ...prev,
        name: data.name || "",
        email: data.email || "",
        phone: data.phone || "",
      }));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      setProfileError(message);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // ── Fetch team users ──
  const fetchTeam = useCallback(async () => {
    setTeamLoading(true);
    setTeamError(null);

    try {
      const res = await fetch("/api/users?limit=100&sortBy=name&sortOrder=asc");
      if (!res.ok) throw new Error("Erro ao carregar equipe");

      const json = await res.json();
      setTeamUsers(json.data || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      setTeamError(message);
    } finally {
      setTeamLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin || isManager) {
      fetchTeam();
    }
  }, [isAdmin, isManager, fetchTeam]);

  // ── Fetch pipelines ──
  const fetchPipelines = useCallback(async () => {
    setPipelineLoading(true);
    setPipelineError(null);

    try {
      const res = await fetch("/api/pipelines");
      if (!res.ok) throw new Error("Erro ao carregar pipelines");

      const json = await res.json();
      setPipelines(json.data || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      setPipelineError(message);
    } finally {
      setPipelineLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      fetchPipelines();
    }
  }, [isAdmin, fetchPipelines]);

  // ── Save profile ──
  const handleSaveProfile = async () => {
    if (profile.newPassword && profile.newPassword !== profile.confirmPassword) {
      toast.error("As senhas não conferem");
      return;
    }

    setProfileSaving(true);
    try {
      const body: Record<string, string> = {
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
      };

      if (profile.newPassword) {
        body.currentPassword = profile.currentPassword;
        body.newPassword = profile.newPassword;
      }

      const res = await fetch("/api/auth/session", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao salvar perfil");
      }

      toast.success("Perfil atualizado com sucesso");
      setProfile((prev) => ({
        ...prev,
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      }));

      // Update session
      await updateSession();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      toast.error(message);
    } finally {
      setProfileSaving(false);
    }
  };

  // ── Invite user ──
  const handleInviteUser = async () => {
    if (!inviteForm.name || !inviteForm.email || !inviteForm.password) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    setInviteSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inviteForm),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao convidar usuário");
      }

      toast.success("Usuário adicionado com sucesso");
      setInviteModalOpen(false);
      setInviteForm({ name: "", email: "", password: "", role: "USER" });
      fetchTeam();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      toast.error(message);
    } finally {
      setInviteSaving(false);
    }
  };

  // ── Update user role ──
  const handleUpdateRole = async (userId: string, role: string) => {
    try {
      // Use the internal update through a PUT to users endpoint
      const res = await fetch(`/api/users`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: userId, role }),
      });

      if (!res.ok) {
        throw new Error("Erro ao atualizar papel");
      }

      toast.success("Papel atualizado");
      setEditingRole(null);
      fetchTeam();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      toast.error(message);
    }
  };

  // ── Pipeline operations ──
  const openCreatePipeline = () => {
    setEditingPipeline(null);
    setPipelineForm({ name: "", description: "", isDefault: false });
    setPipelineStages([]);
    setStageForm({ name: "", color: "#3B82F6", order: 0, probability: 50 });
    setPipelineModalOpen(true);
  };

  const openEditPipeline = (pipeline: PipelineWithStages) => {
    setEditingPipeline(pipeline);
    setPipelineForm({
      name: pipeline.name,
      description: pipeline.description || "",
      isDefault: pipeline.isDefault,
    });
    setPipelineStages(
      (pipeline.stages || []).map((s) => ({
        name: s.name,
        color: s.color,
        order: s.order,
        probability: s.probability,
      }))
    );
    setPipelineModalOpen(true);
  };

  const addStage = () => {
    if (!stageForm.name.trim()) {
      toast.error("Nome do estágio é obrigatório");
      return;
    }
    setPipelineStages((prev) => [
      ...prev,
      { ...stageForm, order: prev.length },
    ]);
    setStageForm({ name: "", color: "#3B82F6", order: pipelineStages.length + 1, probability: 50 });
  };

  const removeStage = (index: number) => {
    setPipelineStages((prev) => prev.filter((_, i) => i !== index).map((s, i) => ({ ...s, order: i })));
  };

  const handleSavePipeline = async () => {
    if (!pipelineForm.name.trim()) {
      toast.error("Nome do pipeline é obrigatório");
      return;
    }

    setPipelineSaving(true);
    try {
      const body = {
        ...pipelineForm,
        stages: pipelineStages,
      };

      let res: Response;

      if (editingPipeline) {
        res = await fetch(`/api/pipelines/${editingPipeline.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } else {
        res = await fetch("/api/pipelines", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao salvar pipeline");
      }

      toast.success(
        editingPipeline ? "Pipeline atualizado" : "Pipeline criado"
      );

      setPipelineModalOpen(false);
      fetchPipelines();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      toast.error(message);
    } finally {
      setPipelineSaving(false);
    }
  };

  const handleDeletePipeline = async () => {
    if (!deletePipelineTarget) return;

    setPipelineDeleting(true);
    try {
      const res = await fetch(`/api/pipelines/${deletePipelineTarget.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao excluir pipeline");
      }

      toast.success("Pipeline excluído");
      setDeletePipelineTarget(null);
      fetchPipelines();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      toast.error(message);
    } finally {
      setPipelineDeleting(false);
    }
  };

  const STAGE_COLORS = [
    "#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6",
    "#EC4899", "#14B8A6", "#F97316", "#6366F1", "#84CC16",
  ];

  // ── Render ──
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Gerencie sua conta, preferências e configurações do sistema
        </p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList>
          <TabsTrigger value="profile" className="flex items-center gap-2">
            <User className="h-4 w-4" />
            Perfil
          </TabsTrigger>
          <TabsTrigger value="preferences" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Preferências
          </TabsTrigger>
          {(isAdmin || isManager) && (
            <TabsTrigger value="team" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Equipe
            </TabsTrigger>
          )}
          {isAdmin && (
            <TabsTrigger value="pipeline" className="flex items-center gap-2">
              <GitBranch className="h-4 w-4" />
              Pipeline
            </TabsTrigger>
          )}
        </TabsList>

        {/* ── TAB: Perfil ── */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Informações do Perfil</CardTitle>
              <CardDescription>
                Atualize suas informações pessoais e altere sua senha
              </CardDescription>
            </CardHeader>
            <CardContent>
              {profileLoading ? (
                <ProfileSkeleton />
              ) : profileError ? (
                <ErrorState message={profileError} onRetry={fetchProfile} />
              ) : (
                <div className="space-y-8">
                  {/* Avatar section */}
                  <div className="flex items-center gap-6">
                    <div className="relative group">
                      <Avatar className="h-20 w-20">
                        {session?.user?.avatar ? (
                          <AvatarImage src={session.user.avatar} alt={profile.name} />
                        ) : null}
                        <AvatarFallback className="text-lg">
                          {getInitials(profile.name || session?.user?.name || "U")}
                        </AvatarFallback>
                      </Avatar>
                      <button
                        className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => toast.info("Upload de avatar será implementado em breve")}
                      >
                        <Camera className="h-5 w-5 text-white" />
                      </button>
                    </div>
                    <div>
                      <p className="text-lg font-medium">{profile.name || session?.user?.name}</p>
                      <p className="text-sm text-muted-foreground">{profile.email || session?.user?.email}</p>
                      <Badge variant={ROLE_BADGE[session?.user?.role || "USER"]} className="mt-1">
                        {session?.user?.role === "ADMIN" ? "Administrador" : session?.user?.role === "MANAGER" ? "Gerente" : "Usuário"}
                      </Badge>
                    </div>
                  </div>

                  <Separator />

                  {/* Profile form */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="name">Nome</Label>
                      <Input
                        id="name"
                        value={profile.name}
                        onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={profile.email}
                        onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="phone">Telefone</Label>
                      <Input
                        id="phone"
                        value={profile.phone}
                        onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                      />
                    </div>
                  </div>

                  <Separator />

                  {/* Password change */}
                  <div>
                    <h3 className="mb-4 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                      Alterar Senha
                    </h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="currentPassword">Senha Atual</Label>
                        <Input
                          id="currentPassword"
                          type="password"
                          value={profile.currentPassword}
                          onChange={(e) => setProfile((p) => ({ ...p, currentPassword: e.target.value }))}
                          placeholder="Deixe em branco para manter"
                        />
                      </div>
                      <div>
                        <Label htmlFor="newPassword">Nova Senha</Label>
                        <Input
                          id="newPassword"
                          type="password"
                          value={profile.newPassword}
                          onChange={(e) => setProfile((p) => ({ ...p, newPassword: e.target.value }))}
                          placeholder="Mínimo 6 caracteres"
                        />
                      </div>
                      <div>
                        <Label htmlFor="confirmPassword">Confirmar Nova Senha</Label>
                        <Input
                          id="confirmPassword"
                          type="password"
                          value={profile.confirmPassword}
                          onChange={(e) => setProfile((p) => ({ ...p, confirmPassword: e.target.value }))}
                          placeholder="Repita a nova senha"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button onClick={handleSaveProfile} disabled={profileSaving}>
                      {profileSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      <Save className="mr-2 h-4 w-4" />
                      Salvar Alterações
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── TAB: Preferências ── */}
        <TabsContent value="preferences">
          <div className="grid gap-6">
            {/* Theme */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="h-5 w-5" />
                  Tema
                </CardTitle>
                <CardDescription>
                  Escolha o tema da interface
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  {THEME_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setTheme(opt.value)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border-2 px-4 py-3 text-sm font-medium transition-all",
                        theme === opt.value
                          ? "border-primary bg-primary/5"
                          : "border-transparent bg-muted hover:bg-accent"
                      )}
                    >
                      {opt.icon}
                      {opt.label}
                      {theme === opt.value && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Theme Color */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="h-5 w-5" />
                  Cor do Tema
                </CardTitle>
                <CardDescription>
                  Escolha a cor primária do sistema
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  {themeColorOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setThemeColor(opt.value)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border-2 px-4 py-3 text-sm font-medium transition-all",
                        themeColor === opt.value
                          ? "border-primary"
                          : "border-transparent bg-muted hover:bg-accent"
                      )}
                    >
                      <div className={`h-5 w-5 rounded-full ${opt.class}`} />
                      {opt.label}
                      {themeColor === opt.value && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Language */}
            <Card>
              <CardHeader>
                <CardTitle>Idioma</CardTitle>
                <CardDescription>Idioma da interface</CardDescription>
              </CardHeader>
              <CardContent>
                <Select value="pt-BR" disabled>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pt-BR">Português (Brasil)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="mt-2 text-xs text-muted-foreground">
                  Mais idiomas serão adicionados em breve.
                </p>
              </CardContent>
            </Card>

            {/* Notifications */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BellRing className="h-5 w-5" />
                  Notificações
                </CardTitle>
                <CardDescription>
                  Configure quais notificações você deseja receber
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Notificações por Email</p>
                      <p className="text-xs text-muted-foreground">
                        Receber notificações por email
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={notifications.email}
                    onCheckedChange={(checked) =>
                      setNotifications((n) => ({ ...n, email: checked }))
                    }
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Bell className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Notificações Push</p>
                      <p className="text-xs text-muted-foreground">
                        Notificações no navegador
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={notifications.push}
                    onCheckedChange={(checked) =>
                      setNotifications((n) => ({ ...n, push: checked }))
                    }
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Mensagens do Chat</p>
                      <p className="text-xs text-muted-foreground">
                        Notificações de novas mensagens
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={notifications.messages}
                    onCheckedChange={(checked) =>
                      setNotifications((n) => ({ ...n, messages: checked }))
                    }
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <BellOff className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Comunicações de Marketing</p>
                      <p className="text-xs text-muted-foreground">
                        Novidades e atualizações do produto
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={notifications.marketing}
                    onCheckedChange={(checked) =>
                      setNotifications((n) => ({ ...n, marketing: checked }))
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── TAB: Equipe ── */}
        {(isAdmin || isManager) && (
          <TabsContent value="team">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Usuários da Equipe</CardTitle>
                    <CardDescription>
                      Gerencie membros da equipe e suas permissões
                    </CardDescription>
                  </div>
                  {isAdmin && (
                    <Button onClick={() => setInviteModalOpen(true)}>
                      <Plus className="mr-2 h-4 w-4" />
                      Convidar Usuário
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {teamLoading ? (
                  <TeamSkeleton />
                ) : teamError ? (
                  <ErrorState message={teamError} onRetry={fetchTeam} />
                ) : teamUsers.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                      <Users className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="mb-1 text-base font-semibold">Nenhum usuário</h3>
                    <p className="text-sm text-muted-foreground">
                      Convide usuários para começar a trabalhar em equipe.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {teamUsers.map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center gap-4 rounded-lg border p-4"
                      >
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="text-xs">
                            {getInitials(user.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{user.name}</p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                          {user._count && (
                            <div className="mt-1 flex gap-3 text-[10px] text-muted-foreground">
                              <span>{user._count.contacts} contatos</span>
                              <span>{user._count.leads} leads</span>
                              <span>{user._count.tasks} tarefas</span>
                            </div>
                          )}
                        </div>
                        {editingRole?.userId === user.id ? (
                          <div className="flex items-center gap-2">
                            <Select
                              value={editingRole.role}
                              onValueChange={(v) => setEditingRole({ ...editingRole, role: v })}
                            >
                              <SelectTrigger className="w-[140px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {ROLE_OPTIONS.map((opt) => (
                                  <SelectItem key={opt.value} value={opt.value}>
                                    <span className={opt.color}>{opt.label}</span>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleUpdateRole(user.id, editingRole.role)}
                            >
                              <Check className="h-4 w-4 text-green-500" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingRole(null)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Badge variant={ROLE_BADGE[user.role]}>
                              {ROLE_OPTIONS.find((o) => o.value === user.role)?.label || user.role}
                            </Badge>
                            {isAdmin && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                  setEditingRole({ userId: user.id, role: user.role })
                                }
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* ── TAB: Pipeline ── */}
        {isAdmin && (
          <TabsContent value="pipeline">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Pipelines e Estágios</CardTitle>
                    <CardDescription>
                      Gerencie os pipelines de vendas e seus estágios
                    </CardDescription>
                  </div>
                  <Button onClick={openCreatePipeline}>
                    <Plus className="mr-2 h-4 w-4" />
                    Novo Pipeline
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {pipelineLoading ? (
                  <PipelineSkeleton />
                ) : pipelineError ? (
                  <ErrorState message={pipelineError} onRetry={fetchPipelines} />
                ) : pipelines.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                      <GitBranch className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="mb-1 text-base font-semibold">Nenhum pipeline</h3>
                    <p className="text-sm text-muted-foreground">
                      Crie seu primeiro pipeline de vendas para começar.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pipelines.map((pipeline) => (
                      <div key={pipeline.id} className="rounded-lg border p-5">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-base font-semibold">{pipeline.name}</h3>
                              {pipeline.isDefault && (
                                <Badge variant="success" className="text-[10px]">
                                  Padrão
                                </Badge>
                              )}
                            </div>
                            {pipeline.description && (
                              <p className="mt-1 text-sm text-muted-foreground">
                                {pipeline.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditPipeline(pipeline)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive"
                              onClick={() => setDeletePipelineTarget(pipeline)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                          {(pipeline.stages || []).map((stage, idx) => (
                            <div
                              key={stage.id || idx}
                              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
                              style={{
                                backgroundColor: stage.color + "20",
                                color: stage.color,
                                border: `1px solid ${stage.color}40`,
                              }}
                            >
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: stage.color }}
                              />
                              {stage.name}
                              <span className="ml-1 opacity-60">
                                {stage.probability}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* ── Invite User Modal ── */}
      <Dialog open={inviteModalOpen} onOpenChange={setInviteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Convidar Usuário</DialogTitle>
            <DialogDescription>
              Adicione um novo membro à equipe
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="invite-name">Nome</Label>
              <Input
                id="invite-name"
                value={inviteForm.name}
                onChange={(e) => setInviteForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Nome completo"
              />
            </div>
            <div>
              <Label htmlFor="invite-email">Email</Label>
              <Input
                id="invite-email"
                type="email"
                value={inviteForm.email}
                onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="email@exemplo.com"
              />
            </div>
            <div>
              <Label htmlFor="invite-password">Senha</Label>
              <Input
                id="invite-password"
                type="password"
                value={inviteForm.password}
                onChange={(e) => setInviteForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="Senha temporária"
              />
            </div>
            <div>
              <Label htmlFor="invite-role">Papel</Label>
              <Select
                value={inviteForm.role}
                onValueChange={(v) => setInviteForm((f) => ({ ...f, role: v }))}
              >
                <SelectTrigger id="invite-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      <span className={opt.color}>{opt.label}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleInviteUser} disabled={inviteSaving}>
              {inviteSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Convidar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Pipeline Modal ── */}
      <Dialog open={pipelineModalOpen} onOpenChange={setPipelineModalOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPipeline ? "Editar Pipeline" : "Novo Pipeline"}
            </DialogTitle>
            <DialogDescription>
              Configure o pipeline e seus estágios
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            {/* Pipeline info */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="pipeline-name">Nome do Pipeline</Label>
                <Input
                  id="pipeline-name"
                  value={pipelineForm.name}
                  onChange={(e) =>
                    setPipelineForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="Ex: Funil de Vendas"
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="pipeline-desc">Descrição</Label>
                <Input
                  id="pipeline-desc"
                  value={pipelineForm.description}
                  onChange={(e) =>
                    setPipelineForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Descrição opcional"
                />
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  id="pipeline-default"
                  checked={pipelineForm.isDefault}
                  onCheckedChange={(v) =>
                    setPipelineForm((f) => ({ ...f, isDefault: v }))
                  }
                />
                <Label htmlFor="pipeline-default">Pipeline padrão</Label>
              </div>
            </div>

            <Separator />

            {/* Stages */}
            <div>
              <h3 className="mb-3 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Estágios
              </h3>

              {/* Add stage form */}
              <div className="mb-4 grid gap-3 sm:grid-cols-5">
                <div className="sm:col-span-2">
                  <Label htmlFor="stage-name" className="text-xs">Nome</Label>
                  <Input
                    id="stage-name"
                    value={stageForm.name}
                    onChange={(e) =>
                      setStageForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="Ex: Proposta"
                    className="h-9"
                  />
                </div>
                <div>
                  <Label htmlFor="stage-probability" className="text-xs">Prob.</Label>
                  <Input
                    id="stage-probability"
                    type="number"
                    min={0}
                    max={100}
                    value={stageForm.probability}
                    onChange={(e) =>
                      setStageForm((f) => ({ ...f, probability: Number(e.target.value) }))
                    }
                    className="h-9"
                  />
                </div>
                <div>
                  <Label className="text-xs">Cor</Label>
                  <div className="flex gap-1 pt-1">
                    {STAGE_COLORS.slice(0, 5).map((color) => (
                      <button
                        key={color}
                        onClick={() => setStageForm((f) => ({ ...f, color }))}
                        className={cn(
                          "h-6 w-6 rounded-full border-2 transition-all",
                          stageForm.color === color
                            ? "border-foreground scale-110"
                            : "border-transparent"
                        )}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-end">
                  <Button
                    size="sm"
                    onClick={addStage}
                    className="h-9 w-full"
                    disabled={!stageForm.name.trim()}
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    Add
                  </Button>
                </div>
              </div>

              {/* Stage list */}
              {pipelineStages.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhum estágio adicionado. Adicione pelo menos um estágio.
                </p>
              ) : (
                <div className="space-y-2">
                  {pipelineStages.map((stage, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 rounded-lg border p-3"
                    >
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: stage.color }}
                      />
                      <span className="flex-1 text-sm font-medium">
                        {stage.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {stage.probability}%
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => removeStage(idx)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t pt-4">
              <Button variant="outline" onClick={() => setPipelineModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSavePipeline} disabled={pipelineSaving || pipelineStages.length === 0}>
                {pipelineSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingPipeline ? "Atualizar" : "Criar"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Delete Pipeline Confirmation ── */}
      <AlertDialog
        open={!!deletePipelineTarget}
        onOpenChange={(open) => {
          if (!open) setDeletePipelineTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Pipeline</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o pipeline{" "}
              <strong>{deletePipelineTarget?.name}</strong>? Esta ação não pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pipelineDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDeletePipeline();
              }}
              disabled={pipelineDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {pipelineDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
