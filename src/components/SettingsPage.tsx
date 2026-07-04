import React, { useState, useEffect } from "react";
import { Settings } from "../types";
import { Save, RefreshCw, Calendar, Clock, Layers, Flame, AlertCircle, Sparkles, Heart, Zap, ShieldAlert, BarChart3, Database, Trash2, History } from "lucide-react";

interface SettingsPageProps {
  onRefreshStats: () => void;
}

export default function SettingsPage({ onRefreshStats }: SettingsPageProps) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [success, setSuccess] = useState<boolean>(false);

  // Form states
  const [defaultLectureDuration, setDefaultLectureDuration] = useState<string>("3.0");
  const [revisionIntervals, setRevisionIntervals] = useState<string>("1,4,10,21,45,90");
  const [dailyTargetHours, setDailyTargetHours] = useState<string>("8.0");
  const [countdownDate, setCountdownDate] = useState<string>("2027-01-20");

  // Part 2 extended settings states
  const [energyDeepWorkHours, setEnergyDeepWorkHours] = useState<string>("Morning");
  const [healthWeightRetention, setHealthWeightRetention] = useState<number>(0.4);
  const [healthWeightConfidence, setHealthWeightConfidence] = useState<number>(0.4);
  const [healthWeightMistakes, setHealthWeightMistakes] = useState<number>(0.2);
  
  // Subject specific learning speeds
  const [physDuration, setPhysDuration] = useState<string>("3.0");
  const [chemDuration, setChemDuration] = useState<string>("3.0");
  const [mathDuration, setMathDuration] = useState<string>("3.0");

  // Simulation Engine States
  const [simHours, setSimHours] = useState<number>(8.0);
  const [simStrategy, setSimStrategy] = useState<string>("balanced");
  const [simResult, setSimResult] = useState<any | null>(null);
  const [runningSim, setRunningSim] = useState<boolean>(false);

  // Snapshot Management States
  const [snapshots, setSnapshots] = useState<any[]>([]);
  const [snapshotName, setSnapshotName] = useState<string>("");
  const [creatingSnapshot, setCreatingSnapshot] = useState<boolean>(false);

  // Self Calibration States
  const [calibrating, setCalibrating] = useState<boolean>(false);
  const [calibrationResult, setCalibrationResult] = useState<string>("");

  useEffect(() => {
    fetchSettings();
    fetchSnapshots();
  }, []);

  useEffect(() => {
    runSimulation();
  }, [simHours, simStrategy]);

  const runSimulation = async () => {
    try {
      setRunningSim(true);
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dailyHours: simHours, strategy: simStrategy }),
      });
      if (res.ok) {
        const data = await res.json();
        setSimResult(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRunningSim(false);
    }
  };

  const triggerCalibration = async () => {
    try {
      setCalibrating(true);
      const res = await fetch("/api/recalibrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        const data = await res.json();
        setCalibrationResult(data.message);
        setTimeout(() => setCalibrationResult(""), 6000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCalibrating(false);
    }
  };

  const handleCreateSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!snapshotName.trim()) return;
    try {
      setCreatingSnapshot(true);
      const res = await fetch("/api/snapshots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: snapshotName }),
      });
      if (res.ok) {
        setSnapshotName("");
        fetchSnapshots();
        window.dispatchEvent(new CustomEvent("trigger-toast", {
          detail: { message: "System snapshot created successfully." }
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingSnapshot(false);
    }
  };

  const handleRestoreSnapshot = async (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to restore the entire database to the snapshot "${name}"? This will overwrite your current progress.`)) {
      try {
        const res = await fetch("/api/snapshots/restore", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
        });
        if (res.ok) {
          onRefreshStats();
          window.dispatchEvent(new CustomEvent("trigger-toast", {
            detail: { message: `Database successfully restored to: ${name}` }
          }));
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleDeleteSnapshot = async (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to delete the snapshot "${name}"?`)) {
      try {
        const res = await fetch(`/api/snapshots/${id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          fetchSnapshots();
          window.dispatchEvent(new CustomEvent("trigger-toast", {
            detail: { message: `Snapshot deleted.` }
          }));
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const [resetting, setResetting] = useState<boolean>(false);

  const handleFactoryReset = async () => {
    if (!window.confirm("CRITICAL WARNING: This will permanently delete all lectures, mistakes, practice logs, daily plans, snapshots, and metrics. This is a complete factory reset. Do you wish to proceed?")) {
      return;
    }
    
    try {
      setResetting(true);
      const res = await fetch("/api/admin/reset", {
        method: "POST",
      });
      if (res.ok) {
        window.dispatchEvent(new CustomEvent("trigger-toast", {
          detail: { message: "System fully reset to factory defaults." }
        }));
        onRefreshStats();
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } else {
        alert("Failed to reset system.");
      }
    } catch (err) {
      console.error(err);
      alert("Error resetting database.");
    } finally {
      setResetting(false);
    }
  };

  const fetchSnapshots = async () => {
    try {
      const res = await fetch("/api/snapshots");
      if (res.ok) {
        const data = await res.json();
        setSnapshots(data);
      }
    } catch (err) {
      console.error("Error loading snapshots:", err);
    }
  };

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/settings");
      const data = await res.json();
      setSettings(data);
      
      setDefaultLectureDuration(data.defaultLectureDuration.toString());
      setRevisionIntervals(data.revisionIntervals);
      setDailyTargetHours(data.dailyTargetHours.toString());
      setCountdownDate(data.countdownDate);

      // Set part 2 settings
      setEnergyDeepWorkHours(data.energyDeepWorkHours || "Morning");
      setHealthWeightRetention(data.healthWeightRetention !== undefined ? data.healthWeightRetention : 0.4);
      setHealthWeightConfidence(data.healthWeightConfidence !== undefined ? data.healthWeightConfidence : 0.4);
      setHealthWeightMistakes(data.healthWeightMistakes !== undefined ? data.healthWeightMistakes : 0.2);

      // Parse subject durations JSON
      try {
        const durations = JSON.parse(data.subjectDurationsJson || '{"Physics":3.0,"Chemistry":3.0,"Mathematics":3.0}');
        setPhysDuration((durations.Physics || 3.0).toString());
        setChemDuration((durations.Chemistry || 3.0).toString());
        setMathDuration((durations.Mathematics || 3.0).toString());
      } catch (e) {
        console.error("Error parsing subject durations:", e);
      }
    } catch (err) {
      console.error("Error loading settings:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setSuccess(false);

      // Re-compile subject durations JSON
      const subjectDurations = {
        Physics: parseFloat(physDuration) || 3.0,
        Chemistry: parseFloat(chemDuration) || 3.0,
        Mathematics: parseFloat(mathDuration) || 3.0,
      };

      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          defaultLectureDuration: parseFloat(defaultLectureDuration),
          revisionIntervals,
          dailyTargetHours: parseFloat(dailyTargetHours),
          countdownDate,
          energyDeepWorkHours,
          healthWeightRetention,
          healthWeightConfidence,
          healthWeightMistakes,
          subjectDurationsJson: JSON.stringify(subjectDurations),
        }),
      });

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
        onRefreshStats();
      }
    } catch (err) {
      console.error("Error saving settings:", err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-zinc-500 font-mono text-xs animate-pulse">
        RETRIEVING COMMAND MODULE PREFERENCES...
      </div>
    );
  }

  // Parse intervals for visual timeline
  const intervals = revisionIntervals.split(",").map(Number).filter(n => !isNaN(n));

  return (
    <div className="space-y-6 max-w-4xl mx-auto" id="settings-view">
      <div>
        <h2 className="text-lg font-mono font-medium text-white tracking-wider uppercase flex items-center space-x-2">
          <Sparkles className="w-5 h-5 text-blue-500" />
          <span>System Settings & Tuning Policies</span>
        </h2>
        <p className="text-soph-muted text-xs font-mono mt-0.5">
          Tune the algorithmic weights, cognitive parameters, learning speeds, and sleep-energy configurations of Athena.
        </p>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        
        {/* Core Constraints Card */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-6 space-y-5" id="settings-core-card">
          <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider border-b border-soph-border pb-2.5">
            1. Core JEE Parameters & Deadlines
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="flex flex-col space-y-1.5">
              <label className="text-soph-muted font-mono text-[10px] uppercase flex items-center space-x-1.5">
                <Clock className="w-3.5 h-3.5 text-zinc-600" />
                <span>Base Study Hours Allocator</span>
              </label>
              <input
                type="number"
                step="0.5"
                value={defaultLectureDuration}
                onChange={(e) => setDefaultLectureDuration(e.target.value)}
                required
                className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none focus:border-blue-500"
              />
              <span className="text-[10px] text-soph-dark-muted font-mono uppercase">Allocated study hour block per lecture package</span>
            </div>

            <div className="flex flex-col space-y-1.5">
              <label className="text-soph-muted font-mono text-[10px] uppercase flex items-center space-x-1.5">
                <Layers className="w-3.5 h-3.5 text-zinc-600" />
                <span>Default Daily Study Goal</span>
              </label>
              <input
                type="number"
                step="0.5"
                value={dailyTargetHours}
                onChange={(e) => setDailyTargetHours(e.target.value)}
                required
                className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none focus:border-blue-500"
              />
              <span className="text-[10px] text-soph-dark-muted font-mono uppercase">Target core hours for daily plan generations</span>
            </div>

            <div className="flex flex-col space-y-1.5">
              <label className="text-soph-muted font-mono text-[10px] uppercase flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-zinc-600" />
                <span>JEE Main Countdown Deadline</span>
              </label>
              <input
                type="date"
                value={countdownDate}
                onChange={(e) => setCountdownDate(e.target.value)}
                required
                className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none focus:border-blue-500"
              />
              <span className="text-[10px] text-soph-dark-muted font-mono uppercase">Countdown target for metrics & complete simulations</span>
            </div>

            <div className="flex flex-col space-y-1.5">
              <label className="text-soph-muted font-mono text-[10px] uppercase flex items-center space-x-1.5">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                <span>Deep Work Sleep Slot Preference</span>
              </label>
              <select
                value={energyDeepWorkHours}
                onChange={(e) => setEnergyDeepWorkHours(e.target.value)}
                className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none focus:border-blue-500"
              >
                <option value="Morning">Morning (06:00 - 12:00) Peak Energy</option>
                <option value="Afternoon">Afternoon (12:00 - 18:00) Linear Focus</option>
                <option value="Night">Night (18:00 - 24:00) Nocturnal Flow</option>
              </select>
              <span className="text-[10px] text-soph-dark-muted font-mono uppercase">Directs the Optimizer to map core sessions based on diurnal energy models</span>
            </div>
          </div>
        </div>

        {/* Intelligence Engine Weights Tuning */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-6 space-y-5" id="settings-intelligence-card">
          <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider border-b border-soph-border pb-2.5 flex items-center space-x-1.5">
            <Heart className="w-4 h-4 text-rose-500" />
            <span>2. Chapter Health Weight Tuning (Must Sum to 1.0)</span>
          </h3>

          <div className="space-y-4">
            <div className="flex flex-col space-y-2">
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-soph-muted uppercase">Retention Half-Life (Weight)</span>
                <span className="text-white font-bold">{(healthWeightRetention * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={healthWeightRetention}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setHealthWeightRetention(val);
                }}
                className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
            </div>

            <div className="flex flex-col space-y-2">
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-soph-muted uppercase">Practice & Test Confidence (Weight)</span>
                <span className="text-white font-bold">{(healthWeightConfidence * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={healthWeightConfidence}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setHealthWeightConfidence(val);
                }}
                className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>

            <div className="flex flex-col space-y-2">
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-soph-muted uppercase">Error & Mistake Frequencies (Weight)</span>
                <span className="text-white font-bold">{(healthWeightMistakes * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={healthWeightMistakes}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setHealthWeightMistakes(val);
                }}
                className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
              />
            </div>

            <div className="flex items-center space-x-2 text-[10px] font-mono text-soph-muted bg-soph-bg p-3 rounded-lg border border-soph-border-light leading-relaxed">
              <AlertCircle className="w-4 h-4 text-blue-400 shrink-0" />
              <span>
                Weights will automatically normalize when evaluated by the optimizer. Sum currently totals: {((healthWeightRetention + healthWeightConfidence + healthWeightMistakes) * 100).toFixed(0)}%.
              </span>
            </div>
          </div>
        </div>

        {/* Learning speeds durations */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-6 space-y-5" id="settings-pacing-card">
          <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider border-b border-soph-border pb-2.5">
            3. Subject-Specific Lecture Learning Speeds (Hours per Lecture)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
            <div className="flex flex-col space-y-1.5">
              <span className="text-soph-muted uppercase">Physics Speed</span>
              <input
                type="number"
                step="0.1"
                value={physDuration}
                onChange={(e) => setPhysDuration(e.target.value)}
                required
                className="bg-soph-bg border border-soph-border-light text-white rounded-lg p-2.5 focus:outline-none"
              />
            </div>

            <div className="flex flex-col space-y-1.5">
              <span className="text-soph-muted uppercase">Chemistry Speed</span>
              <input
                type="number"
                step="0.1"
                value={chemDuration}
                onChange={(e) => setChemDuration(e.target.value)}
                required
                className="bg-soph-bg border border-soph-border-light text-white rounded-lg p-2.5 focus:outline-none"
              />
            </div>

            <div className="flex flex-col space-y-1.5">
              <span className="text-soph-muted uppercase">Mathematics Speed</span>
              <input
                type="number"
                step="0.1"
                value={mathDuration}
                onChange={(e) => setMathDuration(e.target.value)}
                required
                className="bg-soph-bg border border-soph-border-light text-white rounded-lg p-2.5 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Spaced Intervals visualizer and config */}
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-6 space-y-5" id="settings-intervals-card">
          <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider border-b border-soph-border pb-2.5">
            4. Spaced Repetition Core Interval Policies
          </h3>

          <div className="flex flex-col space-y-1.5">
            <label className="text-soph-muted font-mono text-[10px] uppercase flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5 text-zinc-600" />
              <span>Intervals Array (Comma Separated Days)</span>
            </label>
            <input
              type="text"
              value={revisionIntervals}
              onChange={(e) => setRevisionIntervals(e.target.value)}
              required
              className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="border border-soph-border-light bg-soph-bg p-4 rounded-lg space-y-3 font-mono">
            <h4 className="text-[10px] text-soph-muted uppercase tracking-wider font-semibold">RETIREMENT RETENTION ROADMAP</h4>
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              <div className="flex items-center space-x-1.5 text-[10px] text-soph-muted">
                <span>LEC</span>
                <span className="text-soph-dark-muted">➜</span>
              </div>
              {intervals.map((days, idx) => (
                <div key={idx} className="flex items-center space-x-1.5 text-[10px]">
                  <span className="bg-soph-card px-2.5 py-1.5 rounded-lg text-white border border-soph-border-light font-bold">
                    Lvl {idx} ({days}d)
                  </span>
                  {idx < intervals.length - 1 && <span className="text-soph-dark-muted">➜</span>}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Save button and status feedback */}
        <div className="flex justify-between items-center bg-soph-sidebar border border-soph-border p-5 rounded-xl">
          {success ? (
            <span className="text-emerald-400 font-mono text-xs animate-fade-in flex items-center space-x-1.5">
              <AlertCircle className="w-4 h-4 text-emerald-500" />
              <span>Athena intelligence parameters updated successfully.</span>
            </span>
          ) : (
            <div></div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex items-center space-x-1.5 bg-white hover:bg-zinc-200 text-black font-mono text-xs py-2.5 px-4 rounded-lg cursor-pointer transition-colors font-bold"
          >
            <Save className="w-4 h-4 text-blue-600" />
            <span>{saving ? "SAVING..." : "SAVE PARAMETERS"}</span>
          </button>
        </div>

      </form>

      {/* ATHENA COGNITIVE SIMULATION & DECISION SYSTEM */}
      <div className="space-y-6 pt-6 border-t border-soph-border mt-8 animate-fade-in" id="simulation-engine-view">
        <div>
          <h2 className="text-sm font-mono font-bold text-white tracking-wider uppercase flex items-center space-x-2">
            <Zap className="w-4 h-4 text-blue-400" />
            <span>Athena JEE Rank Simulation & Strategy Console</span>
          </h2>
          <p className="text-soph-muted text-xs font-mono mt-0.5">
            Model the systemic outcomes of changing your study volume or strategy before running changes live.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Controllers (2/5 Cols) */}
          <div className="lg:col-span-2 space-y-5 bg-soph-sidebar border border-soph-border p-5 rounded-xl">
            <h3 className="text-[11px] font-mono font-bold text-white uppercase tracking-wider border-b border-soph-border pb-2 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-zinc-400" /> Control Parameters
            </h3>

            {/* Slider for Hours */}
            <div className="flex flex-col space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-soph-muted uppercase">Target Daily Hours</span>
                <span className="text-white font-bold">{simHours} hr / day</span>
              </div>
              <input
                type="range"
                min="4.0"
                max="16.0"
                step="0.5"
                value={simHours}
                onChange={(e) => setSimHours(parseFloat(e.target.value))}
                className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <span className="text-[9px] text-soph-dark-muted font-mono leading-tight">
                {simHours >= 11.0 ? "⚠️ Danger: Extreme burn out risk detected" : simHours >= 8.0 ? "✓ Sweet spot for maximum expected rank optimization" : "✓ Safe pace, but may extend preparation timeline"}
              </span>
            </div>

            {/* Strategy Select */}
            <div className="flex flex-col space-y-1.5 pt-2">
              <label className="text-soph-muted font-mono text-[10px] uppercase">Active Strategic Mode</label>
              <select
                value={simStrategy}
                onChange={(e) => setSimStrategy(e.target.value)}
                className="bg-soph-bg border border-soph-border text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none focus:border-blue-500"
              >
                <option value="balanced">Balanced Optimizer (Optimal Weight)</option>
                <option value="aggressive">Aggressive Push (High expected marks, high burnout risk)</option>
                <option value="safe">Safe Pass (Slower paced, maximum revision depth)</option>
                <option value="crash_course">Crash Course (Ultra-fast syllabus coverage, lower retention)</option>
                <option value="revision_heavy">Revision Heavy (Max memory strength priority)</option>
              </select>
              <p className="text-[9px] text-soph-dark-muted font-mono leading-normal mt-1">
                Strategy alters how the Athena scheduler weighs overdue Space Repetition items relative to new syllabus lectures.
              </p>
            </div>

            {/* Sunday self-calibration button */}
            <div className="pt-4 border-t border-soph-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-soph-muted font-mono uppercase font-bold">Neural Model Adaptive State</span>
                <span className="text-[9px] font-mono text-emerald-400 bg-emerald-950/20 px-1.5 py-0.5 rounded border border-emerald-900/30 font-bold">CALIBRATED</span>
              </div>
              <button
                type="button"
                onClick={triggerCalibration}
                disabled={calibrating}
                className="w-full flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-soph-border text-white text-[10px] font-mono font-bold py-2 rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 text-blue-400 ${calibrating ? "animate-spin" : ""}`} />
                <span>{calibrating ? "CALIBRATING MODELS..." : "RECALIBRATE ATHENA COGNITIVE ENGINES"}</span>
              </button>
              {calibrationResult && (
                <p className="text-[9px] text-emerald-400 font-mono leading-relaxed mt-1 bg-emerald-950/25 border border-emerald-900/30 p-2 rounded-lg">
                  {calibrationResult}
                </p>
              )}
            </div>
          </div>

          {/* Results (3/5 Cols) */}
          <div className="lg:col-span-3 bg-soph-sidebar border border-soph-border p-6 rounded-xl flex flex-col justify-between space-y-6">
            <div>
              <h3 className="text-[11px] font-mono font-bold text-white uppercase tracking-wider border-b border-soph-border pb-2 flex items-center gap-1.5 mb-4">
                <BarChart3 className="w-3.5 h-3.5 text-zinc-400" /> Simulated Outcomes
              </h3>

              {runningSim ? (
                <div className="py-12 text-center text-[10px] font-mono text-soph-muted animate-pulse">
                  COMPUTING OPTIMIZER OUTCOMES...
                </div>
              ) : simResult ? (
                <div className="grid grid-cols-2 gap-4">
                  {/* Expected Score */}
                  <div className="bg-soph-bg border border-soph-border p-4 rounded-xl space-y-1">
                    <span className="text-[9px] font-mono text-soph-muted uppercase block">EXPECTED JEE SCORE</span>
                    <span className="text-2xl font-mono font-bold text-white">{simResult.expectedMarks} <span className="text-xs text-soph-muted font-sans">/ 300</span></span>
                    <div className="w-full bg-zinc-800 h-1 rounded overflow-hidden mt-2">
                      <div className="bg-blue-500 h-full" style={{ width: `${(simResult.expectedMarks / 300) * 100}%` }}></div>
                    </div>
                  </div>

                  {/* Expected Rank */}
                  <div className="bg-soph-bg border border-soph-border p-4 rounded-xl space-y-1">
                    <span className="text-[9px] font-mono text-soph-muted uppercase block">PREDICTED JEE RANK</span>
                    <span className="text-2xl font-mono font-bold text-emerald-400"># {simResult.expectedRank.toLocaleString()}</span>
                    <span className="text-[8px] font-mono text-soph-dark-muted block uppercase">Estimated from current prep status</span>
                  </div>

                  {/* Projected Completion Date */}
                  <div className="bg-soph-bg border border-soph-border p-4 rounded-xl space-y-1">
                    <span className="text-[9px] font-mono text-soph-muted uppercase block">PROJECTED COMPLETION</span>
                    <span className="text-sm font-mono font-bold text-white">{new Date(simResult.finishDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    <span className="text-[9px] font-mono text-soph-dark-muted block uppercase">Syllabus finishing line</span>
                  </div>

                  {/* Timeline Buffer */}
                  <div className="bg-soph-bg border border-soph-border p-4 rounded-xl space-y-1">
                    <span className="text-[9px] font-mono text-soph-muted uppercase block">TIMELINE BUFFER</span>
                    <span className={`text-sm font-mono font-bold ${simResult.buffer >= 0 ? "text-blue-400" : "text-rose-400"}`}>
                      {simResult.buffer >= 0 ? `+${simResult.buffer} Days` : `${simResult.buffer} Days`}
                    </span>
                    <span className="text-[9px] font-mono text-soph-dark-muted block uppercase">Days left till JEE main</span>
                  </div>

                  {/* Stress & Burnout risks */}
                  <div className="col-span-2 bg-soph-bg border border-soph-border p-4 rounded-xl flex items-center justify-between gap-4">
                    <div className="space-y-1 flex-1">
                      <span className="text-[9px] font-mono text-soph-muted uppercase block">STUDENT STRESS METRIC</span>
                      <div className="flex items-center gap-3">
                        <div className="w-full bg-zinc-800 h-1.5 rounded overflow-hidden">
                          <div className={`h-full ${simResult.stress > 80 ? "bg-rose-500" : simResult.stress > 50 ? "bg-yellow-500" : "bg-emerald-500"}`} style={{ width: `${simResult.stress}%` }}></div>
                        </div>
                        <span className="text-[10px] font-mono text-white font-bold">{simResult.stress}%</span>
                      </div>
                    </div>
                    <div className="space-y-1 flex-1">
                      <span className="text-[9px] font-mono text-soph-muted uppercase block">BURNOUT COEFFICIENT</span>
                      <div className="flex items-center gap-3">
                        <div className="w-full bg-zinc-800 h-1.5 rounded overflow-hidden">
                          <div className={`h-full ${simResult.burnoutRisk > 80 ? "bg-rose-500" : simResult.burnoutRisk > 50 ? "bg-yellow-500" : "bg-emerald-500"}`} style={{ width: `${simResult.burnoutRisk}%` }}></div>
                        </div>
                        <span className="text-[10px] font-mono text-white font-bold">{simResult.burnoutRisk}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-[10px] font-mono text-soph-muted">
                  No simulation results computed.
                </div>
              )}
            </div>

            <div className="text-[10px] font-mono text-soph-dark-muted bg-soph-bg border border-soph-border-light p-3 rounded-lg leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-zinc-500 inline mr-1 shrink-0 align-middle" />
              <span>
                Simulated outcomes are driven by the Athena JEE Rank Engine, drawing calculations from current remaining syllabus blocks ({simResult ? simResult.totalHoursRemaining : 0}h) and your daily hour targets.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SYSTEM SNAPSHOTS & BACKUPS CARD */}
      <div className="bg-soph-sidebar border border-soph-border rounded-xl p-6 space-y-5 mt-6" id="system-snapshots-panel">
        <div>
          <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider border-b border-soph-border pb-2.5 flex items-center gap-1.5">
            <Database className="w-4 h-4 text-blue-500" />
            <span>Athena OS Snapshot Management & Recovery (Rollbacks)</span>
          </h3>
          <p className="text-[10px] text-soph-muted font-mono mt-1 leading-relaxed">
            Create snapshot points of the entire system database. Rollback the active schedule, revision levels, completed items, and learning models to any snapshot at any time.
          </p>
        </div>

        {/* Snapshot list */}
        <div className="space-y-3">
          {snapshots.length === 0 ? (
            <div className="text-center py-6 text-soph-dark-muted font-mono text-[10px] border border-dashed border-soph-border rounded-xl">
              NO ACTIVE SNAPSHOTS PRESERVED
            </div>
          ) : (
            <div className="border border-soph-border bg-soph-bg rounded-xl overflow-hidden divide-y divide-soph-border">
              {snapshots.map((snap) => (
                <div key={snap.id} className="p-3.5 flex items-center justify-between hover:bg-zinc-900/30 transition-colors">
                  <div className="flex items-center space-x-3">
                    <History className="w-4 h-4 text-zinc-500" />
                    <div>
                      <span className="text-xs font-mono font-bold text-white block">{snap.name}</span>
                      <span className="text-[9px] font-mono text-soph-dark-muted uppercase">Created {new Date(snap.createdAt).toLocaleString()} • System Date: {snap.date}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleRestoreSnapshot(snap.id, snap.name)}
                      className="bg-blue-600/10 hover:bg-blue-600/20 border border-blue-500/20 text-blue-400 font-mono text-[10px] px-2.5 py-1 rounded cursor-pointer transition-colors"
                    >
                      RESTORE POINT
                    </button>
                    <button
                      onClick={() => handleDeleteSnapshot(snap.id, snap.name)}
                      className="text-rose-500 hover:text-rose-400 p-1 cursor-pointer transition-colors"
                      title="Delete Snapshot"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Create Snapshot Form */}
        <form onSubmit={handleCreateSnapshot} className="flex items-center gap-3 pt-2">
          <input
            type="text"
            placeholder="e.g., Weekly Backup - Week 27 Peak Push"
            value={snapshotName}
            onChange={(e) => setSnapshotName(e.target.value)}
            required
            className="flex-1 bg-soph-bg border border-soph-border text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none"
          />
          <button
            type="submit"
            disabled={creatingSnapshot}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs py-2.5 px-4 rounded-lg cursor-pointer transition-colors font-bold"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{creatingSnapshot ? "CREATING..." : "CREATE SNAPSHOT"}</span>
          </button>
        </form>

        {/* FACTORY RESET SYSTEM BUTTON */}
        <div className="border border-rose-500/20 bg-rose-500/5 rounded-xl p-4.5 space-y-3 mt-4" id="factory-reset-container">
          <div className="flex items-start space-x-3">
            <Trash2 className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
            <div className="space-y-1 flex-1">
              <span className="text-[10px] font-mono text-rose-400 font-bold uppercase block">Factory Reset Database</span>
              <p className="text-[9px] font-mono text-zinc-400 leading-relaxed">
                Revert Athena back to its clean Day-One state. This permanently purges all active/backlog lectures, checklists, mistakes, revision plans, snapshots, and customized models.
              </p>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={resetting}
              onClick={handleFactoryReset}
              className="bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/30 text-[10px] font-mono font-bold px-4 py-2 rounded-lg cursor-pointer transition-all uppercase tracking-wider"
              id="factory-reset-btn"
            >
              {resetting ? "PURGING DATABASE..." : "FACTORY RESET ALL DATA"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
