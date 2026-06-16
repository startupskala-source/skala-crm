"use client";

import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Download, Upload } from "lucide-react";
import { exportToCSV } from "@/lib/export-utils";
import { ShortcutHint } from "@/hooks/use-keyboard-shortcuts";

interface PageHeaderProps {
  title: string;
  description?: string;
  onNew?: () => void;
  newLabel?: string;
  onExport?: () => void;
  exportData?: Record<string, any>[];
  exportFilename?: string;
  children?: ReactNode;
}

export function PageHeader({
  title,
  description,
  onNew,
  newLabel = "Novo",
  onExport,
  exportData,
  exportFilename,
  children,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        </div>
        {description && (
          <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        {children}

        {exportData && (
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportToCSV(exportData, exportFilename || title.toLowerCase())
            }
            className="gap-1.5"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Exportar</span>
          </Button>
        )}

        {onNew && (
          <Button onClick={onNew} size="sm" className="gap-1.5 shadow-sm">
            <Plus className="h-4 w-4" />
            {newLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
