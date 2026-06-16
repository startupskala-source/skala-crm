"use client";

import { useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";

const shortcuts: Record<string, { keys: string; action: string; href?: string }> = {
  "g d": { keys: "g + d", action: "Dashboard", href: "/" },
  "g c": { keys: "g + c", action: "Contatos", href: "/contacts" },
  "g e": { keys: "g + e", action: "Empresas", href: "/companies" },
  "g l": { keys: "g + l", action: "Leads", href: "/leads" },
  "g p": { keys: "g + p", action: "Pipeline", href: "/pipeline" },
  "g t": { keys: "g + t", action: "Tarefas", href: "/tasks" },
  "g a": { keys: "g + a", action: "Agenda", href: "/calendar" },
  "g r": { keys: "g + r", action: "Relatórios", href: "/reports" },
  "g m": { keys: "g + m", action: "Email", href: "/email" },
  "g h": { keys: "g + h", action: "Chat", href: "/chat" },
  "g s": { keys: "g + s", action: "Configurações", href: "/settings" },
  "n": { keys: "n", action: "Novo (abre modal de criação)" },
  "?": { keys: "?", action: "Mostrar atalhos" },
};

export function useKeyboardShortcuts() {
  const router = useRouter();
  const pathname = usePathname();

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Don't handle if inside input/textarea
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) {
        // Only handle Escape and ? inside inputs
        if (e.key !== "Escape" && e.key !== "?") return;
      }

      // Ctrl+K or Cmd+K - focus search
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        const searchInput = document.querySelector<HTMLInputElement>('input[type="text"]');
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
        return;
      }

      // Escape - close modals
      if (e.key === "Escape") {
        const escEvent = new KeyboardEvent("keydown", { key: "Escape", bubbles: true });
        document.dispatchEvent(escEvent);
        return;
      }

      // ? - show help
      if (e.key === "?") {
        e.preventDefault();
        showShortcutsHelp(shortcuts);
        return;
      }

      // n - new (if no input focused)
      if (e.key === "n" && target.tagName !== "INPUT" && target.tagName !== "TEXTAREA") {
        e.preventDefault();
        // Dispatch custom event for pages to listen
        document.dispatchEvent(new CustomEvent("skala:new"));
        return;
      }
    },
    [router, pathname]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);
}

function showShortcutsHelp(shortcuts: Record<string, { keys: string; action: string; href?: string }>) {
  const shortcutsList = Object.values(shortcuts)
    .map(
      (s) =>
        `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid #f0f0f0">
          <span>${s.action}</span>
          <kbd style="background:#e5e7eb;padding:2px 8px;border-radius:4px;font-size:12px;font-family:monospace">${s.keys}</kbd>
        </div>`
    )
    .join("");

  toast(
    <div>
      <p style={{ fontWeight: 600, marginBottom: 8 }}>⌨️ Atalhos do SKALA CRM</p>
      <div dangerouslySetInnerHTML={{ __html: shortcutsList }} />
      <p style={{ fontSize: 12, color: "#888", marginTop: 8 }}>Pressione Ctrl+K para buscar</p>
    </div>,
    { duration: 8000 }
  );
}

// Component to show shortcut badge
export function ShortcutHint({ keys }: { keys: string }) {
  return (
    <kbd className="ml-auto hidden md:inline-flex items-center gap-1 rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
      {keys}
    </kbd>
  );
}
