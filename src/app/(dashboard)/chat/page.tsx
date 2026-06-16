"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  Send,
  Loader2,
  AlertTriangle,
  RotateCcw,
  MessageSquare,
  Search,
  CheckCheck,
  Check,
  Clock,
  User,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { cn, formatDateTime, getInitials, generateColor } from "@/lib/utils";
import { ChatMessage, User as UserType } from "@/types";

// ─── Types ─────────────────────────────────────────────────────────────────

type MessageWithSender = Omit<ChatMessage, "sender" | "receiver"> & {
  sender?: Pick<UserType, "id" | "name" | "email" | "avatar"> | null;
  receiver?: Pick<UserType, "id" | "name" | "email" | "avatar"> | null;
};

interface ChatUser extends Pick<UserType, "id" | "name" | "email" | "avatar" | "role"> {
  _count?: {
    contacts: number;
    leads: number;
    deals: number;
    tasks: number;
  };
}

interface ConversationSummary {
  user: ChatUser;
  lastMessage: MessageWithSender | null;
  unreadCount: number;
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function groupMessagesByDate(messages: MessageWithSender[]): { date: string; messages: MessageWithSender[] }[] {
  const groups: { date: string; messages: MessageWithSender[] }[] = [];
  let currentDate = "";

  for (const msg of messages) {
    const msgDate = new Date(msg.createdAt).toLocaleDateString("pt-BR");
    if (msgDate !== currentDate) {
      currentDate = msgDate;
      groups.push({ date: msgDate, messages: [msg] });
    } else {
      groups[groups.length - 1].messages.push(msg);
    }
  }

  return groups;
}

function formatMessageTime(date: Date | string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

function timeAgo(date: Date | string): string {
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "agora";
  if (minutes < 60) return `${minutes}min`;
  if (hours < 24) return `${hours}h`;
  if (days < 7) return `${days}d`;
  return formatDateTime(date);
}

// ─── Skeleton ──────────────────────────────────────────────────────────────

function ChatListSkeleton() {
  return (
    <div className="animate-pulse space-y-2 p-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-lg p-3">
          <div className="h-10 w-10 rounded-full bg-muted shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-28 rounded bg-muted" />
            <div className="h-3 w-44 rounded bg-muted" />
          </div>
          <div className="h-3 w-10 rounded bg-muted shrink-0" />
        </div>
      ))}
    </div>
  );
}

function ChatMessagesSkeleton() {
  return (
    <div className="animate-pulse space-y-4 p-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className={cn("flex", i % 2 === 0 ? "justify-start" : "justify-end")}
        >
          <div
            className={cn(
              "h-16 w-64 rounded-xl bg-muted",
              i % 2 === 0 ? "rounded-bl-sm" : "rounded-br-sm"
            )}
          />
        </div>
      ))}
    </div>
  );
}

// ─── Empty / Error States ─────────────────────────────────────────────────

function NoConversationSelected() {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-muted">
        <MessageSquare className="h-10 w-10 text-muted-foreground" />
      </div>
      <h3 className="mb-1 text-lg font-semibold">Selecione uma conversa</h3>
      <p className="max-w-xs text-sm text-muted-foreground">
        Escolha um contato na lista ao lado para iniciar uma conversa.
      </p>
    </div>
  );
}

function EmptyChatState({ userName }: { userName: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <MessageSquare className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="mb-1 text-base font-semibold">{userName}</h3>
      <p className="max-w-xs text-sm text-muted-foreground">
        Nenhuma mensagem ainda. Envie uma mensagem para iniciar a conversa.
      </p>
    </div>
  );
}

function ChatListEmpty() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <User className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="mb-1 text-base font-semibold">Nenhum usuário disponível</h3>
      <p className="max-w-xs text-sm text-muted-foreground">
        Não há outros usuários no sistema para conversar.
      </p>
    </div>
  );
}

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
      <h3 className="mb-2 text-lg font-semibold">Erro ao carregar</h3>
      <p className="mb-6 max-w-md text-sm text-muted-foreground">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        <RotateCcw className="mr-2 h-4 w-4" />
        Tentar novamente
      </Button>
    </div>
  );
}

// ─── Avatar with color helper ──────────────────────────────────────────────

