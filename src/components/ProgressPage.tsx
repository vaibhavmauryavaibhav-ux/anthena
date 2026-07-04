import { useState, useEffect } from "react";
import { Lecture } from "../types";
import { BookOpen, Layers, Clock, TrendingUp, AlertCircle, RefreshCw, BarChart2, ShieldAlert, Award, AlertTriangle, CheckSquare } from "lucide-react";

interface ProgressPageProps {
  lectures: Lecture[];
}

export default function ProgressPage({ lectures }: ProgressPageProps) {
  const [loading, setLoading] = useState<boolean>(true);
  const [healthData, setHealthData] = useState<any>(null);
  const [mistakes, setMistakes] = useState<any[]>([]);
  const [simulation, setSimulation] = useState<any>(null);

  useEffect(() => {
    fetchAnalyticsData();
  }, [lectures]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      // Fetch Health Metrics
      const healthRes = await fetch("/api/health-metrics");
      if (healthRes.ok) {
        const hData = await healthRes.json();
        setHealthData(hData);
      }

      // Fetch Mistakes
      const mistakesRes = await fetch("/api/mistakes");
      if (mistakesRes.ok) {
        const mData = await mistakesRes.json();
        setMistakes(mData);
      }

      // Fetch Simulator
      const simRes = await fetch("/api/simulator?dailyHours=8.0");
      if (simRes.ok) {
        const sData = await simRes.json();
        setSimulation(sData);
      }
    } catch (err) {
      console.error("Error loading analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  // Extract critical statistics
  const totalLectures = lectures.length;
  const completedLectures = lectures.filter((l) => l.status === "completed").length;
  const completionPct = totalLectures > 0 ? Math.round((completedLectures / totalLectures) * 100) : 0;

  // Weakest Chapters (Health score < 65)
  const chaptersList = healthData?.chapters || [];
  const weakestChapters = [...chaptersList]
    .filter((ch: any) => ch.overallHealth < 65)
    .sort((a: any, b: any) => a.overallHealth - b.overallHealth)
    .slice(0, 4);

  // Strongest / Fastest Improving Chapters (Health score >= 80)
  const strongestChapters = [...chaptersList]
    .filter((ch: any) => ch.overallHealth >= 80)
    .sort((a: any, b: any) => b.overallHealth - a.overallHealth)
    .slice(0, 4);

  // Subject performance calculations
  const subjects = ["Physics", "Chemistry", "Mathematics"];
  const subjectBreakdown = subjects.map((sub) => {
    const list = chaptersList.filter((ch: any) => ch.subject.toLowerCase() === sub.toLowerCase());
    const avgHealth = list.length > 0 ? Math.round(list.reduce((sum: number, ch: any) => sum + ch.overallHealth, 0) / list.length) : 0;
    const completed = list.reduce((sum: number, ch: any) => sum + ch.completedLectures, 0);
    const total = list.reduce((sum: number, ch: any) => sum + ch.totalLectures, 0);
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      name: sub,
      avgHealth,
      completed,
      total,
      pct,
    };
  });

  // Mistake trends calculations
  const mistakeTypeCounts: Record<string, number> = {};
  mistakes.forEach((m) => {
    const type = m.mistakeType || "Calculation";
    mistakeTypeCounts[type] = (mistakeTypeCounts[type] || 0) + m.timesRepeated;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <RefreshCw className="w-8 h-8 animate-spin text-zinc-500" />
        <span className="text-zinc-500 font-mono text-xs">CALCULATING JEE MATHEMATICAL FORECAST...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto" id="analytics-view">
      <div>
        <h2 className="text-lg font-mono font-medium text-white tracking-wider uppercase flex items-center space-x-2">
          <BarChart2 className="w-5 h-5 text-blue-500" />
          <span>Intelligence & Retention Analytics</span>
        </h2>
        <p className="text-soph-muted text-xs font-mono mt-0.5">
          Dynamic retention curve evaluations, error hotspots, and predictive syllabus completion models.
        </p>
      </div>

      {/* Grid of Key Numerical Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="analytics-stats-board">
        
        {/* Metric 1: Retention Health Rating */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 font-mono flex flex-col justify-between">
          <span className="text-soph-muted text-[10px] block uppercase font-bold tracking-wider">Overall Prep Health</span>
          <div className="my-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-white">
              {healthData?.overallPrepHealth || 0}%
            </span>
            <span className="text-emerald-400 text-xs">Optimal</span>
          </div>
          <span className="text-[10px] text-soph-dark-muted block uppercase">Weighted by chapter exam importance</span>
        </div>

        {/* Metric 2: Estimated Syllabus Done */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 font-mono flex flex-col justify-between">
          <span className="text-soph-muted text-[10px] block uppercase font-bold tracking-wider">Syllabus Completed</span>
          <div className="my-2">
            <span className="text-2xl font-bold text-blue-400">
              {completionPct}%
            </span>
            <span className="text-soph-muted text-xs ml-2">({completedLectures}/{totalLectures} lecs)</span>
          </div>
          <span className="text-[10px] text-soph-dark-muted block uppercase">First-pass checklist level</span>
        </div>

        {/* Metric 3: Active Mistakes Logged */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 font-mono flex flex-col justify-between">
          <span className="text-soph-muted text-[10px] block uppercase font-bold tracking-wider">Mistakes Logged</span>
          <div className="my-2">
            <span className="text-2xl font-bold text-rose-400">
              {mistakes.length} Error Logs
            </span>
          </div>
          <span className="text-[10px] text-soph-dark-muted block uppercase">Tagged with concepts & formulas</span>
        </div>

        {/* Metric 4: Estimated Pacing Completion */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 font-mono flex flex-col justify-between">
          <span className="text-soph-muted text-[10px] block uppercase font-bold tracking-wider">Target Finish Date</span>
          <div className="my-2">
            <span className="text-lg font-bold text-yellow-500 block truncate">
              {simulation?.completionDate || "N/A"}
            </span>
          </div>
          <span className="text-[10px] text-soph-dark-muted block uppercase">Based on study hours simulator</span>
        </div>
      </div>

      {/* Retention Curve Plot & Subject Heat Map */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Retention Plot Line Chart (Pure SVG) */}
        <div className="lg:col-span-2 bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-4">
          <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider flex items-center space-x-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span>Spaced-Repetition Retention Curves</span>
          </h4>
          
          {/* Custom SVG Line graph showing Spaced-Repetition decay */}
          <div className="h-44 w-full relative pt-2">
            <svg className="w-full h-full" viewBox="0 0 500 150" preserveAspectRatio="none">
              {/* Grid lines */}
              <line x1="0" y1="20" x2="500" y2="20" stroke="#1f1f23" strokeDasharray="3,3" />
              <line x1="0" y1="60" x2="500" y2="60" stroke="#1f1f23" strokeDasharray="3,3" />
              <line x1="0" y1="100" x2="500" y2="100" stroke="#1f1f23" strokeDasharray="3,3" />
              <line x1="0" y1="140" x2="500" y2="140" stroke="#1f1f23" strokeDasharray="3,3" />

              {/* Decay Curves */}
              {/* 1. Unrevised (Decays extremely fast) */}
              <path d="M 0 20 Q 100 140 500 148" fill="none" stroke="#f43f5e" strokeWidth="2" strokeDasharray="4,4" />
              
              {/* 2. One Revision */}
              <path d="M 0 20 Q 150 70 500 110" fill="none" stroke="#fb923c" strokeWidth="2" />

              {/* 3. Spaced Rev Level 3 (Grows stable) */}
              <path d="M 0 20 Q 200 30 500 45" fill="none" stroke="#10b981" strokeWidth="2.5" />

              {/* Graph markers */}
              <text x="10" y="32" fill="#71717a" fontSize="8" fontFamily="monospace">100% RETENTION</text>
              <text x="400" y="55" fill="#10b981" fontSize="8" fontFamily="monospace">LEVEL 3 REV</text>
              <text x="400" y="118" fill="#fb923c" fontSize="8" fontFamily="monospace">LEVEL 1 REV</text>
              <text x="400" y="142" fill="#f43f5e" fontSize="8" fontFamily="monospace">NO REVISION</text>
            </svg>
          </div>
          <p className="text-soph-muted text-xs font-mono leading-relaxed bg-soph-bg p-3 rounded-lg border border-soph-border-light">
            <strong>Cognitive decay model:</strong> The green curve represents concepts revised 3+ times. The red dotted curve represents standard forgetting decay without scheduled revision loops. Athena schedules dynamic revisions to keep your retention in the green band.
          </p>
        </div>

        {/* Subject wise Health breakdown */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-4">
          <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Subject Health Summary</h4>
          
          <div className="space-y-4 pt-1">
            {subjectBreakdown.map((sub) => {
              let barColor = "bg-blue-500";
              let textColor = "text-blue-400";
              if (sub.name === "Chemistry") { barColor = "bg-emerald-500"; textColor = "text-emerald-400"; }
              if (sub.name === "Mathematics") { barColor = "bg-orange-500"; textColor = "text-orange-400"; }

              return (
                <div key={sub.name} className="space-y-2 font-mono text-xs">
                  <div className="flex justify-between items-baseline">
                    <span className="text-white font-semibold">{sub.name}</span>
                    <span className={`font-bold ${textColor}`}>Health: {sub.avgHealth}%</span>
                  </div>

                  <div className="w-full bg-soph-bg h-2 rounded-full overflow-hidden border border-soph-border-light">
                    <div className={`${barColor} h-full rounded-full`} style={{ width: `${sub.avgHealth}%` }}></div>
                  </div>

                  <div className="flex justify-between text-[9px] text-soph-muted uppercase">
                    <span>{sub.pct}% Syllabus done</span>
                    <span>{sub.completed}/{sub.total} Lectures</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Error Intelligence Hotspots & Mistakes section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="error-intelligence-dashboard">
        
        {/* Weakest Chapters & Critical Path Risk */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-4">
          <div className="flex items-center space-x-2 border-b border-soph-border pb-3">
            <ShieldAlert className="w-4.5 h-4.5 text-rose-400" />
            <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Weakest Chapter Hotspots</h4>
          </div>

          {weakestChapters.length === 0 ? (
            <p className="text-soph-muted text-xs font-mono py-8 text-center">No weak hotspots identified. All chapter health ratings are optimal.</p>
          ) : (
            <div className="space-y-3">
              {weakestChapters.map((ch: any, idx: number) => (
                <div key={idx} className="bg-soph-bg border border-soph-border-light p-3.5 rounded-lg flex items-center justify-between">
                  <div className="min-w-0">
                    <span className="text-[9px] text-soph-muted font-mono uppercase block">{ch.subject}</span>
                    <span className="text-xs font-semibold text-white block mt-0.5 truncate">{ch.chapterName}</span>
                    <span className="text-[10px] font-mono text-rose-400 block mt-1">Average lecture health: {ch.avgLectureHealth}%</span>
                  </div>
                  <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-mono font-bold px-2.5 py-1.5 rounded shrink-0 text-center">
                    {ch.overallHealth}% Health
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Strongest / Fastest Improving Chapters */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-4">
          <div className="flex items-center space-x-2 border-b border-soph-border pb-3">
            <Award className="w-4.5 h-4.5 text-emerald-400" />
            <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Fastest Improving / Anchors</h4>
          </div>

          {strongestChapters.length === 0 ? (
            <p className="text-soph-muted text-xs font-mono py-8 text-center">No chapters have reached optimal &gt;80% health scores yet.</p>
          ) : (
            <div className="space-y-3">
              {strongestChapters.map((ch: any, idx: number) => (
                <div key={idx} className="bg-soph-bg border border-soph-border-light p-3.5 rounded-lg flex items-center justify-between">
                  <div className="min-w-0">
                    <span className="text-[9px] text-soph-muted font-mono uppercase block">{ch.subject}</span>
                    <span className="text-xs font-semibold text-white block mt-0.5 truncate">{ch.chapterName}</span>
                    <span className="text-[10px] font-mono text-emerald-400 block mt-1">PYQ Completed Loops: Verified</span>
                  </div>
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono font-bold px-2.5 py-1.5 rounded shrink-0 text-center">
                    {ch.overallHealth}% Health
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mistake Frequency & Log Distributions */}
      <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-4">
        <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          <span>Error Log & Tagged Mistake Frequency</span>
        </h4>

        {mistakes.length === 0 ? (
          <p className="text-soph-muted text-xs font-mono py-6 text-center">No mistakes logged. Track mistakes during review to populate error analytics.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs text-zinc-300">
            {Object.entries(mistakeTypeCounts).map(([type, count]) => (
              <div key={type} className="bg-soph-bg border border-soph-border-light p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] text-soph-muted uppercase block">{type} Mistakes</span>
                <span className="text-xl font-bold text-white block mt-2">{count} Occurrences</span>
                <div className="w-full bg-zinc-800 h-1 rounded-full overflow-hidden mt-3">
                  <div className="bg-rose-500 h-full" style={{ width: `${Math.min(100, count * 10)}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
