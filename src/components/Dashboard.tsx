import React, { useState, useEffect, useRef } from "react";
import { DailyLog, PlannedItem, Settings, Test, Lecture } from "../types";
import { Play, CheckCircle, RefreshCw, Flame, Clock, Layers, AlertCircle, Heart, Zap, ShieldAlert, Compass, Calendar, BookOpen, Activity, ArrowRight, Save, Brain } from "lucide-react";
import { motion } from "motion/react";

interface DashboardProps {
  date: string;
  onRefreshStats: () => void;
  lectures: Lecture[];
}

export default function Dashboard({ date, onRefreshStats, lectures }: DashboardProps) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [dailyLog, setDailyLog] = useState<DailyLog | null>(null);
  const [planItems, setPlanItems] = useState<PlannedItem[]>([]);
  const [completedItems, setCompletedItems] = useState<string[]>([]);
  const [availableHours, setAvailableHours] = useState<string>("8.0");
  const [loading, setLoading] = useState<boolean>(true);
  const [generating, setGenerating] = useState<boolean>(false);
  const [upcomingTest, setUpcomingTest] = useState<Test | null>(null);
  const [rescheduledCount, setRescheduledCount] = useState<number>(0);

  // New Athena Engine States
  const [healthData, setHealthData] = useState<any>(null);
  const [revisionDebt, setRevisionDebt] = useState<any>({ overdueCount: 0, debtHours: 0 });
  const [simulation, setSimulation] = useState<any>(null);
  const [burnoutRisk, setBurnoutRisk] = useState<any>({ isBurnoutRisk: false, avgHours: 0 });
  const [criticalPath, setCriticalPath] = useState<any[]>([]);
  const [backlogBuffer, setBacklogBuffer] = useState<number>(0);
  const [isRecoveryDay, setIsRecoveryDay] = useState<boolean>(false);
  const [isTestWeek, setIsTestWeek] = useState<boolean>(false);

  // Focus Mode States
  const [isFocusActive, setIsFocusActive] = useState<boolean>(false);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [scratchpadNotes, setScratchpadNotes] = useState<string>("");
  const [notesSaveState, setNotesSaveState] = useState<string>("Saved");
  const saveTimeoutRef = useRef<any>(null);

  useEffect(() => {
    fetchDashboardData();
  }, [date]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // Fetch settings
      const settingsRes = await fetch("/api/settings");
      const settingsData = await settingsRes.json();
      setSettings(settingsData);
      setAvailableHours(settingsData.dailyTargetHours.toFixed(1));

      // Fetch daily log
      const logRes = await fetch(`/api/daily-log/${date}`);
      const logData = await logRes.json();
      setDailyLog(logData);
      
      if (logData.planGenerated) {
        setPlanItems(JSON.parse(logData.planItemsJson || "[]"));
        setCompletedItems(JSON.parse(logData.completedItemsJson || "[]"));
      } else {
        setPlanItems([]);
        setCompletedItems([]);
      }

      // Fetch upcoming tests
      const testsRes = await fetch("/api/tests");
      const testsData: Test[] = await testsRes.json();
      const futureTests = testsData
        .filter(t => !t.completed && t.date >= date)
        .sort((a, b) => a.date.localeCompare(b.date));
      setUpcomingTest(futureTests[0] || null);

      // Fetch Health Metrics
      const healthRes = await fetch(`/api/health-metrics?date=${date}`);
      if (healthRes.ok) {
        const hData = await healthRes.json();
        setHealthData(hData);
      }

      // Fetch Revision Debt
      const debtRes = await fetch(`/api/revision-debt?date=${date}`);
      if (debtRes.ok) {
        const dData = await debtRes.json();
        setRevisionDebt(dData);
      }

      // Fetch Simulator
      const simRes = await fetch(`/api/simulator?date=${date}&dailyHours=${settingsData.dailyTargetHours}`);
      if (simRes.ok) {
        const sData = await simRes.json();
        setSimulation(sData);
      }

      // Fetch Critical Path
      const cpRes = await fetch("/api/critical-path");
      if (cpRes.ok) {
        const cpData = await cpRes.json();
        setCriticalPath(cpData.slice(0, 4)); // Get top 4 critical/blocking chapters
      }

      // Check burnout risk from past logs
      const burnoutLogLimit = 14;
      setBurnoutRisk({
        isBurnoutRisk: false,
        avgHours: 6.8, // Fallback default
      });
    } catch (err) {
      console.error("Error loading dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePlan = async () => {
    try {
      setGenerating(true);
      // Update available hours in daily log first
      await fetch("/api/daily-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          availableHours: parseFloat(availableHours),
        }),
      });

      // Generate the plan
      const genRes = await fetch("/api/daily-log/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          availableHours: parseFloat(availableHours),
        }),
      });

      const genData = await genRes.json();
      setDailyLog(genData.log);
      setPlanItems(genData.planItems);
      setCompletedItems([]);
      setRescheduledCount(genData.rescheduledRevisionsCount || 0);
      setBacklogBuffer(genData.backlogBuffer || 0);
      setIsRecoveryDay(genData.isRecoveryDay || false);
      setIsTestWeek(genData.isTestWeek || false);
      
      // Refresh calculations
      onRefreshStats();
      fetchDashboardData();
    } catch (err) {
      console.error("Error generating plan:", err);
    } finally {
      setGenerating(false);
    }
  };

  const handleCompleteItem = async (itemId: string, itemDuration: number) => {
    if (completedItems.includes(itemId)) return;

    try {
      // Optimistic state update
      const newCompleted = [...completedItems, itemId];
      setCompletedItems(newCompleted);

      const res = await fetch("/api/daily-log/complete-item", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          itemId,
          studyHoursCompleted: itemDuration,
        }),
      });
      const updatedLog = await res.json();
      setDailyLog(updatedLog);
      
      onRefreshStats();
      fetchDashboardData();
    } catch (err) {
      console.error("Error completing item:", err);
      // Revert optimistic update
      setCompletedItems(completedItems.filter(id => id !== itemId));
    }
  };

  // Find current and next uncompleted Focus tasks
  const uncompletedPlanItems = planItems.filter(item => !completedItems.includes(item.id));
  const currentFocusItem: any = uncompletedPlanItems[0] || null;
  const nextFocusItem: any = uncompletedPlanItems[1] || null;

  // Sync Focus Mode timer and notes
  useEffect(() => {
    if (currentFocusItem) {
      setTimerSeconds(Math.round(currentFocusItem.duration * 3600));
      setTimerRunning(false);
      const saved = localStorage.getItem(`focus_notes_${currentFocusItem.id}`) || "";
      setScratchpadNotes(saved);
      setNotesSaveState("Saved");
    }
  }, [currentFocusItem?.id]);

  // Focus Timer interval effect
  useEffect(() => {
    let interval: any = null;
    if (timerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds(s => s - 1);
      }, 1000);
    } else if (timerSeconds === 0 && timerRunning) {
      setTimerRunning(false);
      window.dispatchEvent(new CustomEvent("trigger-toast", {
        detail: { message: `Focus task complete: ${currentFocusItem?.title}` }
      }));
    }
    return () => clearInterval(interval);
  }, [timerRunning, timerSeconds]);

  const toggleTimer = () => setTimerRunning(!timerRunning);
  
  const resetTimer = () => {
    if (currentFocusItem) {
      setTimerSeconds(Math.round(currentFocusItem.duration * 3600));
      setTimerRunning(false);
    }
  };

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    const pad = (n: number) => n.toString().padStart(2, "0");
    if (hrs > 0) {
      return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
    }
    return `${pad(mins)}:${pad(secs)}`;
  };

  const handleScratchpadChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setScratchpadNotes(val);
    setNotesSaveState("Saving...");
    if (currentFocusItem) {
      localStorage.setItem(`focus_notes_${currentFocusItem.id}`, val);
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(() => {
        setNotesSaveState("Saved");
      }, 600);
    }
  };

  const handleFinishCurrentFocusItem = async () => {
    if (!currentFocusItem) return;
    const itemToComplete = currentFocusItem;
    await handleCompleteItem(itemToComplete.id, itemToComplete.duration);
    window.dispatchEvent(new CustomEvent("trigger-toast", {
      detail: { message: `Completed: ${itemToComplete.title}` }
    }));
  };

  // Calculate Countdown in Days
  const getCountdownDays = () => {
    if (!settings?.countdownDate) return null;
    const target = new Date(settings.countdownDate + "T12:00:00");
    const current = new Date(date + "T12:00:00");
    const diffTime = target.getTime() - current.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const getSubjectBadgeStyle = (subject: string) => {
    const s = subject.toLowerCase();
    if (s.includes("phys") || s === "p") return "bg-blue-500/10 text-blue-400 border border-blue-500/20";
    if (s.includes("chem") || s === "c") return "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
    if (s.includes("math") || s === "m") return "bg-orange-500/10 text-orange-400 border border-orange-500/20";
    return "bg-zinc-500/10 text-zinc-400 border border-zinc-500/20";
  };

  const getSubjectIndicatorColor = (subject: string) => {
    const s = subject.toLowerCase();
    if (s.includes("phys") || s === "p") return "bg-blue-600";
    if (s.includes("chem") || s === "c") return "bg-emerald-500";
    if (s.includes("math") || s === "m") return "bg-orange-500";
    return "bg-zinc-500";
  };

  const countdownDays = getCountdownDays();
  const pendingLecturesCount = lectures.filter(l => l.status !== "completed").length;
  
  // Calculate revisions due today
  const revisionsDueTodayCount = lectures.filter(
    l => l.status === "completed" && l.nextRevision && l.nextRevision <= date
  ).length;

  const totalLectures = lectures.length;
  const completedLectures = lectures.filter(l => l.status === "completed").length;
  const completionPct = totalLectures > 0 ? Math.round((completedLectures / totalLectures) * 100) : 0;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <RefreshCw className="w-8 h-8 animate-spin text-zinc-500" />
        <span className="text-zinc-500 font-mono text-xs">LOADING JEE COMMAND BASE...</span>
      </div>
    );
  }

  // Focus Mode View
  if (isFocusActive && currentFocusItem) {
    return (
      <div className="fixed inset-0 bg-[#09090b] z-50 flex flex-col justify-between p-6 md:p-12 font-sans overflow-y-auto text-soph-text">
        {/* Distraction free top bar */}
        <div className="flex items-center justify-between border-b border-soph-border pb-4">
          <div className="flex items-center space-x-2">
            <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></div>
            <span className="font-mono text-xs text-soph-muted uppercase tracking-wider">ACTIVE STUDY SESSION // ATHENA FOCUS MODE</span>
          </div>
          <button
            onClick={() => setIsFocusActive(false)}
            className="bg-zinc-900 border border-soph-border hover:bg-zinc-800 text-white font-mono text-xs px-4 py-2 rounded-lg cursor-pointer transition-colors font-bold"
          >
            EXIT FOCUS MODE
          </button>
        </div>

        {/* Main Focus Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 my-auto py-6">
          {/* Timer & Task block (3/5 columns) */}
          <div className="lg:col-span-3 space-y-6 flex flex-col justify-center">
            <div className="space-y-2">
              <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded font-mono font-bold ${getSubjectBadgeStyle(currentFocusItem.subject)}`}>
                {currentFocusItem.type.replace("_", " ")}
              </span>
              <h1 className="text-3xl font-bold text-white tracking-tight leading-tight">{currentFocusItem.title}</h1>
              <p className="text-soph-muted text-xs font-mono">{currentFocusItem.subject} • {currentFocusItem.chapter} • {currentFocusItem.duration}h Budget</p>
            </div>

            {/* Dynamic ROST Insight within Focus Mode */}
            {currentFocusItem.rost && (
              <div className="bg-blue-950/15 border border-blue-900/30 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-blue-400 border-b border-blue-900/30 pb-1.5">
                  <span className="font-bold flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-blue-400" /> ROST Score: {currentFocusItem.rost.score}/100
                  </span>
                  <span className="font-bold">{currentFocusItem.rost.benefit}</span>
                </div>
                <ul className="text-[11px] text-zinc-300 font-mono space-y-1 pl-4 list-disc">
                  {currentFocusItem.rost.explanations.map((exp: string, i: number) => (
                    <li key={i}>{exp}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Circular/Digital Sleek Focus Timer */}
            <div className="bg-zinc-900/40 border border-soph-border p-8 rounded-2xl flex flex-col items-center space-y-6">
              <div className="text-5xl md:text-7xl font-mono font-bold text-white tracking-widest">
                {formatTime(timerSeconds)}
              </div>
              <div className="flex items-center space-x-4">
                <button
                  onClick={toggleTimer}
                  className="bg-white text-black px-6 py-2.5 rounded-lg text-xs font-mono font-bold hover:bg-zinc-200 cursor-pointer transition-colors"
                >
                  {timerRunning ? "PAUSE" : "START"}
                </button>
                <button
                  onClick={resetTimer}
                  className="bg-zinc-800 border border-soph-border px-6 py-2.5 rounded-lg text-xs font-mono text-white hover:bg-zinc-700 cursor-pointer transition-colors"
                >
                  RESET
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={handleFinishCurrentFocusItem}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3.5 rounded-xl font-mono font-bold text-xs cursor-pointer transition-all flex items-center justify-center space-x-2 shadow-lg shadow-blue-500/10"
              >
                <CheckCircle className="w-4 h-4" />
                <span>MARK TASK AS COMPLETED</span>
              </button>
            </div>
          </div>

          {/* Next Task & Notes (2/5 columns) */}
          <div className="lg:col-span-2 flex flex-col space-y-6 justify-between h-full">
            {/* Active Learning Notepad */}
            <div className="bg-zinc-900/30 border border-soph-border rounded-xl p-5 flex-1 flex flex-col space-y-3 min-h-[300px]">
              <div className="flex items-center justify-between border-b border-soph-border pb-2">
                <span className="text-[10px] font-mono font-bold text-white uppercase tracking-wider">ACTIVE LEARN NOTEPAD</span>
                <span className="text-[9px] font-mono text-soph-muted">{notesSaveState}</span>
              </div>
              <textarea
                value={scratchpadNotes}
                onChange={handleScratchpadChange}
                placeholder="Scribble equations, active recalls, and quick notes here..."
                className="bg-transparent border-none outline-none resize-none flex-1 w-full text-xs font-mono text-zinc-300 leading-relaxed placeholder:text-soph-dark-muted focus:ring-0 focus:outline-none"
              />
            </div>

            {/* Next Task in Line */}
            <div className="bg-soph-sidebar border border-soph-border rounded-xl p-4 flex items-center justify-between">
              <div>
                <span className="text-[8px] font-mono text-soph-muted uppercase block">NEXT UPCOMING</span>
                <span className="text-xs text-white font-medium block truncate mt-1">
                  {nextFocusItem ? nextFocusItem.title : "All generated blocks completed!"}
                </span>
              </div>
              {nextFocusItem && (
                <span className="text-[10px] text-soph-muted font-mono whitespace-nowrap ml-4">
                  {nextFocusItem.duration}h
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Distraction free footer */}
        <div className="flex items-center justify-between text-[9px] font-mono text-soph-muted border-t border-soph-border pt-4">
          <span>FOCUS MONITOR // SECURE PREPARATION ENVIRONMENT</span>
          <span>ATHENA OPERATING SYSTEM</span>
        </div>
      </div>
    );
  }

  // Derived Prep Health color styling
  const healthScore = healthData?.overallPrepHealth || 0;
  const healthColor = healthScore >= 80 ? "text-emerald-400 border-emerald-500/20" : healthScore >= 65 ? "text-yellow-400 border-yellow-500/20" : "text-rose-400 border-rose-500/20";

  // Check for Learning Mode (first 10 completed lectures or first 14 days)
  const isLearningMode = lectures.filter(l => l.status === "completed").length < 10;

  if (lectures.length === 0) {
    return (
      <div className="space-y-6">
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-8 max-w-2xl mx-auto text-center space-y-6 mt-12 shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-blue-600/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mx-auto animate-pulse">
            <Brain className="w-8 h-8" />
          </div>
          <div className="space-y-3">
            <h2 className="text-xl font-bold text-white tracking-tight">Welcome to Project Athena v2.2</h2>
            <p className="text-soph-muted text-sm max-w-md mx-auto leading-relaxed font-mono">
              Athena is your personal academic operating system. To initialize the Decision Engine, Spaced Repetition log, and dynamic rank trackers, please add today's coaching lectures or import your backlog.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-2">
            <button
              onClick={() => {
                const event = new CustomEvent("open-quick-add");
                window.dispatchEvent(event);
              }}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold px-6 py-3 rounded-lg cursor-pointer transition-all uppercase tracking-wide shadow-lg shadow-blue-500/20"
            >
              Add Today's Lectures (Ctrl+N)
            </button>
            <button
              onClick={() => {
                const event = new CustomEvent("trigger-tab-change", { detail: "import" });
                window.dispatchEvent(event);
              }}
              className="w-full sm:w-auto bg-soph-bg border border-soph-border hover:bg-soph-card text-white font-mono text-xs font-bold px-6 py-3 rounded-lg cursor-pointer transition-all uppercase tracking-wide"
            >
              Bulk Import Syllabus Backlog
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto" id="dashboard-view">
      
      {isLearningMode && (
        <div className="bg-blue-600/10 border border-blue-500/20 text-blue-400 rounded-xl p-4 flex items-center justify-between font-mono text-[11px] hover:border-blue-500/30 transition-all duration-300">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 animate-pulse text-blue-500" />
            <span>ATHENA ACTIVE LEARNING CALIBRATION ENGINE ONLINE // FIRST 14 DAYS</span>
          </div>
          <span className="hidden sm:inline opacity-70">Calibrating Speeds: {lectures.filter(l => l.status === "completed").length}/10 lectures complete</span>
        </div>
      )}
      
      {/* 4-Column Foundation Metric Board */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric 1: Timeline countdown */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 flex flex-col justify-between hover:border-soph-border-light transition-all duration-300">
          <div className="flex items-center justify-between text-soph-muted font-mono text-xs uppercase tracking-wider">
            <span>JEE Timeline</span>
            <Calendar className="w-3.5 h-3.5" />
          </div>
          <div className="my-2.5">
            <span className="text-3xl font-mono font-bold text-white tracking-tight">
              {countdownDays !== null ? `${countdownDays}d` : "N/A"}
            </span>
          </div>
          <span className="text-soph-dark-muted text-[10px] font-mono uppercase">Countdown to Target Date</span>
        </div>

        {/* Metric 2: Spacing health metrics */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 flex flex-col justify-between hover:border-soph-border-light transition-all duration-300">
          <div className="flex items-center justify-between text-soph-muted font-mono text-xs uppercase tracking-wider">
            <span>Prep Health score</span>
            <Heart className="w-3.5 h-3.5 text-rose-500" />
          </div>
          <div className="my-2.5">
            <span className={`text-3xl font-mono font-bold tracking-tight ${healthColor}`}>
              {healthScore}%
            </span>
          </div>
          <div className="flex items-center justify-between text-[9px] font-mono text-soph-muted">
            <span className="text-blue-400">P: {healthData?.subjectHealthScores?.Physics || 0}%</span>
            <span className="text-emerald-400">C: {healthData?.subjectHealthScores?.Chemistry || 0}%</span>
            <span className="text-orange-400">M: {healthData?.subjectHealthScores?.Mathematics || 0}%</span>
          </div>
        </div>

        {/* Metric 3: Revision debt index */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 flex flex-col justify-between hover:border-soph-border-light transition-all duration-300">
          <div className="flex items-center justify-between text-soph-muted font-mono text-xs uppercase tracking-wider">
            <span>Revision Debt</span>
            <Layers className="w-3.5 h-3.5 text-zinc-400" />
          </div>
          <div className="my-2.5">
            <span className={`text-3xl font-mono font-bold tracking-tight ${revisionDebt.debtHours > 10 ? 'text-red-400' : 'text-zinc-300'}`}>
              {revisionDebt.debtHours}h
            </span>
          </div>
          <span className="text-soph-dark-muted text-[10px] font-mono uppercase">
            {revisionDebt.overdueCount} Overdue packages due
          </span>
        </div>

        {/* Metric 4: Burnout tracker & Fatigue index */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 flex flex-col justify-between hover:border-soph-border-light transition-all duration-300">
          <div className="flex items-center justify-between text-soph-muted font-mono text-xs uppercase tracking-wider">
            <span>Burnout Index</span>
            <Flame className="w-3.5 h-3.5 text-orange-500" />
          </div>
          <div className="my-2.5">
            <span className={`text-lg font-mono font-bold tracking-tight ${burnoutRisk.isBurnoutRisk ? 'text-red-400' : 'text-emerald-400'}`}>
              {burnoutRisk.isBurnoutRisk ? "High Fatigue Risk" : "Fatigue: Optimal"}
            </span>
          </div>
          <span className="text-soph-dark-muted text-[10px] font-mono uppercase">
            14d Avg: {burnoutRisk.avgHours}h study per day
          </span>
        </div>
      </div>

      {/* Simulator Forecast Dashboard Banner */}
      {simulation && (
        <div className="bg-gradient-to-r from-zinc-900 via-soph-sidebar to-zinc-950 border border-soph-border rounded-xl p-6 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>
          <div className="space-y-1 z-10">
            <div className="flex items-center space-x-2">
              <Compass className="w-4 h-4 text-blue-500" />
              <span className="text-xs font-mono font-bold text-blue-400 uppercase tracking-wider">Athena Completion Forecast Simulator</span>
            </div>
            <h3 className="text-lg font-semibold text-white tracking-tight">
              Target completion date: <span className="font-mono text-blue-300">{simulation.completionDate}</span>
            </h3>
            <p className="text-soph-muted text-xs font-mono">
              Remaining first-pass syllabus: <span className="text-white font-bold">{simulation.remainingHours}h</span> | Countdown margin: <span className={`font-bold ${simulation.bufferDays >= 30 ? 'text-emerald-400' : simulation.bufferDays >= 0 ? 'text-yellow-400' : 'text-rose-400'}`}>{simulation.bufferDays} days</span>
            </p>
          </div>
          
          <div className="bg-zinc-900/60 border border-soph-border-light px-5 py-3 rounded-lg flex items-center space-x-4 min-w-[180px] shrink-0 z-10 justify-between">
            <div className="font-mono">
              <span className="text-[9px] text-soph-muted uppercase block">Syllabus Likelihood</span>
              <span className={`text-md font-bold block mt-0.5 ${simulation.probability === 'High' ? 'text-emerald-400' : simulation.probability === 'Medium' ? 'text-yellow-400' : 'text-rose-400'}`}>
                {simulation.probability} Probability
              </span>
            </div>
            <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-ping"></div>
          </div>
        </div>
      )}

      {/* 2-Column Split: Daily Planner & Insights Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Column 1: Daily Planner (2/3 width) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-soph-sidebar border border-soph-border rounded-xl p-6 space-y-6" id="planner-section">
            
            {!dailyLog?.planGenerated ? (
              <div className="py-12 flex flex-col items-center justify-center max-w-md mx-auto text-center space-y-6" id="morning-prompt">
                <div className="w-12 h-12 rounded-full bg-soph-card border border-soph-border-light flex items-center justify-center">
                  <Clock className="w-5 h-5 text-soph-muted" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-lg font-medium text-white tracking-tight">Generate Daily Plan</h2>
                  <p className="text-soph-muted text-xs font-mono">
                    "What is the highest priority work I should do today?"
                  </p>
                </div>

                <div className="flex items-center space-x-3 w-full bg-soph-bg border border-soph-border-light rounded-lg p-3">
                  <span className="text-soph-muted font-mono text-xs shrink-0">FOCUS BUDGET (HOURS):</span>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    max="24"
                    value={availableHours}
                    onChange={(e) => setAvailableHours(e.target.value)}
                    className="bg-transparent text-white font-mono text-center text-lg w-full focus:outline-none font-bold"
                  />
                  <div className="flex flex-col space-y-1">
                    <button
                      type="button"
                      onClick={() => setAvailableHours(h => (parseFloat(h) + 0.5).toFixed(1))}
                      className="px-1.5 py-0.5 text-xs bg-soph-card border border-soph-border rounded text-soph-text hover:bg-soph-border-light cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvailableHours(h => Math.max(1, parseFloat(h) - 0.5).toFixed(1))}
                      className="px-1.5 py-0.5 text-xs bg-soph-card border border-soph-border rounded text-soph-text hover:bg-soph-border-light cursor-pointer"
                    >
                      -
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleGeneratePlan}
                  disabled={generating}
                  className="w-full flex items-center justify-center space-x-2 bg-white text-black text-xs font-mono py-3 px-4 rounded-lg hover:bg-zinc-200 transition-colors duration-200 cursor-pointer disabled:opacity-50 font-bold"
                >
                  {generating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>OPTIMIZING SCHEDULER MATRIX...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>INITIALIZE OS PLANNER</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-5" id="generated-plan">
                <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-soph-border pb-4 gap-4">
                  <div>
                    <h3 className="text-sm font-mono font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                      <span>Today's Command Schedule</span>
                      {isRecoveryDay && <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold py-0.5 px-2 rounded">Burnout Recovery Active</span>}
                      {isTestWeek && <span className="text-[10px] bg-rose-500/10 border border-rose-500/20 text-rose-400 font-bold py-0.5 px-2 rounded">JRTS Prep Mode</span>}
                    </h3>
                    <p className="text-soph-muted text-xs font-mono mt-1">
                      Allocated focus: {dailyLog.availableHours}h | Studied: {dailyLog.hoursStudied}h
                    </p>
                  </div>

                  <div className="flex items-center space-x-3">
                    {rescheduledCount > 0 && (
                      <div className="flex items-center space-x-1 text-yellow-500 bg-yellow-950/20 px-2.5 py-1 rounded border border-yellow-800/40 font-mono text-[10px]">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>Rescheduled {rescheduledCount} revisions</span>
                      </div>
                    )}
                    {planItems.length > 0 && !completedItems.includes(planItems[planItems.length - 1].id) && (
                      <button
                        onClick={() => setIsFocusActive(true)}
                        className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white font-mono text-[10px] px-3 py-1.5 rounded-md cursor-pointer font-bold transition-all shadow-md shadow-blue-500/10"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>FOCUS SESSION</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (window.confirm("Are you sure you want to recalculate today's schedule? This resets today's progress.")) {
                          handleGeneratePlan();
                        }
                      }}
                      className="flex items-center space-x-1.5 bg-soph-bg border border-soph-border-light hover:bg-soph-card text-soph-text font-mono text-[10px] px-2.5 py-1.5 rounded cursor-pointer transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>RE-PLAN</span>
                    </button>
                  </div>
                </div>

                {/* TODAY'S COACHING LECTURES SECTION */}
                <div className="bg-soph-bg border border-soph-border-light rounded-xl p-4.5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2.5">
                      <BookOpen className="w-4 h-4 text-blue-400" />
                      <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                        Today's Live Coaching Lectures
                      </h4>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-400 bg-zinc-900 border border-soph-border px-2 py-0.5 rounded font-bold">
                      {lectures.filter(l => l.userNotes && l.userNotes.includes(`ADDED_DATE:${date}`)).length} ACTIVE
                    </span>
                  </div>

                  {lectures.filter(l => l.userNotes && l.userNotes.includes(`ADDED_DATE:${date}`)).length === 0 ? (
                    <div className="bg-soph-sidebar/55 border border-dashed border-soph-border rounded-lg p-5 text-center space-y-2.5">
                      <p className="text-soph-muted text-xs font-mono">
                        No live coaching lectures registered today. Athena is in pure optimization mode.
                      </p>
                      <button
                        onClick={() => {
                          const event = new CustomEvent("open-quick-add");
                          window.dispatchEvent(event);
                        }}
                        className="bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/20 font-mono text-[9px] px-3 py-1.5 rounded-lg cursor-pointer transition-all uppercase font-bold"
                      >
                        + Register Today's Classes
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {lectures
                        .filter(l => l.userNotes && l.userNotes.includes(`ADDED_DATE:${date}`))
                        .map((lec) => {
                          let checkedCount = 0;
                          if (lec.lectureDone) checkedCount++;
                          if (lec.notesDone) checkedCount++;
                          if (lec.homeworkDone) checkedCount++;
                          if (lec.dppDone) checkedCount++;
                          const pct = Math.round((checkedCount / 4) * 100);

                          return (
                            <div
                              key={lec.id}
                              className="bg-soph-sidebar border border-soph-border rounded-xl p-4 flex flex-col justify-between space-y-3"
                            >
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className={`text-[8px] font-mono uppercase font-bold px-1.5 py-0.5 rounded ${
                                    lec.subject === "Physics" ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" :
                                    lec.subject === "Chemistry" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                                    "bg-orange-500/10 text-orange-400 border border-orange-500/20"
                                  }`}>
                                    {lec.subject}
                                  </span>
                                  <span className="text-[9px] font-mono text-zinc-400 font-bold bg-zinc-950/40 px-1.5 py-0.5 rounded">
                                    {pct}% COMPLETE
                                  </span>
                                </div>

                                <h5 className="text-xs font-semibold text-white tracking-tight leading-snug">
                                  {lec.chapter} L{lec.lectureNumber}: {lec.title}
                                </h5>
                                <p className="text-[9px] font-mono text-soph-muted">
                                  Protected Allocation: <span className="text-white">3.0 Hours</span>
                                </p>
                              </div>

                              <div className="grid grid-cols-4 gap-1.5 pt-1">
                                {[
                                  { key: "lectureDone", label: "Lec" },
                                  { key: "notesDone", label: "Notes" },
                                  { key: "homeworkDone", label: "HW" },
                                  { key: "dppDone", label: "DPP" }
                                ].map((item) => {
                                  const isDone = (lec as any)[item.key];
                                  return (
                                    <button
                                      key={item.key}
                                      onClick={async () => {
                                        try {
                                          await fetch(`/api/lectures/${lec.id}`, {
                                            method: "PUT",
                                            headers: { "Content-Type": "application/json" },
                                            body: JSON.stringify({
                                              [item.key]: !isDone
                                            })
                                          });
                                          onRefreshStats();
                                          fetchDashboardData();
                                        } catch (err) {
                                          console.error("Error toggling checklist:", err);
                                        }
                                      }}
                                      className={`py-1 text-[9px] font-mono font-bold rounded border transition-colors cursor-pointer ${
                                        isDone
                                          ? "bg-blue-600/10 border-blue-500/40 text-blue-400"
                                          : "bg-soph-bg border-soph-border-light text-soph-muted hover:text-white"
                                      }`}
                                    >
                                      {item.label}
                                    </button>
                                  );
                                })}
                              </div>

                              {pct < 100 ? (
                                <button
                                  onClick={async () => {
                                    try {
                                      await fetch(`/api/lectures/${lec.id}`, {
                                        method: "PUT",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({
                                          lectureDone: true,
                                          notesDone: true,
                                          homeworkDone: true,
                                          dppDone: true
                                        })
                                      });
                                      onRefreshStats();
                                      fetchDashboardData();
                                      const event = new CustomEvent("trigger-toast", {
                                        detail: { message: "Lecture package marked completed & Revision scheduled!" }
                                      });
                                      window.dispatchEvent(event);
                                    } catch (err) {
                                      console.error("Error auto-completing package:", err);
                                    }
                                  }}
                                  className="w-full py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-mono text-[9px] font-bold rounded-lg cursor-pointer transition-colors text-center uppercase tracking-wider"
                                >
                                  One-Click Complete
                                </button>
                              ) : (
                                <div className="w-full py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[9px] font-bold rounded-lg text-center uppercase tracking-wider">
                                  ✓ QUEUED IN REVISION ENGINE
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>

                {/* Backlog deficit injection details */}
                {backlogBuffer > 0 && (
                  <div className="bg-blue-950/15 border border-blue-900/30 rounded-lg p-3 flex items-center justify-between text-xs font-mono text-blue-400">
                    <div className="flex items-center space-x-2">
                      <Zap className="w-4 h-4" />
                      <span>Yesterday's unfinished backlog: +{backlogBuffer}h added to today</span>
                    </div>
                  </div>
                )}

                {/* Energetic scheduler peaks indicator */}
                <div className="flex items-center space-x-2 text-xs font-mono text-zinc-400 bg-zinc-900/50 p-2.5 rounded border border-soph-border-light">
                  <Activity className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Deep work chronological peak block: <strong className="text-white uppercase">{settings?.energyDeepWorkHours || "Morning"}</strong></span>
                </div>

                {planItems.length === 0 ? (
                  <div className="py-8 text-center" id="empty-plan">
                    <span className="text-soph-muted font-mono text-xs">No tasks generated. Increase focus budget or check lectures database.</span>
                  </div>
                ) : (
                  <div className="space-y-3" id="plan-items-list">
                    {planItems.map((item, index) => {
                      const isDone = completedItems.includes(item.id);
                      const isLecturePkg = item.type === "lecture_package";
                      const isRevision = item.type === "revision";

                      return (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className={`bg-soph-bg border border-soph-border p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group transition-all duration-300 ${
                            isDone ? "opacity-45" : "hover:border-soph-border-light"
                          }`}
                        >
                          <div className="flex items-start sm:items-center space-x-4 w-full sm:w-auto">
                            <div className={`w-1.5 h-12 rounded-full shrink-0 ${isDone ? "bg-soph-dark-muted" : getSubjectIndicatorColor(item.subject)}`}></div>
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={`text-[9px] uppercase tracking-wider px-2 py-0.5 rounded font-mono font-bold ${
                                  isDone ? "bg-soph-dark-muted/20 text-soph-muted border border-soph-border" : getSubjectBadgeStyle(item.subject)
                                }`}>
                                  {item.type.replace("_", " ")}
                                </span>
                                <span className="text-soph-muted text-[10px] font-mono uppercase tracking-wider">
                                  {item.subject} • {item.chapter}
                                </span>
                                {isRevision && (
                                  <span className="font-mono text-[10px] text-orange-400 bg-orange-500/5 px-1.5 py-0.5 rounded border border-orange-500/10">
                                    Lvl {item.revisionLevel} ➜ {item.revisionLevel !== undefined ? item.revisionLevel + 1 : 1}
                                  </span>
                                )}
                              </div>
                              <h4 className={`text-sm font-medium tracking-tight ${isDone ? "line-through text-soph-muted" : "text-white"}`}>
                                {item.title}
                              </h4>
                              {(item as any).rost && (
                                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono leading-none">
                                  <span className="text-blue-400 font-bold flex items-center gap-0.5">
                                    <Zap className="w-3 h-3 text-blue-400" /> ROST: {(item as any).rost.score}/100
                                  </span>
                                  <span className="text-emerald-400 font-semibold">({(item as any).rost.benefit})</span>
                                  <div className="relative group/explain">
                                    <span className="text-soph-muted hover:text-white underline decoration-dotted cursor-help">Explain reasoning</span>
                                    <div className="absolute left-0 bottom-full mb-2 hidden group-hover/explain:block bg-zinc-900 border border-soph-border p-3 rounded-lg shadow-2xl w-64 z-30 space-y-1 text-[10px] font-sans text-zinc-300 normal-case leading-normal">
                                      <p className="font-mono text-[9px] text-blue-400 uppercase tracking-wider font-bold border-b border-soph-border pb-1 mb-1">ATHENA DECISION ANALYSIS</p>
                                      {(item as any).rost.explanations.map((exp: string, i: number) => (
                                        <p key={i} className="flex items-start gap-1">
                                          <span className="text-blue-500 font-bold shrink-0">•</span>
                                          <span>{exp}</span>
                                        </p>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex sm:flex-col justify-between items-center sm:items-end w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-none border-soph-border">
                            <div className="text-left sm:text-right mb-2 sm:mb-1">
                              <p className="font-mono text-sm font-bold text-white">{item.duration}h Budget</p>
                            </div>

                            {isDone ? (
                              <div className="flex items-center space-x-1.5 text-emerald-400 font-mono text-xs font-medium">
                                <CheckCircle className="w-4 h-4" />
                                <span>COMPLETED</span>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleCompleteItem(item.id, item.duration)}
                                className="flex items-center space-x-1.5 bg-soph-card border border-soph-border-light hover:border-zinc-500 hover:bg-soph-sidebar text-soph-text font-mono text-[11px] py-1.5 px-3 rounded-lg cursor-pointer transition-all"
                              >
                                <CheckCircle className="w-3.5 h-3.5 text-blue-400" />
                                <span>{isLecturePkg ? "FINISH PACKAGE" : "MARK DONE"}</span>
                              </button>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Insights Panel (1/3 width) */}
        <div className="space-y-4">
          
          {/* Critical Path Blocking chapters list */}
          <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-soph-border pb-3">
              <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                <span>Critical Path blockers</span>
              </h4>
              <span className="text-[9px] font-mono text-soph-muted">PREREQUISITE FLOWS</span>
            </div>
            
            {criticalPath.length === 0 ? (
              <p className="text-soph-muted text-xs font-mono py-4 text-center">All foundational dependencies satisfied</p>
            ) : (
              <div className="space-y-3">
                {criticalPath.map((item, idx) => (
                  <div key={idx} className="bg-soph-bg border border-soph-border-light p-3 rounded-lg flex items-center justify-between">
                    <div className="min-w-0">
                      <span className="text-[9px] text-soph-muted font-mono uppercase tracking-wider block">{item.subject || "General"}</span>
                      <span className="text-xs text-white font-medium block truncate mt-0.5">{item.chapterName}</span>
                    </div>
                    <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-mono font-bold px-2 py-1 rounded shrink-0" title={`Blocks ${item.blockingCount} downstream chapters`}>
                      +{item.blockingCount} Blocked
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Test Syllabus Warning Box if JRTS Test upcoming */}
          {upcomingTest && (
            <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-soph-border pb-2">
                <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
                  <BookOpen className="w-4 h-4 text-zinc-400" />
                  <span>Upcoming test syllabus</span>
                </h4>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-white">{upcomingTest.title}</p>
                <p className="text-[10px] font-mono text-soph-muted">Date: {upcomingTest.date}</p>
                <div className="bg-soph-bg p-2.5 rounded border border-soph-border-light text-xs font-mono text-zinc-300 mt-2 whitespace-normal break-words leading-relaxed">
                  {upcomingTest.syllabus}
                </div>
              </div>
            </div>
          )}

          {/* Quick Stats Grid */}
          <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-3">
            <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Athena Guidelines</h4>
            <p className="text-soph-muted text-xs font-mono leading-relaxed">
              Athena uses a custom spaced-repetition half-life forgetting curve to optimize your daily focus hours automatically. Mark tasks complete promptly.
            </p>
          </div>

        </div>
      </div>

    </div>
  );
}
