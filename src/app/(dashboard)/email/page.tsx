"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  Mail,
  MailOpen,
  Send,
  FileText,
  Trash2,
  Loader2,
  AlertTriangle,
  RotateCcw,
  Plus,
  Inbox,
  CheckCircle2,
  XCircle,
  Clock,
  Reply,
  User,
  Search,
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn, formatDateTime, getInitials, truncateText } from "@/lib/utils";
import { EmailMessage, Contact } from "@/types";

// ─── Types ─────────────────────────────────────────────────────────────────

type EmailWithContact = Omit<EmailMessage, "contact"> & {
  contact?: Pick<Contact, "id" | "name" | "email"> | null;
};

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

type FilterType = "all" | "unread" | "sent" | "drafts";

// ─── Constants ─────────────────────────────────────────────────────────────

const FILTER_OPTIONS: { value: FilterType; label: string; icon: React.ReactNode }[] = [
  { value: "all", label: "Todos", icon: <Inbox className="h-4 w-4" /> },
  { value: "unread", label: "Não Lidos", icon: <Mail className="h-4 w-4" /> },
  { value: "sent", label: "Enviados", icon: <Send className="h-4 w-4" /> },
  { value: "drafts", label: "Rascunhos", icon: <FileText className="h-4 w-4" /> },
];

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "Rascunho",
  SENT: "Enviado",
  DELIVERED: "Entregue",
  READ: "Lido",
  FAILED: "Falhou",
};

const STATUS_BADGE: Record<string, "secondary" | "default" | "success" | "destructive" | "warning" | "outline"> = {
  DRAFT: "secondary",
  SENT: "default",
  DELIVERED: "success",
  READ: "success",
  FAILED: "destructive",
};

// ─── Skeleton Components ──────────────────────────────────────────────────

function EmailListSkeleton() {
  return (
    <div className="space-y-2 animate-pulse">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-start gap-3 rounded-lg border p-3">
          <div className="h-8 w-8 rounded-full bg-muted shrink-0" />
          <div className="flex-1 space-y-2 min-w-0">
            <div className="h-4 w-32 rounded bg-muted" />
            <div className="h-3 w-full rounded bg-muted" />
            <div className="h-3 w-24 rounded bg-muted" />
          </div>
          <div className="h-3 w-12 rounded bg-muted shrink-0" />
        </div>
      ))}
    </div>
  );
}

function EmailPreviewSkeleton() {
  return (
    <div className="animate-pulse space-y-4 p-6">
      <div className="h-6 w-3/4 rounded bg-muted" />
      <div className="h-4 w-1/2 rounded bg-muted" />
      <Separator />
      <div className="space-y-3">
        <div className="h-3 w-full rounded bg-muted" />
        <div className="h-3 w-full rounded bg-muted" />
        <div className="h-3 w-3/4 rounded bg-muted" />
        <div className="h-3 w-full rounded bg-muted" />
        <div className="h-3 w-5/6 rounded bg-muted" />
      </div>
    </div>
  );
}

// ─── Empty States ─────────────────────────────────────────────────────────

function EmailListEmpty({ filter }: { filter: FilterType }) {
  const messages: Record<FilterType, { title: string; desc: string }> = {
    all: { title: "Nenhum email encontrado", desc: "Nenhum email cadastrado no sistema." },
    unread: { title: "Nenhum email não lido", desc: "Você leu todos os emails." },
    sent: { title: "Nenhum email enviado", desc: "Você ainda não enviou nenhum email." },
    drafts: { title: "Nenhum rascunho", desc: "Você não tem rascunhos salvos." },
  };

  const msg = messages[filter];

  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <Mail className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="mb-1 text-base font-semibold">{msg.title}</h3>
      <p className="text-sm text-muted-foreground">{msg.desc}</p>
    </div>
  );
}

function NoEmailSelected() {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
        <MailOpen className="h-10 w-10 text-muted-foreground" />
      </div>
      <h3 className="mb-1 text-lg font-semibold">Selecione um email</h3>
      <p className="max-w-xs text-sm text-muted-foreground">
        Escolha um email na lista ao lado para visualizar seu conteúdo.
      </p>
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
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-10 w-10 text-destructive" />
      </div>
      <h3 className="mb-2 text-lg font-semibold">Erro ao carregar emails</h3>
      <p className="mb-6 max-w-md text-sm text-muted-foreground">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        <RotateCcw className="mr-2 h-4 w-4" />
        Tentar novamente
      </Button>
    </div>
  );
}

// ─── Main Page Component ──────────────────────────────────────────────────

