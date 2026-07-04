import React, { useState, useEffect } from "react";
import { DailyLog, PlannedItem, Settings, Lecture } from "../types";
import { Play, CheckCircle, RefreshCw, Clock, Calendar, CheckSquare, Square, ChevronRight, HelpCircle, AlertCircle, ArrowRight } from "lucide-react";
import { motion } from "motion/react";

interface PlannerPageProps {
  date: string;
  onRefreshStats: () => void;
  lectures: Lecture[];
}

export default function PlannerPage({ date, onRefreshStats, lectures }: PlannerPageProps) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [dailyLog, setDailyLog] = useState<DailyLog | null>(null);
  const [planItems, setPlanItems] = useState<PlannedItem[]>([]);
  const [completedItems, setCompletedItems] = useState<string[]>([]);
  const [availableHours, setAvailableHours] = useState<string>("8.0");
  const [startTimeStr, setStartTimeStr] = useState<string>("08:00");
  const [loading, setLoading] = useState<boolean>(true);
  const [generating, setGenerating] = useState<boolean>(false);
  const [rescheduledCount, setRescheduledCount] = useState<number>(0);

  useEffect(() => {
    fetchPlannerData();
  }, [date]);

  const fetchPlannerData = async () => {
    try {
      setLoading(true);
      const settingsRes = await fetch("/api/settings");
      const settingsData = await settingsRes.json();
      setSettings(settingsData);
      setAvailableHours(settingsData.dailyTargetHours.toFixed(1));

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
    } catch (err) {
      console.error("Error loading planner data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePlan = async () => {
    try {
      setGenerating(true);
      await fetch("/api/daily-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          availableHours: parseFloat(availableHours),
        }),
      });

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
      onRefreshStats();
    } catch (err) {
      console.error("Error generating plan:", err);
    } finally {
      setGenerating(false);
    }
  };

  const handleCompleteItem = async (itemId: string, itemDuration: number) => {
    if (completedItems.includes(itemId)) return;

    try {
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
    } catch (err) {
      console.error("Error completing item:", err);
      setCompletedItems(completedItems.filter(id => id !== itemId));
    }
  };

  // Helper to construct sequential clock timings
  const getTimelineTime = (startStr: string, accumulatedHours: number): string => {
    const [hours, minutes] = startStr.split(":").map(Number);
    const dateObj = new Date();
    dateObj.setHours(hours, minutes, 0, 0);
    dateObj.setMinutes(dateObj.getMinutes() + Math.round(accumulatedHours * 60));
    const hStr = dateObj.getHours().toString().padStart(2, "0");
    const mStr = dateObj.getMinutes().toString().padStart(2, "0");
    return `${hStr}:${mStr}`;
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

  let cumulativeDuration = 0;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <RefreshCw className="w-7 h-7 animate-spin text-zinc-500" />
        <span className="text-zinc-500 font-mono text-xs">CALCULATING TIMELINE MATRIX...</span>
      </div>
    );
  }

  const completedCount = completedItems.length;
  const totalCount = planItems.length;
  const planProgressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6 max-w-4xl mx-auto" id="planner-view">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-mono font-medium text-white tracking-wider uppercase">Athena Scheduler Engine</h2>
          <p className="text-soph-muted text-xs font-mono mt-0.5">
            Auto-generate today's JEE command timetable blocks based on priority guidelines.
          </p>
        </div>

        {dailyLog?.planGenerated && (
          <div className="flex items-center space-x-2">
            <span className="text-soph-muted font-mono text-xs">Day Start Time:</span>
            <input
              type="text"
              value={startTimeStr}
              onChange={(e) => setStartTimeStr(e.target.value)}
              placeholder="08:00"
              className="bg-soph-card border border-soph-border text-white text-center font-mono text-xs w-16 p-1.5 rounded"
            />
          </div>
        )}
      </div>

      {/* Morning Input Block */}
      {!dailyLog?.planGenerated ? (
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-8 max-w-lg mx-auto flex flex-col items-center justify-center text-center space-y-6" id="planner-setup">
          <div className="w-12 h-12 rounded-full bg-soph-card border border-soph-border-light flex items-center justify-center">
            <Calendar className="w-5 h-5 text-zinc-400" />
          </div>
          <div className="space-y-2">
            <h3 className="text-md font-mono text-white uppercase tracking-wider">How many focused hours do you have today?</h3>
            <p className="text-soph-muted text-xs font-mono">
              Athena calculates and schedules your spaced repetitions, lectures, test prep, and PYQs in chronological order.
            </p>
          </div>

          <div className="flex items-center space-x-3 w-full bg-soph-bg border border-soph-border rounded-lg p-3">
            <span className="text-soph-muted font-mono text-[10px] uppercase tracking-wider shrink-0">FOCUS BUDGET:</span>
            <input
              type="number"
              step="0.5"
              min="1"
              max="24"
              value={availableHours}
              onChange={(e) => setAvailableHours(e.target.value)}
              className="bg-transparent text-white font-mono text-center text-xl w-full focus:outline-none"
            />
            <span className="text-soph-muted font-mono text-xs">HOURS</span>
          </div>

          <button
            onClick={handleGeneratePlan}
            disabled={generating}
            className="w-full flex items-center justify-center space-x-2 bg-white text-black text-xs font-mono py-3.5 px-4 rounded-lg hover:bg-zinc-200 transition-all duration-200 cursor-pointer disabled:opacity-50"
          >
            {generating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>ASSEMBLING CRITICAL CHRONO BLOCKS...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current text-blue-600" />
                <span>GENERATE DAILY TIMETABLE</span>
              </>
            )}
          </button>
        </div>
      ) : (
        /* Realized Timeline Schedule */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="timetable-view">
          {/* Left Column: Scheduled Timeline Blocks */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-soph-border">
                <div>
                  <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">CHRONOLOGICAL BLOCKS</h3>
                  <p className="text-soph-muted text-[10px] font-mono mt-0.5">Timeblocks allocated chronologically</p>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      if (window.confirm("Do you want to rebuild today's plan? Progress for today will be reset.")) {
                        handleGeneratePlan();
                      }
                    }}
                    className="flex items-center space-x-1.5 bg-soph-bg border border-soph-border-light hover:bg-soph-card text-soph-text font-mono text-[9px] px-2.5 py-1.5 rounded transition-all cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3 text-zinc-400" />
                    <span>RE-PLAN</span>
                  </button>
                </div>
              </div>

              <div className="relative border-l border-soph-border pl-6 ml-3 space-y-6 pt-2 pb-2">
                {planItems.map((item, index) => {
                  const isDone = completedItems.includes(item.id);
                  const durationHrs = item.duration;
                  const itemTime = getTimelineTime(startTimeStr, cumulativeDuration);
                  cumulativeDuration += durationHrs;
                  
                  return (
                    <div key={item.id} className="relative group">
                      {/* Chronological Clock Bubble */}
                      <div className="absolute -left-[37px] top-1.5 w-[22px] h-[22px] rounded-full bg-soph-sidebar border border-soph-border-light flex items-center justify-center font-mono text-[8px] text-soph-muted group-hover:border-zinc-500 transition-colors z-10">
                        {isDone ? "✓" : index + 1}
                      </div>

                      <div className={`bg-soph-bg border border-soph-border p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-300 ${
                        isDone ? "opacity-45" : "hover:border-soph-border-light"
                      }`}>
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[10px] text-blue-400 font-semibold">{itemTime}</span>
                            <span className="text-soph-muted font-mono text-[9px]">({Math.round(durationHrs * 60)} min)</span>
                            <span className={`text-[8px] tracking-wider uppercase px-1.5 py-0.5 rounded font-mono font-bold ${getSubjectBadgeStyle(item.subject)}`}>
                              {item.type.replace("_", " ")}
                            </span>
                          </div>
                          
                          <h4 className={`text-xs font-semibold tracking-tight ${isDone ? "line-through text-soph-muted" : "text-white"}`}>
                            {item.title}
                          </h4>
                          <p className="text-[10px] text-soph-muted font-mono uppercase">
                            {item.subject} • {item.chapter}
                          </p>
                        </div>

                        <div className="shrink-0 pt-2 sm:pt-0">
                          {isDone ? (
                            <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/5 border border-emerald-500/10 px-2 py-1 rounded">
                              DONE
                            </span>
                          ) : (
                            <button
                              onClick={() => handleCompleteItem(item.id, durationHrs)}
                              className="flex items-center space-x-1 bg-soph-card border border-soph-border-light hover:bg-soph-bg hover:border-zinc-500 text-white font-mono text-[10px] py-1.5 px-3 rounded-lg cursor-pointer transition-all"
                            >
                              <CheckCircle className="w-3.5 h-3.5 text-blue-500" />
                              <span>FINISH</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Planner Metrics & Guidelines */}
          <div className="space-y-4">
            {/* Today's Stats & Summary */}
            <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-4">
              <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">DAILY METRICS</h3>
              <div className="space-y-3.5">
                <div>
                  <div className="flex justify-between text-[11px] font-mono text-soph-muted mb-1.5">
                    <span>TIMETABLE COMPLETION</span>
                    <span>{completedCount}/{totalCount} Blocks ({planProgressPct}%)</span>
                  </div>
                  <div className="w-full bg-soph-border h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full transition-all duration-300" style={{ width: `${planProgressPct}%` }}></div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5 pt-1">
                  <div className="bg-soph-bg p-3 rounded-lg border border-soph-border-light font-mono text-center">
                    <span className="text-[9px] text-soph-muted uppercase block">Focus Budget</span>
                    <span className="text-lg font-bold text-white block mt-1">{dailyLog.availableHours}h</span>
                  </div>
                  <div className="bg-soph-bg p-3 rounded-lg border border-soph-border-light font-mono text-center">
                    <span className="text-[9px] text-soph-muted uppercase block">Studied</span>
                    <span className="text-lg font-bold text-emerald-400 block mt-1">{dailyLog.hoursStudied}h</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Missed Day Logic Card */}
            {rescheduledCount > 0 && (
              <div className="bg-yellow-950/15 border border-yellow-500/20 rounded-xl p-5 space-y-3">
                <div className="flex items-center space-x-2 text-yellow-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <h4 className="text-xs font-mono font-bold uppercase">MISSED DAY BALANCING</h4>
                </div>
                <p className="text-[11px] text-zinc-300 font-mono leading-relaxed">
                  Athena detected **{rescheduledCount} overdue revisions**. 
                  To protect your daily focus budget, we did not dump all of them into today. 
                  They have been intelligently distributed across future days to spread the load evenly.
                </p>
              </div>
            )}

            {/* Priority Rules Card */}
            <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-3">
              <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">PLANNER HIERARCHY RULES</h3>
              <div className="space-y-2 text-[10px] font-mono text-soph-muted">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-red-500"></div>
                  <span>1. Overdue Spaced Revisions</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <span>2. Current Pass Lectures</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                  <span>3. Upcoming Test Prep</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                  <span>4. PYQ Problem Solving Logs</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-zinc-500"></div>
                  <span>5. Formula Notebook Revision</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
