import React, { useState, useEffect } from "react";
import { Lecture, Settings as AppSettings } from "./types";
import Dashboard from "./components/Dashboard";
import MentorPage from "./components/MentorPage";
import PlannerPage from "./components/PlannerPage";
import LectureDatabase from "./components/LectureDatabase";
import RevisionPage from "./components/RevisionPage";
import TestsPage from "./components/TestsPage";
import ProgressPage from "./components/ProgressPage";
import ImportPage from "./components/ImportPage";
import SettingsPage from "./components/SettingsPage";
import CommandPalette from "./components/CommandPalette";
import QuickAddForm from "./components/QuickAddForm";
import { Calendar, Layers, Database, BarChart3, Settings as SettingsIcon, Upload, CheckSquare, Activity, Menu, X, Brain } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [systemDate, setSystemDate] = useState<string>("2026-07-04"); // Default to current metadata date
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState<boolean>(false);
  const [showBacklogPrompt, setShowBacklogPrompt] = useState<boolean>(false);

  // Command palette and toast states
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<{ id: string; message: string; actionText?: string; onAction?: () => void } | null>(null);

  // Initialize and load system date from localStorage on mount, if saved
  useEffect(() => {
    const savedDate = localStorage.getItem("jee_command_system_date");
    if (savedDate && /^\d{4}-\d{2}-\d{2}$/.test(savedDate)) {
      setSystemDate(savedDate);
    } else {
      // Set to 2026-07-04 as default template date
      setSystemDate("2026-07-04");
    }
  }, []);

  // Keyboard Navigation Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Toggle Command Palette (Ctrl+K or Cmd+K)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }

      // Quick Add Shortcut (Ctrl+N or Cmd+N)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        setIsQuickAddOpen(true);
      }

      // Quick tab jumps (Alt + Letter)
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        switch (e.key.toLowerCase()) {
          case "d":
            e.preventDefault();
            setActiveTab("dashboard");
            break;
          case "m":
            e.preventDefault();
            setActiveTab("mentor");
            break;
          case "p":
            e.preventDefault();
            setActiveTab("planner");
            break;
          case "l":
            e.preventDefault();
            setActiveTab("lectures");
            break;
          case "r":
            e.preventDefault();
            setActiveTab("revision");
            break;
          case "t":
            e.preventDefault();
            setActiveTab("tests");
            break;
          case "a":
            e.preventDefault();
            setActiveTab("analytics");
            break;
          case "i":
            e.preventDefault();
            setActiveTab("import");
            break;
          case "s":
            e.preventDefault();
            setActiveTab("settings");
            break;
          default:
            break;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Decoupled Quick Add Listener
  useEffect(() => {
    const handleOpenQuickAdd = () => setIsQuickAddOpen(true);
    window.addEventListener("open-quick-add", handleOpenQuickAdd);
    return () => window.removeEventListener("open-quick-add", handleOpenQuickAdd);
  }, []);

  // Decoupled Tab Switch Listener
  useEffect(() => {
    const handleTabChange = (e: Event & { detail?: string }) => {
      if (e.detail) setActiveTab(e.detail);
    };
    window.addEventListener("trigger-tab-change", handleTabChange as EventListener);
    return () => window.removeEventListener("trigger-tab-change", handleTabChange as EventListener);
  }, []);

  // Day One Experience Check: Prompt if database is empty
  useEffect(() => {
    if (!loading && lectures.length === 0) {
      const answered = localStorage.getItem("athena_has_backlog_prompt_answered");
      if (!answered) {
        setShowBacklogPrompt(true);
      }
    } else {
      setShowBacklogPrompt(false);
    }
  }, [loading, lectures]);

  // Custom Toast Undo Listener
  useEffect(() => {
    const handleToastEvent = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        setToast({
          id: Math.random().toString(),
          message: customEvent.detail.message,
          actionText: customEvent.detail.actionText,
          onAction: customEvent.detail.onAction,
        });
      }
    };

    window.addEventListener("trigger-toast", handleToastEvent);
    return () => window.removeEventListener("trigger-toast", handleToastEvent);
  }, []);

  // Toast auto-dismissal
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 7000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    fetchLecturesAndSettings();
  }, [systemDate]);

  const fetchLecturesAndSettings = async () => {
    try {
      setLoading(true);
      // Fetch lectures
      const res = await fetch("/api/lectures");
      const data = await res.json();
      setLectures(data);

      // Fetch settings
      const settingsRes = await fetch("/api/settings");
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setSettings(settingsData);
      }
    } catch (err) {
      console.error("Error loading application data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (newDate: string) => {
    setSystemDate(newDate);
    localStorage.setItem("jee_command_system_date", newDate);
  };

  const getCountdownDays = () => {
    if (!settings?.countdownDate) return null;
    const target = new Date(settings.countdownDate + "T12:00:00");
    const current = new Date(systemDate + "T12:00:00");
    const diffTime = target.getTime() - current.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const countdownDays = getCountdownDays();

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: Activity, subtitle: "Daily Optimizer" },
    { id: "mentor", label: "AI Mentor", icon: Brain, subtitle: "AI Academic Advisor" },
    { id: "planner", label: "Planner", icon: Calendar, subtitle: "Intelligent Scheduler" },
    { id: "lectures", label: "Lectures", icon: Database, subtitle: "Checklist Hierarchy" },
    { id: "revision", label: "Revision", icon: Layers, subtitle: "Spaced Repetition" },
    { id: "tests", label: "Tests", icon: CheckSquare, subtitle: "JRTS Mock Center & Logs" },
    { id: "analytics", label: "Analytics", icon: BarChart3, subtitle: "Retention Analytics" },
    { id: "import", label: "Import", icon: Upload, subtitle: "Syllabus Importer" },
    { id: "settings", label: "Settings", icon: SettingsIcon, subtitle: "System Policies" },
  ];

  const currentTab = navItems.find((item) => item.id === activeTab) || navItems[0];

  return (
    <div className="min-h-screen bg-soph-bg text-soph-text flex flex-col md:flex-row font-sans selection:bg-zinc-800 selection:text-white antialiased">
      
      {/* Desktop Left Sidebar Panel - Hidden on Mobile */}
      <aside className="w-64 bg-soph-sidebar border-r border-soph-border flex-col justify-between h-screen sticky top-0 z-30 hidden md:flex" id="desktop-sidebar">
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Logo Branding */}
          <div className="p-6 flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab("dashboard")}>
            <div className="w-6 h-6 bg-blue-600 rounded-sm flex items-center justify-center shrink-0">
              <div className="w-3 h-3 bg-white rotate-45"></div>
            </div>
            <div className="flex flex-col">
              <h1 className="text-xs font-bold tracking-tight uppercase text-white font-mono leading-none">JEE Command</h1>
              <span className="text-[8px] text-soph-muted font-mono tracking-wider uppercase mt-1">INTENSIVE PREP OS</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-xs font-mono transition-all duration-200 cursor-pointer text-left ${
                    isActive
                      ? "bg-soph-card border border-soph-border-light text-white font-medium"
                      : "text-soph-muted hover:bg-soph-card/50 hover:text-white"
                  }`}
                  id={`nav-${item.id}`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-blue-500" : "text-soph-muted"}`} />
                  <span className="tracking-wide">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Dynamic Countdown Status Badge at bottom of Sidebar */}
        <div className="p-4 border-t border-soph-border">
          <div className="bg-blue-600/10 border border-blue-500/20 rounded-lg p-4 flex flex-col">
            <p className="text-[9px] uppercase tracking-wider text-blue-400 mb-1.5 font-bold font-mono">
              JEE TARGET TIMELINE
            </p>
            <p className="text-xl font-mono font-bold text-white flex items-baseline">
              {countdownDays !== null ? `${countdownDays}d` : "N/A"}
              <span className="text-xs font-normal text-soph-muted ml-1 font-sans">left</span>
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Top Navigation Bar */}
      <header className="md:hidden sticky top-0 z-40 bg-soph-sidebar/95 backdrop-blur-md border-b border-soph-border px-4 py-3.5 flex items-center justify-between w-full">
        <div className="flex items-center space-x-2.5" onClick={() => setActiveTab("dashboard")}>
          <div className="w-6 h-6 bg-blue-600 rounded-sm flex items-center justify-center">
            <div className="w-3 h-3 bg-white rotate-45"></div>
          </div>
          <div>
            <h1 className="font-mono text-xs font-bold text-white uppercase leading-none">JEE Command</h1>
            <span className="text-[8px] text-soph-muted font-mono block">OS CONTROL</span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Calendar Simulator inside mobile header */}
          <div className="flex items-center space-x-1.5 bg-soph-card border border-soph-border px-2.5 py-1 rounded-md text-[9px] font-mono text-zinc-300">
            <Calendar className="w-3 h-3 text-zinc-500" />
            <input
              type="date"
              value={systemDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="bg-transparent text-white focus:outline-none cursor-pointer text-right border-none w-20"
            />
          </div>

          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-1 text-soph-text hover:text-white bg-soph-card border border-soph-border rounded-md cursor-pointer"
          >
            {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Navigation Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-b border-soph-border bg-soph-sidebar px-4 pb-4 space-y-1.5 overflow-hidden z-30"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center space-x-3 p-2.5 rounded-lg text-xs font-mono transition-colors ${
                    isActive
                      ? "bg-soph-card text-white border border-soph-border"
                      : "text-soph-muted hover:text-white hover:bg-soph-card/30"
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-blue-500" : "text-soph-muted"}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Content Container & Canvas on Right */}
      <main className="flex-1 flex flex-col min-h-screen overflow-x-hidden bg-soph-bg">
        {/* Top Header Row on Desktop */}
        <header className="h-14 border-b border-soph-border items-center justify-between px-8 bg-soph-bg/50 backdrop-blur-sm sticky top-0 z-20 hidden md:flex" id="desktop-header">
          {/* Breadcrumbs */}
          <div className="text-xs text-soph-muted font-mono uppercase tracking-wider">
            Command Center / <span className="text-white font-medium">{currentTab.subtitle}</span>
          </div>

          {/* Quick Stats, Calendar, Simulator Control */}
          <div className="flex items-center space-x-4">
            {/* Simulation Date Picker */}
            <div className="flex items-center space-x-2 bg-soph-card border border-soph-border-light px-3 py-1.5 rounded-md" id="date-simulator">
              <Calendar className="w-3.5 h-3.5 text-soph-muted" />
              <span className="text-[10px] font-mono text-soph-muted uppercase tracking-wider">PLAN DATE:</span>
              <input
                type="date"
                value={systemDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="bg-transparent text-white font-mono text-xs focus:outline-none cursor-pointer border-none text-right hover:text-blue-400 transition-colors"
              />
            </div>

            {/* Profile Avatar with custom initials */}
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-xs font-bold text-white border border-soph-border" title="renubala03021982@gmail.com">
              JC
            </div>
          </div>
        </header>

        {/* Main Panel Body Canvas */}
        <div className="flex-1 p-5 md:p-8 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab + "_" + systemDate}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.18 }}
              className="w-full h-full"
            >
              {activeTab === "dashboard" && (
                <Dashboard
                  date={systemDate}
                  lectures={lectures}
                  onRefreshStats={fetchLecturesAndSettings}
                />
              )}
              {activeTab === "mentor" && (
                <MentorPage
                  date={systemDate}
                  lectures={lectures}
                  onRefreshStats={fetchLecturesAndSettings}
                />
              )}
              {activeTab === "planner" && (
                <PlannerPage
                  date={systemDate}
                  onRefreshStats={fetchLecturesAndSettings}
                  lectures={lectures}
                />
              )}
              {activeTab === "lectures" && (
                <LectureDatabase
                  lectures={lectures}
                  onRefreshLectures={fetchLecturesAndSettings}
                />
              )}
              {activeTab === "revision" && (
                <RevisionPage
                  date={systemDate}
                  lectures={lectures}
                  onRefreshStats={fetchLecturesAndSettings}
                />
              )}
              {activeTab === "tests" && (
                <TestsPage
                  date={systemDate}
                  onRefreshStats={fetchLecturesAndSettings}
                />
              )}
              {activeTab === "analytics" && (
                <ProgressPage
                  lectures={lectures}
                />
              )}
              {activeTab === "import" && (
                <ImportPage
                  onRefreshLectures={fetchLecturesAndSettings}
                />
              )}
              {activeTab === "settings" && (
                <SettingsPage
                  onRefreshStats={fetchLecturesAndSettings}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Subtle Footer */}
        <footer className="h-12 border-t border-soph-border flex items-center px-6 md:px-8 justify-between text-[10px] text-soph-dark-muted font-mono tracking-tight bg-soph-sidebar/50">
          <div className="flex items-center space-x-2">
            <span>ALGO_V2.0.0 // SCHEDULER_ACTIVE</span>
            <span className="hidden lg:inline text-zinc-600">•</span>
            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              className="hidden lg:flex items-center space-x-1.5 bg-zinc-900 hover:bg-zinc-800 border border-soph-border px-2 py-0.5 rounded text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <span>⌘K COMMAND palette</span>
            </button>
          </div>
          <div className="hidden sm:flex space-x-4 uppercase">
            <span>System Status: Optimal</span>
            <span>DB Synced: SQLite Digital Twin</span>
          </div>
        </footer>
      </main>

      {/* Global Command Palette */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        setActiveTab={setActiveTab}
        systemDate={systemDate}
        onRefreshStats={fetchLecturesAndSettings}
      />

      {/* Day One Experience: Backlog Lectures Prompt */}
      {showBacklogPrompt && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-soph-sidebar border border-soph-border max-w-md w-full rounded-2xl p-6 space-y-6 text-center shadow-2xl"
          >
            <div className="w-12 h-12 bg-blue-600/10 border border-blue-500/20 text-blue-400 rounded-full flex items-center justify-center mx-auto">
              <Database className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-white tracking-tight">Do you have backlog lectures?</h2>
              <p className="text-soph-muted text-xs font-mono">
                Athena is setting up your preparation workspace. Do you have uncompleted past lectures to clear?
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <button
                onClick={() => {
                  localStorage.setItem("athena_has_backlog_prompt_answered", "yes");
                  setShowBacklogPrompt(false);
                  setActiveTab("import"); // Switch to import tab
                }}
                className="bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold py-3 rounded-lg cursor-pointer transition-all uppercase tracking-wide shadow-lg shadow-blue-500/10"
              >
                YES (IMPORT SYLLABUS)
              </button>
              <button
                onClick={() => {
                  localStorage.setItem("athena_has_backlog_prompt_answered", "no");
                  setShowBacklogPrompt(false);
                  setActiveTab("dashboard");
                }}
                className="bg-soph-bg border border-soph-border-light hover:bg-soph-card text-white font-mono text-xs font-bold py-3 rounded-lg cursor-pointer transition-all uppercase tracking-wide"
              >
                NO (GO TO DASHBOARD)
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Global Quick Add Modal */}
      {isQuickAddOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-soph-sidebar border border-soph-border max-w-md w-full rounded-2xl p-6 space-y-5 shadow-2xl relative"
          >
            <button
              onClick={() => setIsQuickAddOpen(false)}
              className="absolute top-4 right-4 text-soph-muted hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="space-y-1">
              <h3 className="text-md font-mono font-bold text-white uppercase tracking-wider">Quick Add Lecture</h3>
              <p className="text-soph-muted text-xs font-mono">
                Add lectures manually. Press Ctrl+N anywhere to trigger.
              </p>
            </div>

            <QuickAddForm
              systemDate={systemDate}
              onClose={() => setIsQuickAddOpen(false)}
              onSuccess={() => {
                fetchLecturesAndSettings();
                // Dispatch toast
                const event = new CustomEvent("trigger-toast", {
                  detail: { message: "Lecture package(s) successfully created!" },
                });
                window.dispatchEvent(event);
              }}
            />
          </motion.div>
        </div>
      )}

      {/* Global Undo & Message Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 bg-zinc-900/95 backdrop-blur-md border border-soph-border-light text-white font-mono text-xs px-4 py-3 rounded-lg shadow-2xl flex items-center justify-between gap-6 min-w-[300px]"
          >
            <span className="text-[11px] text-zinc-200">{toast.message}</span>
            {toast.actionText && toast.onAction && (
              <button
                onClick={() => {
                  toast.onAction?.();
                  setToast(null);
                }}
                className="text-blue-400 hover:text-blue-300 font-bold uppercase cursor-pointer text-[10px] bg-blue-950/20 border border-blue-900/30 px-2 py-1 rounded"
              >
                {toast.actionText}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