export default function EmailPage() {
  const { data: session } = useSession();

  // Data state
  const [emails, setEmails] = useState<EmailWithContact[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter state
  const [filter, setFilter] = useState<FilterType>("all");

  // Selected email
  const [selectedEmail, setSelectedEmail] = useState<EmailWithContact | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Compose modal
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [composeTo, setComposeTo] = useState("");
  const [composeContactId, setComposeContactId] = useState("");
  const [sending, setSending] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);

  // Status filter for API
  const statusMap: Record<FilterType, string> = {
    all: "all",
    unread: "SENT",
    sent: "SENT",
    drafts: "DRAFT",
  };

  // ── Fetch emails ──
  const fetchEmails = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.set("status", statusMap[filter]);
      params.set("page", String(pagination.page));
      params.set("limit", String(pagination.limit));
      params.set("sortBy", "createdAt");
      params.set("sortOrder", "desc");

      const res = await fetch(`/api/emails?${params.toString()}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao buscar emails");
      }

      const json = await res.json();
      setEmails(json.data || []);
      setPagination(json.pagination || pagination);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      setError(message);
      setEmails([]);
    } finally {
      setLoading(false);
    }
  }, [filter, pagination.page, pagination.limit]);

  useEffect(() => {
    fetchEmails();
  }, [fetchEmails]);

  // Reset page on filter change
  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
    setSelectedEmail(null);
  }, [filter]);

  // ── Fetch contacts for compose ──
  useEffect(() => {
    if (composeOpen && contacts.length === 0) {
      fetch("/api/contacts?limit=100&sortBy=name&sortOrder=asc")
        .then((res) => res.ok ? res.json() : { data: [] })
        .then((json) => setContacts(json.data || []))
        .catch(() => {});
    }
  }, [composeOpen, contacts.length]);

  // ── Select email and mark as read ──
  const handleSelectEmail = async (email: EmailWithContact) => {
    setSelectedEmail(email);
    setPreviewLoading(true);

    try {
      const res = await fetch(`/api/emails/${email.id}`);
      if (res.ok) {
        const updated = await res.json();
        setSelectedEmail(updated);

        // Update list to reflect read status
        setEmails((prev) =>
          prev.map((e) =>
            e.id === email.id ? { ...e, status: updated.status, readAt: updated.readAt } : e
          )
        );
      }
    } catch {
      // Keep local data
    } finally {
      setPreviewLoading(false);
    }
  };

  // ── Send / Save draft ──
  const handleSendEmail = async (sendAsDraft: boolean) => {
    if (!session?.user?.id) {
      toast.error("Você precisa estar logado");
      return;
    }

    if (!composeSubject.trim()) {
      toast.error("O assunto é obrigatório");
      return;
    }

    if (!composeBody.trim()) {
      toast.error("O corpo do email é obrigatório");
      return;
    }

    if (!sendAsDraft && !composeTo) {
      toast.error("Selecione um destinatário");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: composeSubject,
          body: composeBody,
          from: session.user.email || "sistema@crm.com",
          to: sendAsDraft ? "draft@local" : composeTo,
          status: sendAsDraft ? "DRAFT" : "SENT",
          contactId: composeContactId || null,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao enviar email");
      }

      toast.success(sendAsDraft ? "Rascunho salvo" : "Email enviado com sucesso");

      setComposeOpen(false);
      resetComposeForm();

      if (!sendAsDraft || filter === "drafts" || filter === "all") {
        fetchEmails();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      toast.error(message);
    } finally {
      setSending(false);
    }
  };

  const resetComposeForm = () => {
    setComposeSubject("");
    setComposeBody("");
    setComposeTo("");
    setComposeContactId("");
  };

  // ── Delete email ──
  const handleDeleteEmail = async (emailId: string) => {
    try {
      const res = await fetch(`/api/emails/${emailId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao excluir email");
      }

      toast.success("Email excluído");
      if (selectedEmail?.id === emailId) setSelectedEmail(null);
      fetchEmails();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      toast.error(message);
    }
  };

  // ── Filter helpers ──
  const isUnread = (email: EmailWithContact) =>
    email.status === "SENT" || email.status === "DELIVERED";

  // ── Render ──
  return (
    <div className="flex flex-col gap-4 h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Email</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gerencie seus emails e comunicações
          </p>
        </div>
        <Button onClick={() => setComposeOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Email
        </Button>
      </div>

      {/* Main content: 3-column layout */}
      <div className="flex flex-1 gap-4 overflow-hidden">
        {/* Column 1: Filters + Email List */}
        <div className="flex w-96 shrink-0 flex-col overflow-hidden rounded-lg border bg-card">
          {/* Filter tabs */}
          <div className="flex border-b">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setFilter(opt.value)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 border-b-2 px-2 py-3 text-xs font-medium transition-colors",
                  filter === opt.value
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.icon}
                {opt.label}
              </button>
            ))}
          </div>

          {/* Email list */}
          <ScrollArea className="flex-1">
            <div className="p-2">
              {loading ? (
                <EmailListSkeleton />
              ) : error ? (
                <ErrorState message={error} onRetry={fetchEmails} />
              ) : emails.length === 0 ? (
                <EmailListEmpty filter={filter} />
              ) : (
                <div className="space-y-1">
                  {emails.map((email) => (
                    <button
                      key={email.id}
                      onClick={() => handleSelectEmail(email)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-accent",
                        selectedEmail?.id === email.id && "bg-accent border-primary/30",
                        isUnread(email) && "border-l-2 border-l-primary"
                      )}
                    >
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback className="text-xs">
                          {email.contact?.name
                            ? getInitials(email.contact.name)
                            : getInitials(email.from)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "text-sm truncate",
                              isUnread(email) && "font-semibold"
                            )}
                          >
                            {email.contact?.name || email.from}
                          </span>
                          <span className="text-xs text-muted-foreground shrink-0">
                            {formatDateTime(email.createdAt)}
                          </span>
                        </div>
                        <p
                          className={cn(
                            "text-sm truncate",
                            isUnread(email) ? "font-medium" : "text-muted-foreground"
                          )}
                        >
                          {email.subject}
                        </p>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {truncateText(email.body.replace(/<[^>]*>/g, ""), 80)}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <Badge variant={STATUS_BADGE[email.status] || "outline"} className="text-[10px] px-1.5 py-0">
                            {STATUS_LABEL[email.status] || email.status}
                          </Badge>
                          {isUnread(email) && (
                            <span className="flex h-2 w-2 rounded-full bg-primary" />
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Pagination info */}
          {!loading && !error && emails.length > 0 && (
            <div className="border-t p-2 text-center text-xs text-muted-foreground">
              {pagination.total} email{pagination.total !== 1 ? "s" : ""}
            </div>
          )}
        </div>

        {/* Column 2/3: Email Preview */}
        <div className="flex flex-1 flex-col overflow-hidden rounded-lg border bg-card">
          {previewLoading ? (
            <EmailPreviewSkeleton />
          ) : selectedEmail ? (
            <ScrollArea className="flex-1">
              <div className="p-6">
                {/* Subject */}
                <div className="flex items-start justify-between gap-4">
                  <h2 className="text-xl font-semibold">{selectedEmail.subject}</h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteEmail(selectedEmail.id)}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback>
                      {selectedEmail.contact?.name
                        ? getInitials(selectedEmail.contact.name)
                        : getInitials(selectedEmail.from)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="text-sm font-medium">
                      {selectedEmail.contact?.name || selectedEmail.from}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedEmail.status === "SENT" || selectedEmail.status === "DRAFT"
                        ? `Para: ${selectedEmail.to}`
                        : `De: ${selectedEmail.from}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(selectedEmail.createdAt)}
                    </p>
                    <Badge
                      variant={STATUS_BADGE[selectedEmail.status] || "outline"}
                      className="mt-1 text-[10px]"
                    >
                      {STATUS_LABEL[selectedEmail.status] || selectedEmail.status}
                    </Badge>
                  </div>
                </div>

                <Separator className="my-6" />

                {/* Email body */}
                <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
                  {selectedEmail.body}
                </div>

                {/* Contact info if available */}
                {selectedEmail.contact && (
                  <>
                    <Separator className="my-6" />
                    <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-4">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>
                          {getInitials(selectedEmail.contact.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">{selectedEmail.contact.name}</p>
                        <p className="text-xs text-muted-foreground">{selectedEmail.contact.email}</p>
                      </div>
                      <Button variant="outline" size="sm" className="ml-auto">
                        <Reply className="mr-1 h-3 w-3" />
                        Responder
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </ScrollArea>
          ) : (
            <NoEmailSelected />
          )}
        </div>
      </div>

      {/* ── Compose Modal ── */}
      <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Novo Email</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="to">Destinatário</Label>
              <Select value={composeTo} onValueChange={(v) => {
                setComposeTo(v);
                const contact = contacts.find((c) => c.email === v);
                setComposeContactId(contact?.id || "");
              }}>
                <SelectTrigger id="to" className="w-full">
                  <SelectValue placeholder="Selecione um contato..." />
                </SelectTrigger>
                <SelectContent>
                  {contacts.length === 0 ? (
                    <SelectItem value="" disabled>Nenhum contato disponível</SelectItem>
                  ) : (
                    contacts.map((contact) => (
                      <SelectItem key={contact.id} value={contact.email || ""}>
                        <span className="flex items-center gap-2">
                          <User className="h-3.5 w-3.5" />
                          {contact.name} {contact.email ? `(${contact.email})` : ""}
                        </span>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="subject">Assunto</Label>
              <Input
                id="subject"
                value={composeSubject}
                onChange={(e) => setComposeSubject(e.target.value)}
                placeholder="Assunto do email..."
              />
            </div>

            <div>
              <Label htmlFor="body">Corpo</Label>
              <Textarea
                id="body"
                value={composeBody}
                onChange={(e) => setComposeBody(e.target.value)}
                rows={12}
                placeholder="Digite sua mensagem..."
                className="font-mono text-sm"
              />
            </div>

            <div className="flex items-center justify-between border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setComposeOpen(false);
                  resetComposeForm();
                }}
              >
                Cancelar
              </Button>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={sending}
                  onClick={() => handleSendEmail(true)}
                >
                  {sending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <FileText className="mr-2 h-4 w-4" />
                  )}
                  Salvar Rascunho
                </Button>
                <Button
                  type="button"
                  disabled={sending}
                  onClick={() => handleSendEmail(false)}
                >
                  {sending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-2 h-4 w-4" />
                  )}
                  Enviar
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
