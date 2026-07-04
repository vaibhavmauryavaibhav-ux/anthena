import React, { useState, useEffect } from "react";
import { Lecture, Settings } from "../types";
import { Search, Calendar, RefreshCw, CheckCircle, Layers, Clock, AlertTriangle, ArrowRight } from "lucide-react";
import { motion } from "motion/react";

interface RevisionPageProps {
  date: string;
  lectures: Lecture[];
  onRefreshStats: () => void;
}

export default function RevisionPage({ date, lectures, onRefreshStats }: RevisionPageProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedSubject, setSelectedSubject] = useState<string>("All");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [completingId, setCompletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
      }
    } catch (err) {
      console.error("Error loading settings:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRevision = async (lectureId: string, currentLevel: number) => {
    try {
      setCompletingId(lectureId);
      const intervals = (settings?.revisionIntervals || "1,4,10,21,45,90").split(",").map(Number);
      const nextLevel = Math.min(currentLevel + 1, 5);
      const daysToAdd = intervals[nextLevel] || 90;
      
      // Calculate next date
      const d = new Date(date + "T12:00:00");
      d.setDate(d.getDate() + daysToAdd);
      const scheduledNextDate = d.toISOString().split("T")[0];

      const res = await fetch(`/api/lectures/${lectureId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          revisionLevel: nextLevel,
          lastRevision: date,
          nextRevision: scheduledNextDate,
        }),
      });

      if (res.ok) {
        onRefreshStats();
      }
    } catch (err) {
      console.error("Error updating revision status:", err);
    } finally {
      setCompletingId(null);
    }
  };

  // Filter Completed Lectures (only completed lectures enter the revision system)
  const completedLectures = lectures.filter(l => l.status === "completed");

  const filteredRevisions = completedLectures.filter((lec) => {
    const matchesSearch =
      lec.chapter.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lec.title.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesSubject = selectedSubject === "All" || lec.subject === selectedSubject;
    return matchesSearch && matchesSubject;
  });

  // Divide into Overdue, Upcoming, and Fully Retired
  const overdueRevisions = filteredRevisions.filter(
    (l) => l.nextRevision && l.nextRevision <= date
  );
  const upcomingRevisions = filteredRevisions.filter(
    (l) => l.nextRevision && l.nextRevision > date
  );
  const retiredRevisions = filteredRevisions.filter(
    (l) => !l.nextRevision || l.revisionLevel >= 5
  );

  const getSubjectBadgeStyle = (subject: string) => {
    const s = subject.toLowerCase();
    if (s.includes("phys") || s === "p") return "text-blue-400 bg-blue-500/10 border-blue-500/20";
    if (s.includes("chem") || s === "c") return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
    if (s.includes("math") || s === "m") return "text-orange-400 bg-orange-500/10 border-orange-500/20";
    return "text-zinc-400 bg-zinc-500/10 border-zinc-500/20";
  };

  const intervals = (settings?.revisionIntervals || "1,4,10,21,45,90").split(",").map(Number);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <RefreshCw className="w-7 h-7 animate-spin text-zinc-500" />
        <span className="text-zinc-500 font-mono text-xs">LOADING SPACED REPETITION ENGINES...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto" id="revision-view">
      {/* Header */}
      <div>
        <h2 className="text-lg font-mono font-medium text-white tracking-wider uppercase">Spaced Repetition System</h2>
        <p className="text-soph-muted text-xs font-mono mt-0.5">
          Athena schedules automatic spaced repetition intervals whenever a first-pass lecture package is finished.
        </p>
      </div>

      {/* Interval Timeline Roadmap */}
      <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-4">
        <div className="flex items-center space-x-2 text-zinc-400 border-b border-soph-border pb-2.5">
          <Layers className="w-4 h-4 text-zinc-500" />
          <h3 className="text-xs font-mono font-semibold uppercase tracking-wider">RETENTION INTERVAL POLICIES</h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px]">
          <div className="flex items-center space-x-1.5 text-soph-muted">
            <span>LEC PACKAGE COMPLETE</span>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-700" />
          </div>
          {intervals.map((days, idx) => (
            <div key={idx} className="flex items-center space-x-2">
              <span className="bg-soph-bg px-2.5 py-1.5 rounded border border-soph-border-light text-zinc-200">
                Lvl {idx} ➜ Lvl {idx + 1} ({days}d)
              </span>
              {idx < intervals.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-zinc-700" />}
            </div>
          ))}
        </div>
      </div>

      {/* Filters bar */}
      <div className="bg-soph-sidebar border border-soph-border rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-3 h-4 w-4 text-soph-muted" />
          <input
            type="text"
            placeholder="Search revision subjects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-soph-bg border border-soph-border-light pl-9 pr-4 py-2 text-xs font-mono rounded-lg text-white placeholder-zinc-700 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-soph-muted font-mono text-xs">Filter:</span>
          {["All", "Physics", "Chemistry", "Mathematics"].map((sub) => (
            <button
              key={sub}
              onClick={() => setSelectedSubject(sub)}
              className={`font-mono text-xs px-3 py-1.5 rounded-lg border cursor-pointer transition-all ${
                selectedSubject === sub
                  ? "bg-white text-black border-white"
                  : "bg-soph-bg border-soph-border-light text-soph-muted hover:text-white"
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      </div>

      {/* Queues */}
      <div className="grid grid-cols-1 gap-6">
        
        {/* Overdue Revision Card (Red alert list) */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-4" id="overdue-queue">
          <div className="flex items-center justify-between pb-2 border-b border-soph-border">
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-red-500 animate-pulse" />
              <h3 className="text-xs font-mono font-bold text-red-400 uppercase tracking-wider">OVERDUE REVISIONS</h3>
            </div>
            <span className="bg-red-950/20 text-red-400 text-[10px] font-mono px-2 py-0.5 rounded border border-red-900/30">
              {overdueRevisions.length} Overdue
            </span>
          </div>

          {overdueRevisions.length === 0 ? (
            <div className="py-6 text-center text-soph-muted font-mono text-xs">
              All caught up! The spaced repetition queue is fully synchronized.
            </div>
          ) : (
            <div className="space-y-3.5">
              {overdueRevisions.map((lec) => (
                <div key={lec.id} className="bg-soph-bg border border-soph-border-light p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${getSubjectBadgeStyle(lec.subject)}`}>
                        {lec.subject}
                      </span>
                      <span className="text-soph-muted font-mono text-[10px]">
                        {lec.chapter}
                      </span>
                      <span className="text-red-400 bg-red-950/20 px-1.5 py-0.5 rounded border border-red-900/30 font-mono text-[9px]">
                        Overdue since {lec.nextRevision}
                      </span>
                    </div>

                    <h4 className="text-xs font-medium text-white tracking-tight">
                      L{lec.lectureNumber}. {lec.title}
                    </h4>

                    <div className="flex items-center space-x-2.5 text-[10px] font-mono text-soph-muted">
                      <span>Current Revision Level: <strong className="text-yellow-500">Level {lec.revisionLevel}</strong></span>
                      <span>•</span>
                      <span>Next Level: <strong>Level {Math.min(5, lec.revisionLevel + 1)}</strong></span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleCompleteRevision(lec.id, lec.revisionLevel)}
                    disabled={completingId === lec.id}
                    className="flex items-center justify-center space-x-1 bg-white text-black font-mono text-[10px] font-semibold py-1.5 px-3 rounded hover:bg-zinc-200 transition-colors cursor-pointer self-start sm:self-auto"
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-blue-600" />
                    <span>{completingId === lec.id ? "UPDATING..." : "REV DONE"}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Revisions Queue */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-4" id="upcoming-queue">
          <div className="flex items-center justify-between pb-2 border-b border-soph-border">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-blue-500" />
              <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">UPCOMING REVISIONS</h3>
            </div>
            <span className="bg-blue-950/20 text-blue-400 text-[10px] font-mono px-2 py-0.5 rounded border border-blue-900/30">
              {upcomingRevisions.length} Pending
            </span>
          </div>

          {upcomingRevisions.length === 0 ? (
            <div className="py-6 text-center text-soph-muted font-mono text-xs">
              No upcoming revisions scheduled.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {upcomingRevisions.map((lec) => (
                <div key={lec.id} className="bg-soph-bg border border-soph-border p-4 rounded-xl flex flex-col justify-between space-y-3 hover:border-soph-border-light transition-all">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${getSubjectBadgeStyle(lec.subject)}`}>
                        {lec.subject}
                      </span>
                      <span className="text-[10px] text-zinc-400 font-mono">
                        Level {lec.revisionLevel} ➜ {Math.min(5, lec.revisionLevel + 1)}
                      </span>
                    </div>

                    <h4 className="text-xs font-semibold text-white truncate" title={lec.title}>
                      L{lec.lectureNumber}. {lec.title}
                    </h4>
                    <p className="text-[10px] text-soph-muted truncate">{lec.chapter}</p>
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono border-t border-soph-border pt-2.5">
                    <span className="text-soph-muted">Due Date:</span>
                    <span className="text-blue-400">{lec.nextRevision}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Retired/Mastered Revisions */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-4" id="retired-queue">
          <div className="flex items-center justify-between pb-2 border-b border-soph-border">
            <h3 className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">RETIRED / PERFECTED TOPICS</h3>
            <span className="bg-emerald-950/20 text-emerald-400 text-[10px] font-mono px-2 py-0.5 rounded border border-emerald-900/30">
              {retiredRevisions.length} Perfected
            </span>
          </div>

          {retiredRevisions.length === 0 ? (
            <div className="py-6 text-center text-soph-muted font-mono text-xs">
              No topics have reached level 5 yet. Keep studying!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {retiredRevisions.map((lec) => (
                <div key={lec.id} className="bg-soph-bg border border-soph-border p-3.5 rounded-lg text-center font-mono space-y-1.5">
                  <span className={`text-[8px] px-1.5 py-0.5 rounded border ${getSubjectBadgeStyle(lec.subject)} inline-block`}>
                    {lec.subject}
                  </span>
                  <p className="text-white text-xs font-semibold truncate">{lec.chapter}</p>
                  <p className="text-[9px] text-emerald-400 font-bold uppercase">Perfected (Lvl 5)</p>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
