import React, { useState, useEffect, useRef } from "react";
import { Search, Command, Activity, Calendar, BarChart3, Database, Layers, CheckSquare, Upload, Settings, RefreshCw, AlertTriangle, Eye, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface CommandItem {
  id: string;
  name: string;
  description: string;
  icon: any;
  category: string;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  setActiveTab: (tab: string) => void;
  systemDate: string;
  onRefreshStats: () => void;
}

export default function CommandPalette({
  isOpen,
  onClose,
  setActiveTab,
  systemDate,
  onRefreshStats,
}: CommandPaletteProps) {
  const [search, setSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSearch("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const commands: CommandItem[] = [
    {
      id: "study_today",
      name: "Study Today",
      description: "Jump straight to your daily study dashboard",
      icon: Activity,
      category: "Navigation",
      action: () => {
        setActiveTab("dashboard");
        onClose();
      },
    },
    {
      id: "open_analytics",
      name: "Open Analytics",
      description: "Analyze retention rates and study hours",
      icon: BarChart3,
      category: "Navigation",
      action: () => {
        setActiveTab("analytics");
        onClose();
      },
    },
    {
      id: "search_lecture",
      name: "Search Lecture",
      description: "Query and explore your syllabus checklist",
      icon: Database,
      category: "Navigation",
      action: () => {
        setActiveTab("lectures");
        onClose();
      },
    },
    {
      id: "jump_chapter",
      name: "Jump to Chapter Database",
      description: "Manage core physics, chem, and math chapters",
      icon: Layers,
      category: "Navigation",
      action: () => {
        setActiveTab("lectures");
        onClose();
      },
    },
    {
      id: "import_data",
      name: "Import Data",
      description: "Open the syllabus and progress import wizard",
      icon: Upload,
      category: "Data",
      action: () => {
        setActiveTab("import");
        onClose();
      },
    },
    {
      id: "export_data",
      name: "Export Backup Data",
      description: "Download a full JSON database snapshot",
      icon: Settings,
      category: "Data",
      action: async () => {
        onClose();
        try {
          const res = await fetch("/api/mentor/backup");
          if (!res.ok) throw new Error("Backup failed");
          const data = await res.json();
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `athena_backup_${systemDate}.json`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } catch (err: any) {
          alert("Backup failed: " + err.message);
        }
      },
    },
    {
      id: "recalculate_plan",
      name: "Recalculate Today's Plan",
      description: "Trigger the intelligent decision engine optimizer",
      icon: RefreshCw,
      category: "Planner",
      action: async () => {
        onClose();
        try {
          const res = await fetch("/api/daily-log/generate-plan", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ date: systemDate }),
          });
          if (res.ok) {
            onRefreshStats();
            window.dispatchEvent(new CustomEvent("trigger-toast", {
              detail: { message: "Today's plan recalculated with latest ROST metrics." }
            }));
          }
        } catch (err) {
          console.error(err);
        }
      },
    },
    {
      id: "generate_week",
      name: "Generate Upcoming Week",
      description: "Draft structural schedule blocks for the next 7 days",
      icon: Calendar,
      category: "Planner",
      action: async () => {
        onClose();
        try {
          const res = await fetch("/api/weekly-rebuild", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ date: systemDate }),
          });
          if (res.ok) {
            onRefreshStats();
            window.dispatchEvent(new CustomEvent("trigger-toast", {
              detail: { message: "Upcoming week's calendar has been structured." }
            }));
          }
        } catch (err) {
          console.error(err);
        }
      },
    },
    {
      id: "rebuild_week",
      name: "Rebuild Week Schedule",
      description: "Wipe and fresh regenerate future calendar structures",
      icon: RefreshCw,
      category: "Planner",
      action: async () => {
        onClose();
        try {
          const res = await fetch("/api/weekly-rebuild", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ date: systemDate }),
          });
          if (res.ok) {
            onRefreshStats();
            window.dispatchEvent(new CustomEvent("trigger-toast", {
              detail: { message: "Weekly schedule wiped and auto-rebuilt successfully." }
            }));
          }
        } catch (err) {
          console.error(err);
        }
      },
    },
    {
      id: "generate_report",
      name: "Generate Performance Report",
      description: "Query subject-level analytics and generate strategic memo",
      icon: Sparkles,
      category: "AI Advisor",
      action: () => {
        setActiveTab("mentor");
        onClose();
        // Trigger performance report button on the mentor tab
        setTimeout(() => {
          const btn = document.getElementById("generate-report-btn");
          btn?.click();
        }, 300);
      },
    },
    {
      id: "toggle_theme",
      name: "Toggle Theme Mode",
      description: "Switch between Cosmic Charcoal and Stealth Slate contrast",
      icon: Eye,
      category: "System",
      action: () => {
        onClose();
        const body = document.body;
        if (body.classList.contains("light-theme")) {
          body.classList.remove("light-theme");
          window.dispatchEvent(new CustomEvent("trigger-toast", {
            detail: { message: "Theme switched to Cosmic Charcoal Dark Contrast." }
          }));
        } else {
          body.classList.add("light-theme");
          window.dispatchEvent(new CustomEvent("trigger-toast", {
            detail: { message: "Theme switched to High-Contrast Monospaced Slate." }
          }));
        }
      },
    },
    {
      id: "move_lecture",
      name: "Move / Reschedule Lectures",
      description: "Postpone and smooth forward pending revisions",
      icon: Calendar,
      category: "Planner",
      action: () => {
        setActiveTab("planner");
        onClose();
      },
    },
  ];

  const filteredCommands = commands.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase()) ||
      c.category.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          filteredCommands[selectedIndex].action();
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedIndex, filteredCommands]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose}></div>

      {/* Palette Body */}
      <div
        ref={containerRef}
        className="bg-soph-card border border-soph-border w-full max-w-xl rounded-xl shadow-2xl flex flex-col overflow-hidden relative z-10"
      >
        <div className="flex items-center px-4 py-3.5 border-b border-soph-border">
          <Search className="w-4 h-4 text-soph-muted shrink-0 mr-3" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search action..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedIndex(0);
            }}
            className="bg-transparent text-white text-xs placeholder:text-soph-muted outline-none border-none flex-1 font-mono focus:ring-0"
          />
          <div className="flex items-center space-x-1 bg-soph-bg px-2 py-1 rounded text-[9px] text-soph-muted font-mono border border-soph-border">
            <span>ESC</span>
          </div>
        </div>

        <div className="max-h-[350px] overflow-y-auto p-2 space-y-1 scrollbar-thin">
          {filteredCommands.length === 0 ? (
            <div className="text-center py-8 text-xs text-soph-muted font-mono">
              No matching commands found.
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const Icon = cmd.icon;
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={cmd.id}
                  onClick={cmd.action}
                  className={`w-full text-left px-3.5 py-3 rounded-lg flex items-center justify-between transition-all duration-150 cursor-pointer ${
                    isSelected ? "bg-zinc-800 text-white" : "hover:bg-zinc-900/50 text-soph-muted"
                  }`}
                >
                  <div className="flex items-center space-x-3.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 border transition-all ${
                        isSelected ? "bg-blue-600/20 border-blue-500/40" : "bg-soph-bg border-soph-border"
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${isSelected ? "text-blue-400" : "text-soph-muted"}`} />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-xs font-mono font-medium ${isSelected ? "text-white" : "text-zinc-200"}`}>
                        {cmd.name}
                      </p>
                      <p className="text-[10px] text-soph-muted truncate mt-0.5">{cmd.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <span className="text-[8px] uppercase tracking-wider font-mono font-bold bg-soph-bg px-1.5 py-0.5 rounded border border-soph-border text-soph-muted">
                      {cmd.category}
                    </span>
                    {isSelected && (
                      <span className="text-[9px] font-mono text-blue-400 font-medium">↵ ENTER</span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="bg-soph-bg border-t border-soph-border px-4 py-2.5 flex items-center justify-between text-[9px] font-mono text-soph-muted shrink-0">
          <div className="flex items-center space-x-3">
            <span className="flex items-center"><span className="text-white mr-1">↑↓</span> Navigate</span>
            <span className="flex items-center"><span className="text-white mr-1">↵</span> Execute</span>
          </div>
          <div className="flex items-center space-x-1">
            <Command className="w-3 h-3 text-soph-muted" />
            <span className="font-bold">K</span>
          </div>
        </div>
      </div>
    </div>
  );
}
