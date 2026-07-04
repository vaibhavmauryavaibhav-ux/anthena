import React, { useState, useEffect } from "react";
import { 
  Brain, Send, Sparkles, Sliders, Map, Activity, BarChart3, Calendar, 
  Search, Download, Upload, Check, AlertTriangle, ShieldCheck, Flame, 
  BookOpen, Clock, Target, Compass, HelpCircle, ChevronRight, RefreshCw,
  Plus, CheckSquare, Trash2, ListTodo
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, RadialBarChart, RadialBar, Legend } from "recharts";
import { Lecture } from "../types";

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T12:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

interface MentorPageProps {
  date: string;
  lectures: Lecture[];
  onRefreshStats: () => void;
}

export default function MentorPage({ date, lectures, onRefreshStats }: MentorPageProps) {
  const [activeSubTab, setActiveSubTab] = useState<string>("console");

  // State for AI Console
  const [commandQuery, setCommandQuery] = useState<string>("");
  const [consoleLog, setConsoleLog] = useState<any[]>([]);
  const [isTyping, setIsTyping] = useState<boolean>(false);

  // State for AI Daily Brief
  const [dailyBrief, setDailyBrief] = useState<any>({
    focusHours: 8.5,
    prioritySubject: "Physics",
    priorityReason: "Electromagnetism represents 18% of JEE questions and is on your dependency critical path.",
    revisionOverdue: 3,
    upcomingTest: "JRTS-3 on Dec 12",
    confidence: 76,
    estimatedFinish: "2026-11-28"
  });

  // State for Evening Review
  const [eveningReview, setEveningReview] = useState({
    completedAll: true,
    hoursStudied: 8.0,
    confidence: 4,
    difficulty: "Medium",
    skippedNotes: ""
  });
  const [eveningSubmitted, setEveningSubmitted] = useState<boolean>(false);

  // State for Readiness & Knowledge Map
  const [readinessData, setReadinessData] = useState<any>(null);
  const [loadingReadiness, setLoadingReadiness] = useState<boolean>(true);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [searchMapQuery, setSearchMapQuery] = useState<string>("");

  // State for What-If Simulator
  const [simHours, setSimHours] = useState<number>(8);
  const [simMissedDays, setSimMissedDays] = useState<number>(5);
  const [simSpeedPhysics, setSimSpeedPhysics] = useState<number>(1.0);
  const [simSpeedChemistry, setSimSpeedChemistry] = useState<number>(1.0);
  const [simSpeedMaths, setSimSpeedMaths] = useState<number>(1.0);
  const [simGoalDate, setSimGoalDate] = useState<string>("2026-11-30");
  const [simResult, setSimResult] = useState<any>({
    finishDate: "2026-11-28",
    bufferDays: 14,
    probability: "High",
    completionRate: 100,
    remainingHours: 320
  });

  // State for Analytics
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState<boolean>(true);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState<boolean>(true);
  const [reports, setReports] = useState<any>(null);
  const [loadingReports, setLoadingReports] = useState<boolean>(true);

  // State for Universal Search
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchCategory, setSearchCategory] = useState<string>("all");

  // State for Backup
  const [backupJson, setBackupJson] = useState<string>("");
  const [backupRestoreMessage, setBackupRestoreMessage] = useState<string>("");

  // Fetch initial strategic data
  useEffect(() => {
    fetchReadiness();
    fetchAnalyticsAndRecommendations();
    fetchReports();
  }, [date, lectures]);

  // Handle What-If Simulation calculations live
  useEffect(() => {
    calculateLiveSimulation();
  }, [simHours, simMissedDays, simSpeedPhysics, simSpeedChemistry, simSpeedMaths, simGoalDate, lectures]);

  const fetchReadiness = async () => {
    try {
      setLoadingReadiness(true);
      const res = await fetch(`/api/mentor/readiness?date=${date}`);
      if (res.ok) {
        const data = await res.json();
        setReadinessData(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingReadiness(false);
    }
  };

  const fetchAnalyticsAndRecommendations = async () => {
    try {
      setLoadingAnalytics(true);
      setLoadingRecommendations(true);
      const resAnal = await fetch(`/api/mentor/analytics?date=${date}`);
      if (resAnal.ok) {
        const data = await resAnal.json();
        setAnalyticsData(data);
      }

      const resRec = await fetch(`/api/mentor/recommendations?date=${date}`);
      if (resRec.ok) {
        const data = await resRec.json();
        setRecommendations(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAnalytics(false);
      setLoadingRecommendations(false);
    }
  };

  const fetchReports = async () => {
    try {
      setLoadingReports(true);
      const res = await fetch(`/api/mentor/reports?date=${date}`);
      if (res.ok) {
        const data = await res.json();
        setReports(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingReports(false);
    }
  };

  const calculateLiveSimulation = () => {
    const pendingLecs = lectures.filter(l => l.status !== "completed");
    const totalRemainingHours = pendingLecs.reduce((sum, l) => {
      let speed = 1.0;
      if (l.subject.toLowerCase().includes("phys")) speed = simSpeedPhysics;
      else if (l.subject.toLowerCase().includes("chem")) speed = simSpeedChemistry;
      else speed = simSpeedMaths;
      
      return sum + (l.estimatedHours || 3.0) / speed;
    }, 0);

    const adjustedDailyHours = simHours;
    const daysNeeded = adjustedDailyHours > 0 ? Math.ceil(totalRemainingHours / adjustedDailyHours) : 0;
    const totalDaysNeeded = daysNeeded + simMissedDays;

    const currentSystemDate = new Date(date + "T12:00:00");
    const finish = new Date(currentSystemDate);
    finish.setDate(finish.getDate() + totalDaysNeeded);
    const finishDateStr = finish.toISOString().split("T")[0];

    const target = new Date(simGoalDate + "T12:00:00");
    const diffTime = target.getTime() - finish.getTime();
    const buffer = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let probability = "Medium";
    if (buffer > 20 && adjustedDailyHours >= 8.0) probability = "High";
    else if (buffer < 0 || adjustedDailyHours < 6.0) probability = "Low";

    setSimResult({
      finishDate: finishDateStr,
      bufferDays: buffer,
      probability,
      completionRate: Math.round(((lectures.length - pendingLecs.length) / (lectures.length || 1)) * 100),
      remainingHours: Math.round(totalRemainingHours)
    });
  };

  const handleSendCommand = async () => {
    if (!commandQuery.trim()) return;
    const userMsg = { role: "user", text: commandQuery };
    setConsoleLog(prev => [...prev, userMsg]);
    const originalQuery = commandQuery;
    setCommandQuery("");
    setIsTyping(true);

    try {
      const res = await fetch("/api/mentor/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: originalQuery, date })
      });
      if (res.ok) {
        const data = await res.json();
        setConsoleLog(prev => [...prev, { role: "athena", text: data.reply, actions: data.actions }]);
        onRefreshStats();
      } else {
        setConsoleLog(prev => [...prev, { role: "athena", text: "Error: strategic interpreter offline. Please try again." }]);
      }
    } catch (err) {
      setConsoleLog(prev => [...prev, { role: "athena", text: "Network error connecting to Athena central server." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleEveningSubmit = async () => {
    setIsTyping(true);
    try {
      // Rebuild plan using a command representation
      const query = `I completed today's tasks: ${eveningReview.completedAll ? "yes" : "no"}. I studied ${eveningReview.hoursStudied} hours. My confidence is ${eveningReview.confidence}/5. Difficulty was ${eveningReview.difficulty}. Skipped/Notes: ${eveningReview.skippedNotes}`;
      const res = await fetch("/api/mentor/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, date })
      });
      if (res.ok) {
        const data = await res.json();
        setEveningSubmitted(true);
        setConsoleLog(prev => [...prev, { role: "athena", text: `Evening review processed. tomorrow's planner has been adapted: ${data.reply}` }]);
        onRefreshStats();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsTyping(false);
    }
  };

  // Live universal search algorithm
  const handleUniversalSearch = (q: string) => {
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }

    const norm = q.toLowerCase();
    const results: any[] = [];

    // Search lectures
    lectures.forEach(l => {
      if (l.title.toLowerCase().includes(norm) || l.chapter.toLowerCase().includes(norm)) {
        results.push({
          id: `lec-${l.id}`,
          type: "Lecture",
          title: `${l.subject} // ${l.chapter} L${l.lectureNumber}`,
          subtitle: l.title,
          status: l.status,
          detail: `Confidence: ${l.confidenceScore}/5, Mistakes logged: ${l.mistakeCount}`
        });
      }
      if (l.userNotes.toLowerCase().includes(norm)) {
        results.push({
          id: `note-${l.id}`,
          type: "User Notes",
          title: `Personal Notes in ${l.chapter}`,
          subtitle: l.userNotes,
          status: "saved",
          detail: `Linked to lecture: ${l.title}`
        });
      }
    });

    // Search strategic recommendations
    recommendations.forEach(r => {
      if (r.title.toLowerCase().includes(norm) || r.reason.toLowerCase().includes(norm)) {
        results.push({
          id: `rec-${r.type}`,
          type: "Recommendation",
          title: r.title,
          subtitle: r.reason,
          status: r.severity,
          detail: r.recommendation
        });
      }
    });

    // Filter by category
    const filtered = searchCategory === "all" ? results : results.filter(r => r.type.toLowerCase().includes(searchCategory.slice(0, 4)));
    setSearchResults(filtered);
  };

  // Backup and Restore Actions
  const handleExportBackup = async () => {
    try {
      const res = await fetch("/api/mentor/backup");
      if (res.ok) {
        const data = await res.json();
        const json = JSON.stringify(data, null, 2);
        setBackupJson(json);

        // Download file flow
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `athena_backup_${date}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRestoreBackup = async () => {
    if (!backupJson.trim()) {
      setBackupRestoreMessage("Please paste backup JSON first.");
      return;
    }
    try {
      const backup = JSON.parse(backupJson);
      const res = await fetch("/api/mentor/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ backup })
      });
      if (res.ok) {
        setBackupRestoreMessage("Database restored successfully! Rebuilding page state...");
        onRefreshStats();
        setTimeout(() => setBackupRestoreMessage(""), 3000);
      } else {
        setBackupRestoreMessage("Restore failed. Verify JSON format.");
      }
    } catch (err) {
      setBackupRestoreMessage("Invalid JSON format.");
    }
  };

  // Render SVG interactive map
  const renderKnowledgeGraph = () => {
    if (!readinessData) return <div className="text-center text-soph-muted font-mono p-12">No graph data found.</div>;

    const subjects = ["Physics", "Chemistry", "Mathematics"];
    const graphWidth = 800;
    const graphHeight = 400;

    // Build hierarchical visual nodes
    const nodes: any[] = [];
    const connections: any[] = [];

    // Add subject root nodes
    subjects.forEach((sub, sIdx) => {
      const subX = 100;
      const subY = 100 + sIdx * 100;
      nodes.push({
        id: sub,
        label: sub,
        type: "subject",
        x: subX,
        y: subY,
        color: sub === "Physics" ? "text-cyan-400 border-cyan-400" : (sub === "Chemistry" ? "text-emerald-400 border-emerald-400" : "text-indigo-400 border-indigo-400"),
        data: readinessData.subjectScores[sub]
      });

      // Add chapter nodes
      const chScores = readinessData.chapterScores.filter((c: any) => c.subject === sub);
      chScores.forEach((ch: any, cIdx: number) => {
        const chX = 350 + (cIdx % 2) * 100;
        const chY = 50 + sIdx * 110 + (cIdx * 50) % 150;
        const chNodeId = `${sub}-${ch.chapterName}`;
        
        nodes.push({
          id: chNodeId,
          label: ch.chapterName,
          type: "chapter",
          x: chX,
          y: chY,
          color: ch.readiness >= 75 ? "text-green-400 border-green-500/30 bg-green-500/10" : (ch.readiness >= 50 ? "text-yellow-400 border-yellow-500/30 bg-yellow-500/10" : "text-rose-400 border-rose-500/30 bg-rose-500/10"),
          data: ch
        });

        // Connection from subject to chapter
        connections.push({
          from: { x: subX, y: subY },
          to: { x: chX, y: chY },
          color: sub === "Physics" ? "stroke-cyan-500/20" : (sub === "Chemistry" ? "stroke-emerald-500/20" : "stroke-indigo-500/20")
        });
      });
    });

    return (
      <div className="relative border border-soph-border bg-soph-sidebar/50 rounded-xl overflow-hidden p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Compass className="w-4 h-4 text-blue-500" />
            <h4 className="text-xs font-mono font-bold text-white uppercase">Interactive Knowledge Dependency Graph</h4>
          </div>
          <span className="text-[10px] font-mono text-soph-muted uppercase">Click node to expand details</span>
        </div>

        <div className="overflow-x-auto">
          <svg width={graphWidth} height={graphHeight} className="mx-auto select-none bg-[#0a0a0c] rounded-lg">
            <defs>
              <linearGradient id="glowing" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#1e40af" stopOpacity="0.2" />
                <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#1e40af" stopOpacity="0.2" />
              </linearGradient>
            </defs>

            {/* Connections */}
            {connections.map((c, idx) => (
              <path
                key={`path-${idx}`}
                d={`M ${c.from.x} ${c.from.y} C ${(c.from.x + c.to.x) / 2} ${c.from.y}, ${(c.from.x + c.to.x) / 2} ${c.to.y}, ${c.to.x} ${c.to.y}`}
                fill="none"
                className={`${c.color} stroke-2 transition-all duration-300`}
              />
            ))}

            {/* Nodes */}
            {nodes.map((node) => (
              <g 
                key={node.id} 
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => setSelectedNode(node)}
                className="cursor-pointer group"
              >
                <circle 
                  r={node.type === "subject" ? 18 : 12} 
                  className="fill-soph-card stroke-soph-border group-hover:stroke-blue-500 group-hover:fill-zinc-800 transition-all duration-200" 
                />
                <text
                  textAnchor="middle"
                  y={node.type === "subject" ? 4 : 3}
                  className="text-[10px] font-mono fill-zinc-300 pointer-events-none"
                >
                  {node.label.slice(0, 3).toUpperCase()}
                </text>
                <text
                  x={node.type === "subject" ? 24 : 18}
                  y={4}
                  className="text-[9px] font-mono fill-soph-muted hidden group-hover:block transition-all duration-200"
                >
                  {node.label} ({node.type === "subject" ? `${node.data?.readiness || 0}%` : `${node.data?.readiness || 0}% Readiness`})
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* Selected Node Overlay Details */}
        <AnimatePresence>
          {selectedNode && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-4 p-4 bg-soph-card border border-soph-border-light rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div>
                <span className="text-[9px] font-mono text-blue-400 uppercase tracking-widest block mb-1">
                  KNOWLEDGE PATH // {selectedNode.type.toUpperCase()}
                </span>
                <h5 className="text-sm font-mono font-bold text-white">{selectedNode.label}</h5>
                <p className="text-xs text-soph-muted mt-1">
                  {selectedNode.type === "subject" 
                    ? `Aggregate Subject Readiness Score of ${selectedNode.data?.readiness || 0}%. Requires focus on weaker prerequisite chains.`
                    : `Syllabus Completion Rate: ${selectedNode.data?.completionRate || 0}%, Forgetting curve retention health: ${selectedNode.data?.avgHealth || 0}% with ${selectedNode.data?.mistakeCount || 0} active exam mistakes logged.`
                  }
                </p>
              </div>

              <div className="flex items-center space-x-3 shrink-0">
                <div className="bg-soph-sidebar border border-soph-border px-4 py-2 rounded-lg text-center">
                  <p className="text-[8px] font-mono text-soph-muted">JEE READINESS</p>
                  <p className={`text-lg font-mono font-bold ${
                    (selectedNode.data?.readiness || selectedNode.data?.overallHealth || 0) >= 75 ? "text-green-400" : "text-yellow-400"
                  }`}>
                    {selectedNode.data?.readiness || selectedNode.data?.overallHealth || 0}%
                  </p>
                </div>

                <button 
                  onClick={() => setSelectedNode(null)} 
                  className="p-1.5 hover:bg-soph-card border border-soph-border text-soph-muted hover:text-white rounded-md text-xs font-mono transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  // Error counts chart data
  const getErrorChartData = () => {
    if (!analyticsData) return [];
    return [
      { name: "Conceptual", count: analyticsData.mistakeCounts.Conceptual, fill: "#3b82f6" },
      { name: "Formula", count: analyticsData.mistakeCounts.Formula, fill: "#10b981" },
      { name: "Calculation", count: analyticsData.mistakeCounts.Calculation, fill: "#f59e0b" },
      { name: "Memory", count: analyticsData.mistakeCounts.Memory, fill: "#ec4899" },
      { name: "Visualization", count: analyticsData.mistakeCounts.Visualization, fill: "#8b5cf6" },
    ];
  };

  return (
    <div className="w-full flex flex-col space-y-8 pb-12">
      
      {/* Header Info Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-soph-border pb-6">
        <div>
          <div className="flex items-center space-x-3 mb-1">
            <div className="p-1.5 bg-blue-600/10 border border-blue-500/20 rounded-md">
              <Brain className="w-5 h-5 text-blue-500 animate-pulse" />
            </div>
            <h2 className="text-xl font-mono font-bold tracking-tight text-white uppercase">Athena AI Mentor</h2>
          </div>
          <p className="text-xs text-soph-muted">
            Strategic Academic advisor monitoring your syllabus progress, revision health, PYQs, and exam weightage.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-soph-sidebar border border-soph-border p-1 rounded-lg">
          {["console", "readiness", "whatif", "analytics", "search"].map((sub) => (
            <button
              key={sub}
              onClick={() => setActiveSubTab(sub)}
              className={`px-3 py-1.5 rounded-md text-[10px] font-mono tracking-wide uppercase transition-all duration-200 cursor-pointer ${
                activeSubTab === sub 
                  ? "bg-soph-card border border-soph-border-light text-white" 
                  : "text-soph-muted hover:text-zinc-300"
              }`}
            >
              {sub === "console" ? "Command Center" : (sub === "readiness" ? "Readiness Map" : (sub === "whatif" ? "What If" : (sub === "search" ? "Search / Backups" : "Analytics")))}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid Panels based on Active Sub Tab */}
      <AnimatePresence mode="wait">
        {activeSubTab === "console" && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            {/* Left Hand: Interactive AI Console & Evening Review */}
            <div className="lg:col-span-8 flex flex-col space-y-8">
              
              {/* Permanent Console Shell */}
              <div className="border border-soph-border bg-soph-sidebar/50 rounded-xl overflow-hidden flex flex-col h-[400px]">
                <div className="px-5 py-3 border-b border-soph-border flex items-center justify-between bg-soph-sidebar/80">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                    <span className="text-[10px] font-mono font-bold tracking-wider text-white uppercase">ATHENA_SECURE_NLP_CON_V4.0</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-[8px] font-mono text-emerald-500 font-bold uppercase">LIVE ENG_SECURE</span>
                  </div>
                </div>

                {/* Console Log Area */}
                <div className="flex-1 p-5 overflow-y-auto space-y-4 font-mono text-xs">
                  <div className="p-3 bg-blue-500/5 border border-blue-500/10 rounded-lg text-soph-muted leading-relaxed">
                    Welcome to Athena Command Shell. Tweak hours, report fatigue, reschedule syllabus elements, or request performance indicators directly via natural language commands.
                    <br />
                    <span className="text-blue-400 mt-2 block">Try: "I only have 5 hours today" or "I feel burned out" or "Focus on Physics"</span>
                  </div>

                  {consoleLog.map((log, idx) => (
                    <div key={idx} className={`flex flex-col space-y-1.5 ${log.role === "user" ? "items-end" : "items-start"}`}>
                      <span className="text-[9px] text-soph-muted uppercase">{log.role === "user" ? "STUDENT // CON" : "ATHENA // MENTOR"}</span>
                      <div className={`p-3 rounded-lg max-w-[85%] leading-relaxed ${
                        log.role === "user" 
                          ? "bg-blue-600/10 border border-blue-500/20 text-white" 
                          : "bg-soph-card border border-soph-border-light text-zinc-200"
                      }`}>
                        {log.text}
                        {log.actions && log.actions.length > 0 && (
                          <div className="mt-2.5 pt-2 border-t border-soph-border flex flex-wrap gap-1.5">
                            {log.actions.map((act: any, aIdx: number) => (
                              <span key={aIdx} className="bg-blue-600/20 border border-blue-500/30 text-blue-400 text-[8px] uppercase px-1.5 py-0.5 rounded">
                                {act.type}: {JSON.stringify(act.params)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {isTyping && (
                    <div className="text-soph-muted animate-pulse font-mono text-[10px] flex items-center space-x-1">
                      <RefreshCw className="w-3 h-3 animate-spin text-blue-500" />
                      <span>Athena is computing score improvement path...</span>
                    </div>
                  )}
                </div>

                {/* Console input row */}
                <div className="p-3.5 border-t border-soph-border bg-soph-sidebar/80 flex items-center space-x-2">
                  <input
                    type="text"
                    value={commandQuery}
                    onChange={(e) => setCommandQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendCommand()}
                    placeholder="Ask Athena (e.g. Skip today's lectures, Move organic to next week...)"
                    className="flex-1 bg-soph-card border border-soph-border-light rounded-lg px-3 py-2 text-xs font-mono text-white placeholder-soph-muted focus:outline-none focus:border-blue-500 transition-colors"
                  />
                  <button
                    onClick={handleSendCommand}
                    className="p-2 bg-blue-600 hover:bg-blue-500 border border-blue-500 text-white rounded-lg cursor-pointer transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Evening Review form block */}
              <div className="border border-soph-border bg-soph-card rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <ListTodo className="w-4 h-4 text-emerald-500" />
                    <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Strategic Evening Progress Audit</h3>
                  </div>
                  <span className="text-[9px] font-mono text-soph-muted uppercase">Updates tomorrow's plan dynamic loads</span>
                </div>

                {eveningSubmitted ? (
                  <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-lg text-center font-mono text-xs text-emerald-400">
                    <Check className="w-6 h-6 mx-auto mb-2 text-emerald-500" />
                    Evening review submitted successfully. Athena has re-budgeted tomorrow's lecture/practice ratios to avoid burnout and resolve missed items.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-3.5">
                      <label className="text-[10px] font-mono text-soph-muted uppercase tracking-wider block">Did you complete all today's items?</label>
                      <div className="flex items-center space-x-4">
                        <button
                          onClick={() => setEveningReview(prev => ({ ...prev, completedAll: true }))}
                          className={`flex-1 py-1.5 rounded border text-[10px] font-mono uppercase cursor-pointer transition-colors ${
                            eveningReview.completedAll 
                              ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400" 
                              : "border-soph-border text-soph-muted"
                          }`}
                        >
                          Complete Success
                        </button>
                        <button
                          onClick={() => setEveningReview(prev => ({ ...prev, completedAll: false }))}
                          className={`flex-1 py-1.5 rounded border text-[10px] font-mono uppercase cursor-pointer transition-colors ${
                            !eveningReview.completedAll 
                              ? "bg-amber-500/10 border-amber-500/40 text-amber-400" 
                              : "border-soph-border text-soph-muted"
                          }`}
                        >
                          Had Skipped Items
                        </button>
                      </div>

                      <div>
                        <label className="text-[10px] font-mono text-soph-muted uppercase tracking-wider block mb-1">Actual hours studied today</label>
                        <input
                          type="number"
                          step="0.5"
                          value={eveningReview.hoursStudied}
                          onChange={(e) => setEveningReview(prev => ({ ...prev, hoursStudied: parseFloat(e.target.value) || 0 }))}
                          className="w-full bg-soph-sidebar border border-soph-border-light rounded px-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-3.5">
                      <div>
                        <label className="text-[10px] font-mono text-soph-muted uppercase tracking-wider block mb-1 font-bold">Difficulty of studied modules</label>
                        <select
                          value={eveningReview.difficulty}
                          onChange={(e) => setEveningReview(prev => ({ ...prev, difficulty: e.target.value }))}
                          className="w-full bg-soph-sidebar border border-soph-border-light rounded px-3 py-1.5 text-xs font-mono text-white focus:outline-none"
                        >
                          <option>Easy</option>
                          <option>Medium</option>
                          <option>Hard</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-mono text-soph-muted uppercase tracking-wider block mb-1">Add details of any skipped items</label>
                        <input
                          type="text"
                          value={eveningReview.skippedNotes}
                          onChange={(e) => setEveningReview(prev => ({ ...prev, skippedNotes: e.target.value }))}
                          placeholder="e.g. Skipped Magnetism L3 homework"
                          className="w-full bg-soph-sidebar border border-soph-border-light rounded px-3 py-1.5 text-xs font-mono text-white placeholder-soph-dark-muted focus:outline-none"
                        />
                      </div>

                      <button
                        onClick={handleEveningReviewSubmit}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg cursor-pointer font-mono text-xs uppercase font-bold transition-all"
                      >
                        Submit Review & Rebuild Plan
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Hand Sidebar: AI Daily Brief */}
            <div className="lg:col-span-4 flex flex-col space-y-6">
              
              <div className="border border-soph-border bg-soph-card rounded-xl p-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-600/5 rounded-full blur-2xl"></div>
                
                <div className="flex items-center space-x-2 mb-4 border-b border-soph-border pb-3">
                  <Sparkles className="w-4 h-4 text-blue-500" />
                  <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Athena Daily Brief</h3>
                </div>

                <div className="space-y-4 font-mono text-xs">
                  <div className="flex justify-between items-center bg-soph-sidebar/50 p-2.5 rounded-lg border border-soph-border">
                    <span className="text-soph-muted uppercase text-[10px]">Today's Focus</span>
                    <span className="text-white font-bold">{dailyBrief.focusHours} Hours</span>
                  </div>

                  <div className="flex justify-between items-center bg-soph-sidebar/50 p-2.5 rounded-lg border border-soph-border">
                    <span className="text-soph-muted uppercase text-[10px]">Strategic Priority</span>
                    <span className="text-blue-400 font-bold uppercase">{dailyBrief.prioritySubject}</span>
                  </div>

                  <div className="bg-soph-sidebar/50 p-3 rounded-lg border border-soph-border leading-relaxed text-soph-muted">
                    <p className="text-[9px] uppercase font-bold text-zinc-300 mb-1">Reason / Critical Path</p>
                    {dailyBrief.priorityReason}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-soph-sidebar/50 p-2.5 rounded-lg border border-soph-border">
                      <p className="text-[8px] text-soph-muted uppercase mb-1">Revision Debt</p>
                      <p className="text-sm text-yellow-500 font-bold">{dailyBrief.revisionOverdue} Overdue</p>
                    </div>
                    <div className="bg-soph-sidebar/50 p-2.5 rounded-lg border border-soph-border">
                      <p className="text-[8px] text-soph-muted uppercase mb-1">Upcoming Test</p>
                      <p className="text-[10px] text-zinc-300 font-bold truncate">{dailyBrief.upcomingTest}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-soph-sidebar/50 p-2.5 rounded-lg border border-soph-border">
                      <p className="text-[8px] text-soph-muted uppercase mb-1">Estimated Finish</p>
                      <p className="text-[10px] text-zinc-300 font-bold">{dailyBrief.estimatedFinish}</p>
                    </div>
                    <div className="bg-soph-sidebar/50 p-2.5 rounded-lg border border-soph-border">
                      <p className="text-[8px] text-soph-muted uppercase mb-1">Retention Health</p>
                      <p className="text-sm text-green-400 font-bold">{dailyBrief.confidence}%</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Achievements panel */}
              <div className="border border-soph-border bg-soph-card rounded-xl p-5">
                <div className="flex items-center space-x-2 mb-4 border-b border-soph-border pb-3">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Academic Achievements</h3>
                </div>

                <div className="space-y-3">
                  {[
                    { label: "100 Lecture Packages", done: true, desc: "Successfully completed core syllabus units" },
                    { label: "1000 Study Hours", done: true, desc: "Total focused logged time on curriculum" },
                    { label: "50 Consecutive Days", done: false, desc: "Active consistency streaks (Current: 14d)" },
                    { label: "Revision Debt Zero", done: false, desc: "All spaced-repetition lectures up to date" },
                  ].map((ach, idx) => (
                    <div key={idx} className="flex items-start space-x-2.5">
                      <div className={`p-1 rounded-sm shrink-0 mt-0.5 ${
                        ach.done ? "bg-green-500/10 text-green-400" : "bg-soph-sidebar text-soph-muted"
                      }`}>
                        <Check className="w-3 h-3" />
                      </div>
                      <div className="font-mono text-xs">
                        <p className={`font-bold ${ach.done ? "text-zinc-200" : "text-soph-muted"}`}>{ach.label}</p>
                        <p className="text-[10px] text-soph-muted mt-0.5">{ach.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </motion.div>
        )}

        {activeSubTab === "readiness" && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col space-y-8"
          >
            {/* Overall & Subject Readiness Cards */}
            {loadingReadiness ? (
              <div className="text-center font-mono text-soph-muted py-12 flex items-center justify-center space-x-2">
                <RefreshCw className="w-4 h-4 animate-spin text-blue-500" />
                <span>Scanning JEE readiness database index...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Gauge Left side */}
                <div className="lg:col-span-4 border border-soph-border bg-soph-card rounded-xl p-6 flex flex-col justify-between">
                  <div>
                    <span className="text-[9px] font-mono text-blue-400 uppercase tracking-widest block mb-1">AGGREGATE STANDING</span>
                    <h3 className="text-sm font-mono font-bold text-white uppercase mb-4">Overall JEE Readiness</h3>
                  </div>

                  {/* Circular/Radial representation of overall score */}
                  <div className="relative w-40 h-40 mx-auto my-4 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="40" className="stroke-soph-border" strokeWidth="8" fill="none" />
                      <circle 
                        cx="50" 
                        cy="50" 
                        r="40" 
                        className="stroke-blue-600 transition-all duration-1000" 
                        strokeWidth="8" 
                        fill="none" 
                        strokeDasharray={251.2}
                        strokeDashoffset={251.2 - (251.2 * (readinessData?.overallReadiness || 0)) / 100}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute text-center">
                      <p className="text-3xl font-mono font-bold text-white leading-none">{readinessData?.overallReadiness || 0}</p>
                      <p className="text-[8px] font-mono text-soph-muted uppercase mt-1">PERCENTILE PREP</p>
                    </div>
                  </div>

                  <div className="font-mono text-[10px] text-soph-muted leading-relaxed text-center">
                    Readiness computed across mock scores ({readinessData?.testAvgScore || 0}% avg), PYQ completion logs, forgetting curves, and mistakes penalties.
                  </div>
                </div>

                {/* Subject breakdowns Right side */}
                <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                  {readinessData && Object.entries(readinessData.subjectScores).map(([sub, data]: [string, any]) => (
                    <div key={sub} className="border border-soph-border bg-soph-card rounded-xl p-5 flex flex-col justify-between">
                      <div>
                        <span className="text-[8px] font-mono text-soph-muted uppercase block mb-1">CORE DISCIPLINE</span>
                        <h4 className="text-xs font-mono font-bold text-white uppercase">{sub}</h4>
                      </div>

                      <div className="my-6">
                        <div className="flex justify-between items-baseline mb-1">
                          <span className="text-xs font-mono font-bold text-white">{data.readiness}% Readiness</span>
                          <span className="text-[9px] font-mono text-soph-muted">Target: 85%+</span>
                        </div>
                        <div className="w-full bg-soph-sidebar h-2 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              data.readiness >= 75 ? "bg-green-500" : (data.readiness >= 55 ? "bg-yellow-500" : "bg-rose-500")
                            }`}
                            style={{ width: `${data.readiness}%` }}
                          ></div>
                        </div>
                      </div>

                      <div className="space-y-1.5 border-t border-soph-border pt-3 font-mono text-[9px] text-soph-muted">
                        <div className="flex justify-between">
                          <span>COMPLETED LECTURES</span>
                          <span className="text-zinc-300">
                            {data.chapters.filter((c: any) => c.completionRate >= 100).length} Chapters
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>HEALTHY BLOCKS</span>
                          <span className="text-zinc-300">
                            {data.chapters.filter((c: any) => c.avgHealth >= 70).length} Chapters
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive Knowledge Graph element */}
            {renderKnowledgeGraph()}
          </motion.div>
        )}

        {activeSubTab === "whatif" && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            {/* Simulator Inputs left side */}
            <div className="lg:col-span-5 border border-soph-border bg-soph-card rounded-xl p-6 flex flex-col space-y-6">
              <div>
                <span className="text-[9px] font-mono text-blue-400 uppercase tracking-widest block mb-1">STRATEGIC FORECASTING</span>
                <h3 className="text-sm font-mono font-bold text-white uppercase">Syllabus Completion What-If Engine</h3>
              </div>

              {/* Sliders */}
              <div className="space-y-4 font-mono text-xs">
                
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-soph-muted uppercase">Daily Study Hours Target</span>
                    <span className="text-white font-bold">{simHours} Hours</span>
                  </div>
                  <input
                    type="range"
                    min="3"
                    max="14"
                    step="0.5"
                    value={simHours}
                    onChange={(e) => setSimHours(parseFloat(e.target.value))}
                    className="w-full accent-blue-500 bg-soph-sidebar rounded-lg appearance-none h-1.5 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-soph-muted uppercase">Anticipated Missed Days (Sick/Holidays)</span>
                    <span className="text-white font-bold">{simMissedDays} Days</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="30"
                    value={simMissedDays}
                    onChange={(e) => setSimMissedDays(parseInt(e.target.value))}
                    className="w-full accent-blue-500 bg-soph-sidebar rounded-lg appearance-none h-1.5 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-soph-muted uppercase">Physics Lecture Study Speed</span>
                    <span className="text-white font-bold">{simSpeedPhysics}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={simSpeedPhysics}
                    onChange={(e) => setSimSpeedPhysics(parseFloat(e.target.value))}
                    className="w-full accent-blue-500 bg-soph-sidebar rounded-lg appearance-none h-1.5 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-soph-muted uppercase">Chemistry Lecture Study Speed</span>
                    <span className="text-white font-bold">{simSpeedChemistry}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={simSpeedChemistry}
                    onChange={(e) => setSimSpeedChemistry(parseFloat(e.target.value))}
                    className="w-full accent-blue-500 bg-soph-sidebar rounded-lg appearance-none h-1.5 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-soph-muted uppercase">Mathematics Lecture Study Speed</span>
                    <span className="text-white font-bold">{simSpeedMaths}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={simSpeedMaths}
                    onChange={(e) => setSimSpeedMaths(parseFloat(e.target.value))}
                    className="w-full accent-blue-500 bg-soph-sidebar rounded-lg appearance-none h-1.5 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-soph-muted uppercase tracking-wider block mb-1">Goal Completion Date</label>
                  <input
                    type="date"
                    value={simGoalDate}
                    onChange={(e) => setSimGoalDate(e.target.value)}
                    className="w-full bg-soph-sidebar border border-soph-border-light rounded px-3 py-1.5 text-xs text-white"
                  />
                </div>

              </div>
            </div>

            {/* Simulated Outputs & Goal Scenarios right side */}
            <div className="lg:col-span-7 flex flex-col space-y-6">
              
              {/* Output summary */}
              <div className="border border-soph-border bg-soph-sidebar/50 rounded-xl p-5 grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-soph-card border border-soph-border p-3 rounded-lg text-center font-mono">
                  <p className="text-[8px] text-soph-muted uppercase">ESTIMATED FINISH</p>
                  <p className="text-sm text-white font-bold mt-1">{simResult.finishDate}</p>
                </div>

                <div className="bg-soph-card border border-soph-border p-3 rounded-lg text-center font-mono">
                  <p className="text-[8px] text-soph-muted uppercase">BUFFER DAYS</p>
                  <p className={`text-sm font-bold mt-1 ${simResult.bufferDays >= 0 ? "text-green-400" : "text-rose-400"}`}>
                    {simResult.bufferDays} Days
                  </p>
                </div>

                <div className="bg-soph-card border border-soph-border p-3 rounded-lg text-center font-mono">
                  <p className="text-[8px] text-soph-muted uppercase">REMAINING HOURS</p>
                  <p className="text-sm text-white font-bold mt-1">{simResult.remainingHours} hrs</p>
                </div>

                <div className="bg-soph-card border border-soph-border p-3 rounded-lg text-center font-mono">
                  <p className="text-[8px] text-soph-muted uppercase">COMPLETION PROBABILITY</p>
                  <p className={`text-sm font-bold mt-1 uppercase ${
                    simResult.probability === "High" ? "text-green-400" : (simResult.probability === "Medium" ? "text-yellow-400" : "text-rose-400")
                  }`}>
                    {simResult.probability}
                  </p>
                </div>
              </div>

              {/* Goal Simulator side by side comparisons */}
              <div className="border border-soph-border bg-soph-card rounded-xl p-5">
                <div className="flex items-center space-x-2 mb-4 border-b border-soph-border pb-3">
                  <Sliders className="w-4 h-4 text-indigo-400" />
                  <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Goal Comparison Scenarios</h3>
                </div>

                <div className="space-y-4 font-mono text-xs">
                  {[
                    { label: "Scenario A: High Commitment", hours: 10, speed: "Fast track finish", color: "text-green-400" },
                    { label: "Scenario B: Standard Target (Current)", hours: 8, speed: "Steady paced buffer", color: "text-blue-400" },
                    { label: "Scenario C: Reduced Allocation", hours: 6, speed: "Late finish danger", color: "text-rose-400" },
                  ].map((scen, idx) => {
                    const days = scen.hours > 0 ? Math.ceil(simResult.remainingHours / scen.hours) : 0;
                    const compDate = addDays(date, days + simMissedDays);
                    return (
                      <div key={idx} className="flex justify-between items-center bg-soph-sidebar/50 p-3 rounded-lg border border-soph-border">
                        <div>
                          <p className="font-bold text-zinc-200">{scen.label}</p>
                          <p className="text-[9px] text-soph-muted mt-0.5">{scen.speed} @ {scen.hours} hrs/day</p>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold ${scen.color}`}>{compDate}</p>
                          <p className="text-[8px] text-soph-muted mt-0.5">Finish Date</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          </motion.div>
        )}

        {activeSubTab === "analytics" && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col space-y-8"
          >
            {/* Recommendations & Spaced Repetition Debt */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Recommendations list */}
              <div className="lg:col-span-7 border border-soph-border bg-soph-card rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-2 mb-4 border-b border-soph-border pb-3">
                    <Sparkles className="w-4 h-4 text-blue-400" />
                    <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Athena Strategic Advisories</h3>
                  </div>

                  {loadingRecommendations ? (
                    <div className="text-center font-mono text-soph-muted py-8">Computing dependency risks...</div>
                  ) : (
                    <div className="space-y-4">
                      {recommendations.length === 0 ? (
                        <div className="text-center text-soph-muted font-mono py-8">Your foundation health is perfect. No warnings logged.</div>
                      ) : (
                        recommendations.map((rec, idx) => (
                          <div key={idx} className="flex items-start space-x-3 bg-soph-sidebar/50 p-3.5 rounded-lg border border-soph-border">
                            <div className={`p-1 rounded shrink-0 mt-0.5 ${
                              rec.severity === "high" ? "bg-rose-500/10 text-rose-400" : (rec.severity === "medium" ? "bg-yellow-500/10 text-yellow-400" : "bg-blue-500/10 text-blue-400")
                            }`}>
                              <AlertTriangle className="w-3.5 h-3.5" />
                            </div>
                            <div className="font-mono text-xs">
                              <span className="text-[8px] uppercase px-1.5 py-0.5 rounded bg-soph-card border border-soph-border text-soph-muted">
                                {rec.category} // {rec.subject}
                              </span>
                              <h4 className="font-bold text-white mt-1.5">{rec.title}</h4>
                              <p className="text-[10px] text-soph-muted mt-1 leading-relaxed">{rec.reason}</p>
                              <p className="text-[10px] text-blue-400 mt-2 font-semibold">Athena recommendation: {rec.recommendation}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Error Heatmap (Mistake distribution bar chart) */}
              <div className="lg:col-span-5 border border-soph-border bg-soph-card rounded-xl p-6">
                <div className="flex items-center space-x-2 mb-4 border-b border-soph-border pb-3">
                  <BarChart3 className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Mistakes Clustering (Error Heatmap)</h3>
                </div>

                {loadingAnalytics ? (
                  <div className="text-center font-mono text-soph-muted py-8">Aggregating mistake clusters...</div>
                ) : (
                  <div className="h-[250px] w-full font-mono text-[9px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={getErrorChartData()} layout="vertical">
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" stroke="#71717a" tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: "#18181b", borderColor: "#1f1f23", fontSize: "10px", fontFamily: "monospace" }} />
                        <Bar dataKey="count" radius={4}>
                          {getErrorChartData().map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Learned speeds & Smart Insights */}
            {analyticsData && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Time intelligence */}
                <div className="border border-soph-border bg-soph-card rounded-xl p-6">
                  <div className="flex items-center space-x-2 mb-4 border-b border-soph-border pb-3">
                    <Clock className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Curriculum Time Intelligence</h3>
                  </div>
                  <div className="space-y-4 font-mono text-xs">
                    <p className="text-soph-muted leading-relaxed mb-4">
                      Athena systematically learns your real studying durations. These are used inside scheduler calibrations to avoid backlog creation.
                    </p>
                    <div className="grid grid-cols-3 gap-4">
                      {Object.entries(analyticsData.learnedSpeeds).map(([sub, hours]: [string, any]) => (
                        <div key={sub} className="bg-soph-sidebar/50 border border-soph-border p-3 rounded-lg text-center">
                          <p className="text-[8px] text-soph-muted uppercase">{sub}</p>
                          <p className="text-sm text-white font-bold mt-1">{hours} hrs</p>
                          <p className="text-[7px] text-soph-muted mt-1">Learned Avg</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Smart Insights list */}
                <div className="border border-soph-border bg-soph-card rounded-xl p-6">
                  <div className="flex items-center space-x-2 mb-4 border-b border-soph-border pb-3">
                    <Sparkles className="w-4 h-4 text-blue-500" />
                    <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Athena Active Brain Diagnostics</h3>
                  </div>
                  <div className="space-y-3 font-mono text-xs">
                    {analyticsData.insights.map((ins: string, index: number) => (
                      <div key={index} className="flex items-start space-x-2 text-soph-muted">
                        <span className="text-blue-500 select-none mt-0.5">•</span>
                        <p className="leading-relaxed">{ins}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Weekly / Monthly Report overview */}
            {reports && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Weekly */}
                <div className="border border-soph-border bg-soph-card rounded-xl p-6">
                  <div className="flex items-center space-x-2 mb-4 border-b border-soph-border pb-3">
                    <Calendar className="w-4 h-4 text-emerald-400" />
                    <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Weekly Strategical Report (Sunday)</h3>
                  </div>
                  <div className="space-y-3 font-mono text-xs text-soph-muted">
                    <div className="flex justify-between border-b border-soph-border pb-2">
                      <span>Focused hours logged</span>
                      <span className="text-white font-bold">{reports.weeklyReport.hours} hrs</span>
                    </div>
                    <div className="flex justify-between border-b border-soph-border pb-2">
                      <span>Lectures packets completed</span>
                      <span className="text-white font-bold">{reports.weeklyReport.lecturesCompleted} completed</span>
                    </div>
                    <div className="flex justify-between border-b border-soph-border pb-2">
                      <span>Spaced revisions finished</span>
                      <span className="text-white font-bold">{reports.weeklyReport.revisionsDone} tasks</span>
                    </div>
                    <div className="flex justify-between border-b border-soph-border pb-2">
                      <span>Concept mistakes logged</span>
                      <span className="text-white font-bold">{reports.weeklyReport.mistakesLogged} added</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Estimated finish Date</span>
                      <span className="text-emerald-400 font-bold">{reports.weeklyReport.estimatedFinish}</span>
                    </div>
                  </div>
                </div>

                {/* Monthly */}
                <div className="border border-soph-border bg-soph-card rounded-xl p-6">
                  <div className="flex items-center space-x-2 mb-4 border-b border-soph-border pb-3">
                    <Activity className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Monthly Retention Audit & Standing</h3>
                  </div>
                  <div className="space-y-3 font-mono text-xs text-soph-muted">
                    <div className="bg-soph-sidebar/50 p-2.5 rounded border border-soph-border text-zinc-300">
                      <p className="text-[8px] uppercase text-soph-muted">Monthly progress trajectory</p>
                      <p className="font-bold mt-1">{reports.monthlyReport.progressCompare}</p>
                    </div>
                    <div className="bg-soph-sidebar/50 p-2.5 rounded border border-soph-border text-zinc-300">
                      <p className="text-[8px] uppercase text-soph-muted">Subject Health gains</p>
                      <div className="flex justify-between mt-1 text-[10px]">
                        <span>Phys: {reports.monthlyReport.subjectHealth.Physics}</span>
                        <span>Chem: {reports.monthlyReport.subjectHealth.Chemistry}</span>
                        <span>Maths: {reports.monthlyReport.subjectHealth.Mathematics}</span>
                      </div>
                    </div>
                    <div className="bg-blue-600/10 border border-blue-500/20 p-3 rounded-lg text-blue-400 text-center">
                      <p className="text-[8px] uppercase tracking-widest font-bold">Predicted Performance percentile</p>
                      <p className="text-base font-bold mt-1">{reports.monthlyReport.predictedRankImprovement}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeSubTab === "search" && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col space-y-8"
          >
            {/* Search drawer */}
            <div className="border border-soph-border bg-soph-card rounded-xl p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-sm font-mono font-bold text-white uppercase mb-1">Universal Command Index Search</h3>
                  <p className="text-xs text-soph-muted">Instantly fetch formulas, logged mistakes, notes or curriculum lectures across the database index.</p>
                </div>

                <div className="flex items-center space-x-1.5 bg-soph-sidebar border border-soph-border p-1 rounded-lg">
                  {["all", "lecture", "note", "recommendation"].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => {
                        setSearchCategory(cat);
                        // trigger search again with updated category
                        handleUniversalSearch(searchQuery);
                      }}
                      className={`px-2.5 py-1 rounded text-[8px] font-mono tracking-wider uppercase cursor-pointer ${
                        searchCategory === cat ? "bg-soph-card border border-soph-border-light text-white" : "text-soph-muted"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative mb-6">
                <Search className="absolute left-3 top-3.5 w-4 h-4 text-soph-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleUniversalSearch(e.target.value)}
                  placeholder="Enter keywords (e.g. Current, mistakes, priority...)"
                  className="w-full bg-soph-sidebar border border-soph-border rounded-xl pl-10 pr-4 py-3 text-xs font-mono text-white placeholder-soph-muted focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-3 font-mono text-xs">
                {searchResults.length === 0 ? (
                  searchQuery ? (
                    <div className="text-center py-8 text-soph-muted">No entries matched. Check keyword spelling.</div>
                  ) : (
                    <div className="text-center py-8 text-soph-muted">Enter search query to start crawling indexes...</div>
                  )
                ) : (
                  searchResults.map((res, index) => (
                    <div key={index} className="bg-soph-sidebar/50 p-4 rounded-xl border border-soph-border flex justify-between items-start">
                      <div>
                        <span className="text-[8px] px-1.5 py-0.5 rounded bg-soph-card border border-soph-border text-blue-400 uppercase">
                          {res.type}
                        </span>
                        <h4 className="font-bold text-white mt-1.5">{res.title}</h4>
                        <p className="text-[10px] text-soph-muted mt-1 leading-relaxed">{res.subtitle}</p>
                        <p className="text-[10px] text-zinc-400 mt-2">{res.detail}</p>
                      </div>
                      <span className="text-[10px] text-soph-muted uppercase">{res.status}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Backups Export/Restore */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              
              <div className="border border-soph-border bg-soph-card rounded-xl p-6">
                <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider mb-2">JSON Database Exporter</h3>
                <p className="text-xs text-soph-muted leading-relaxed mb-4">Export the entire local SQLite state into a single portable backup file. This secures your study progress history.</p>
                <button
                  onClick={handleExportBackup}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-mono text-xs uppercase cursor-pointer flex items-center space-x-2 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Backup File</span>
                </button>
              </div>

              <div className="border border-soph-border bg-soph-card rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider mb-2">JSON Database Restorer</h3>
                  <p className="text-xs text-soph-muted leading-relaxed mb-4">Paste portable JSON backup file contents below to restore prior performance statistics.</p>
                  <textarea
                    value={backupJson}
                    onChange={(e) => setBackupJson(e.target.value)}
                    placeholder="Paste backup JSON string here..."
                    className="w-full bg-soph-sidebar border border-soph-border rounded p-3 text-[10px] font-mono text-white h-24 placeholder-soph-dark-muted focus:outline-none focus:border-blue-500 mb-4"
                  />
                </div>
                
                <div className="flex items-center justify-between gap-4">
                  <button
                    onClick={handleRestoreBackup}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-mono text-xs uppercase cursor-pointer flex items-center space-x-2 transition-colors shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload & Restore</span>
                  </button>
                  {backupRestoreMessage && (
                    <span className="text-[10px] font-mono text-yellow-400 truncate">{backupRestoreMessage}</span>
                  )}
                </div>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );

  // Trigger command submit for Evening Progress Review
  function handleEveningReviewSubmit() {
    handleEveningSubmit();
  }
}
