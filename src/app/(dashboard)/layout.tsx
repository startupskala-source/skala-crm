"use client";

import { useEffect } from "react";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useThemeCustom } from "@/hooks/use-theme-custom";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Enable keyboard shortcuts
  useKeyboardShortcuts();
  const { compactMode } = useThemeCustom();

  return (
    <div className={`flex min-h-screen bg-background ${compactMode ? "compact-mode" : ""}`}>
      <Sidebar />
      <div className="flex-1 ml-[250px] transition-all duration-300">
        <Header />
        <main className={`${compactMode ? "p-4" : "p-6"}`}>
          {children}
        </main>
      </div>
    </div>
  );
}