function UserAvatar({ name, avatar, className }: { name: string; avatar?: string | null; className?: string }) {
  return (
    <Avatar className={cn("h-10 w-10", className)}>
      {avatar ? (
        <img src={avatar} alt={name} className="aspect-square h-full w-full" />
      ) : (
        <AvatarFallback className={cn("text-xs", generateColor(name))}>
          {getInitials(name)}
        </AvatarFallback>
      )}
    </Avatar>
  );
}

// ─── Main Page Component ──────────────────────────────────────────────────

export default function ChatPage() {
  const { data: session } = useSession();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Users (conversation list)
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);

  // Selected conversation
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const selectedUser = users.find((u) => u.id === selectedUserId);

  // Messages for selected conversation
  const [messages, setMessages] = useState<MessageWithSender[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);

  // Input
  const [inputValue, setInputValue] = useState("");
  const [sending, setSending] = useState(false);

  // Search
  const [search, setSearch] = useState("");

  // ── Fetch users (conversation contacts) ──
  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);

    try {
      const res = await fetch("/api/users?limit=100&sortBy=name&sortOrder=asc");
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao buscar usuários");
      }

      const json = await res.json();
      setUsers((json.data || []).filter((u: ChatUser) => u.id !== session?.user?.id));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      setUsersError(message);
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    if (session?.user?.id) {
      fetchUsers();
    }
  }, [session?.user?.id, fetchUsers]);

  // ── Fetch messages for selected conversation ──
  const fetchMessages = useCallback(async () => {
    if (!selectedUserId || !session?.user?.id) return;

    setMessagesLoading(true);
    setMessagesError(null);

    try {
      const params = new URLSearchParams();
      params.set("userId", session.user.id);
      params.set("contactId", selectedUserId);
      params.set("limit", "100");

      const res = await fetch(`/api/messages?${params.toString()}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao buscar mensagens");
      }

      const json = await res.json();
      setMessages(json.data || []);

      // Mark messages as read
      const unreadMessages = (json.data as MessageWithSender[]).filter(
        (m) => !m.isRead && m.receiverId === session.user.id
      );
      if (unreadMessages.length > 0) {
        // Optimistically mark as read in state
        setMessages((prev) =>
          prev.map((m) =>
            !m.isRead && m.receiverId === session.user.id ? { ...m, isRead: true } : m
          )
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      setMessagesError(message);
      setMessages([]);
    } finally {
      setMessagesLoading(false);
    }
  }, [selectedUserId, session?.user?.id]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Get unread count per user ──
  const getConversationSummary = useCallback((): ConversationSummary[] => {
    // Fetch all messages involving current user to compute summaries
    // For now we compute based on loaded messages
    const summaries: ConversationSummary[] = users.map((user) => ({
      user,
      lastMessage: null,
      unreadCount: 0,
    }));
    return summaries;
  }, [users]);

  // ── Send message ──
  const handleSendMessage = async () => {
    const content = inputValue.trim();
    if (!content || !selectedUserId || !session?.user?.id) return;

    setSending(true);
    setInputValue("");

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          senderId: session.user.id,
          receiverId: selectedUserId,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao enviar mensagem");
      }

      const newMessage: MessageWithSender = await res.json();
      setMessages((prev) => [...prev, newMessage]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      toast.error(message);
      setInputValue(content); // Restore input
    } finally {
      setSending(false);
    }
  };

  // ── Handle Enter key ──
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // ── Get last message for a user ──
  const getLastMessage = (userId: string): MessageWithSender | null => {
    // This would ideally come from a conversations endpoint
    // For now we derive from the last message exchanged
    return null;
  };

  // ── Compute unread count (using latest messages) ──
  // Simplified: we just show if there are any unread in current selection

  // ── Render ──
  const filteredUsers = users.filter(
    (u) =>
      !search ||
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-4 h-[calc(100vh-8rem)]">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Chat</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Comunicação interna entre usuários
        </p>
      </div>

      {/* Main content: 2-column layout */}
      <div className="flex flex-1 gap-4 overflow-hidden">
        {/* Column 1: Conversation list */}
        <div className="flex w-80 shrink-0 flex-col overflow-hidden rounded-lg border bg-card">
          {/* Search */}
          <div className="border-b p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar contato..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {/* User list */}
          <ScrollArea className="flex-1">
            {usersLoading ? (
              <ChatListSkeleton />
            ) : usersError ? (
              <ErrorState message={usersError} onRetry={fetchUsers} />
            ) : filteredUsers.length === 0 ? (
              <ChatListEmpty />
            ) : (
              <div className="p-2 space-y-1">
                {filteredUsers.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => setSelectedUserId(user.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-accent",
                      selectedUserId === user.id && "bg-accent"
                    )}
                  >
                    <UserAvatar name={user.name} avatar={user.avatar} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium truncate">
                          {user.name}
                        </span>
                        <span className="text-[10px] text-muted-foreground shrink-0">
                          {/* Last message time would go here */}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {user.email}
                      </p>
                    </div>
                    {/* Unread badge placeholder */}
                  </button>
                ))}
              </div>
            )}
          </ScrollArea>

          {/* User count */}
          {!usersLoading && !usersError && (
            <div className="border-t p-2 text-center text-xs text-muted-foreground">
              {filteredUsers.length} usuário{filteredUsers.length !== 1 ? "s" : ""}
            </div>
          )}
        </div>

        {/* Column 2: Chat area */}
        <div className="flex flex-1 flex-col overflow-hidden rounded-lg border bg-card">
          {selectedUserId && selectedUser ? (
            <>
              {/* Chat header */}
              <div className="flex items-center gap-3 border-b p-4">
                <UserAvatar
                  name={selectedUser.name}
                  avatar={selectedUser.avatar}
                  className="h-9 w-9"
                />
                <div className="flex-1">
                  <p className="text-sm font-medium">{selectedUser.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {selectedUser.role === "ADMIN"
                      ? "Administrador"
                      : selectedUser.role === "MANAGER"
                      ? "Gerente"
                      : "Usuário"}
                  </p>
                </div>
                <Badge variant="outline" className="text-xs">
                  {selectedUser.email}
                </Badge>
              </div>

              {/* Messages area */}
              <ScrollArea className="flex-1 bg-muted/20">
                {messagesLoading ? (
                  <ChatMessagesSkeleton />
                ) : messagesError ? (
                  <ErrorState message={messagesError} onRetry={fetchMessages} />
                ) : messages.length === 0 ? (
                  <EmptyChatState userName={selectedUser.name} />
                ) : (
                  <div className="p-4 space-y-3">
                    {groupMessagesByDate(messages).map((group) => (
                      <div key={group.date}>
                        {/* Date separator */}
                        <div className="flex justify-center mb-4">
                          <span className="rounded-full bg-muted px-3 py-1 text-[10px] text-muted-foreground">
                            {group.date === new Date().toLocaleDateString("pt-BR")
                              ? "Hoje"
                              : group.date}
                          </span>
                        </div>

                        {/* Messages */}
                        {group.messages.map((msg) => {
                          const isOwn = msg.senderId === session?.user?.id;
                          return (
                            <div
                              key={msg.id}
                              className={cn(
                                "flex mb-2",
                                isOwn ? "justify-end" : "justify-start"
                              )}
                            >
                              <div
                                className={cn(
                                  "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                                  isOwn
                                    ? "bg-primary text-primary-foreground rounded-br-sm"
                                    : "bg-muted text-foreground rounded-bl-sm"
                                )}
                              >
                                <p className="whitespace-pre-wrap break-words">
                                  {msg.content}
                                </p>
                                <div
                                  className={cn(
                                    "flex items-center gap-1 mt-1",
                                    isOwn ? "justify-end" : "justify-start"
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "text-[10px]",
                                      isOwn
                                        ? "text-primary-foreground/70"
                                        : "text-muted-foreground"
                                    )}
                                  >
                                    {formatMessageTime(msg.createdAt)}
                                  </span>
                                  {isOwn && (
                                    msg.isRead ? (
                                      <CheckCheck className="h-3 w-3 text-blue-400" />
                                    ) : (
                                      <Check className="h-3 w-3 text-primary-foreground/50" />
                                    )
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </ScrollArea>

              {/* Input area */}
              <div className="border-t p-4">
                <div className="flex items-center gap-3">
                  <div className="relative flex-1">
                    <Input
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Digite sua mensagem..."
                      disabled={sending}
                      className="pr-12 py-2 h-auto min-h-[2.5rem] resize-none"
                    />
                  </div>
                  <Button
                    size="icon"
                    onClick={handleSendMessage}
                    disabled={!inputValue.trim() || sending}
                    className="shrink-0"
                  >
                    {sending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">
                  Pressione Enter para enviar, Shift+Enter para nova linha
                </p>
              </div>
            </>
          ) : (
            <NoConversationSelected />
          )}
        </div>
      </div>
    </div>
  );
}
