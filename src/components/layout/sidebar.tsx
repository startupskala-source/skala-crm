"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  Building2,
  Target,
  Kanban,
  CheckSquare,
  Calendar,
  BarChart3,
  Mail,
  MessageSquare,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/" },
  { icon: Users, label: "Contatos", href: "/contacts" },
  { icon: Building2, label: "Empresas", href: "/companies" },
  { icon: Target, label: "Leads", href: "/leads" },
  { icon: Kanban, label: "Pipeline", href: "/pipeline" },
  { icon: CheckSquare, label: "Tarefas", href: "/tasks" },
  { icon: Calendar, label: "Agenda", href: "/calendar" },
  { icon: BarChart3, label: "Relatorios", href: "/reports" },
  { icon: Mail, label: "Email", href: "/email" },
  { icon: MessageSquare, label: "Chat", href: "/chat" },
  { icon: Settings, label: "Configuracoes", href: "/settings" },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col border-r bg-white transition-all duration-300 dark:bg-gray-950 dark:border-gray-800",
        collapsed ? "w-[70px]" : "w-[250px]"
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between border-b px-4 dark:border-gray-800">
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-blue-500 text-white font-bold text-sm tracking-tight shadow-sm">
            SK
          </div>
          {!collapsed && (
            <div>
              <span className="text-base font-bold whitespace-nowrap bg-gradient-to-r from-indigo-600 to-blue-500 bg-clip-text text-transparent">SKALA</span>
              <span className="text-xs text-gray-400 ml-1 font-medium">CRM</span>
            </div>
          )}
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-gray-100 text-gray-500 dark:hover:bg-gray-800"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto py-4 px-3">
        <div className="space-y-1">
          {menuItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-gray-200"
                )}
                title={collapsed ? item.label : undefined}
              >
                <item.icon className={cn("h-5 w-5 shrink-0", isActive && "text-indigo-600 dark:text-indigo-400")} />
                {!collapsed && <span>{item.label}</span>}
                {!collapsed && isActive && (
                  <span className="ml-auto w-1.5 h-5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* User */}
      <div className="border-t p-3 dark:border-gray-800">
        <div className="flex items-center gap-3 rounded-lg px-3 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-blue-400 text-white text-xs font-bold shadow-sm">
            S
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate text-gray-900 dark:text-gray-100">Sidinei</p>
              <p className="text-xs text-gray-500 truncate dark:text-gray-400">Admin</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
