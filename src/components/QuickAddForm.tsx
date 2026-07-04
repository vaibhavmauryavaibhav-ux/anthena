import React, { useState } from "react";
import { X, RefreshCw, Layers } from "lucide-react";

interface QuickAddFormProps {
  systemDate: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function QuickAddForm({ systemDate, onClose, onSuccess }: QuickAddFormProps) {
  const [subject, setSubject] = useState<string>("Physics");
  const [chapter, setChapter] = useState<string>("");
  const [lectureInput, setLectureInput] = useState<string>("");
  const [title, setTitle] = useState<string>("");
  const [estimatedHours, setEstimatedHours] = useState<string>("3.0");
  const [difficulty, setDifficulty] = useState<string>("Medium");
  const [priority, setPriority] = useState<string>("1.0");
  const [isTodayLecture, setIsTodayLecture] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  // Helper parser for lecture ranges like "5-6" or lists like "5,6"
  function parseLectureNumbers(input: string): number[] {
    const trimmed = input.trim().replace(/\s+/g, "");
    if (!trimmed) return [];

    // Check if it's a range like "5-6"
    if (/^\d+-\d+$/.test(trimmed)) {
      const [start, end] = trimmed.split("-").map(Number);
      const nums = [];
      const lower = Math.min(start, end);
      const upper = Math.max(start, end);
      for (let i = lower; i <= upper; i++) {
        nums.push(i);
      }
      return nums;
    }

    // Check if comma-separated like "5,6,7"
    if (/^\d+(,\d+)*$/.test(trimmed)) {
      return trimmed.split(",").map(Number);
    }

    // Single number
    const num = parseInt(trimmed);
    if (!isNaN(num)) return [num];

    return [];
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!chapter.trim()) {
      setError("Chapter name is required.");
      return;
    }

    const lectureNums = parseLectureNumbers(lectureInput);
    if (lectureNums.length === 0) {
      setError("Please specify a valid lecture number or range (e.g., 5 or 5-6).");
      return;
    }

    try {
      setLoading(true);

      // Create lectures sequentially or in parallel
      await Promise.all(
        lectureNums.map(async (num) => {
          const lecTitle = title.trim() || `Lecture ${num}`;
          const estHrs = parseFloat(estimatedHours) || 3.0;
          const prio = parseFloat(priority) || 1.0;

          const body: any = {
            subject,
            chapter: chapter.trim(),
            lectureNumber: num,
            title: lecTitle,
            estimatedHours: estHrs,
            difficulty,
            priority: prio,
          };

          // If Today's Lecture, save metadata in userNotes to identify it in daily plan
          if (isTodayLecture) {
            body.userNotes = `ADDED_DATE:${systemDate}`;
          } else {
            body.userNotes = "";
          }

          const res = await fetch("/api/lectures", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });

          if (!res.ok) {
            throw new Error(`Failed to create Lecture ${num}`);
          }
        })
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || "An error occurred while creating lectures.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-mono p-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {/* Subject */}
        <div className="space-y-1">
          <label className="text-[10px] font-mono text-soph-muted uppercase block">Subject</label>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full bg-soph-bg border border-soph-border-light rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="Physics">Physics</option>
            <option value="Chemistry">Chemistry</option>
            <option value="Mathematics">Mathematics</option>
          </select>
        </div>

        {/* Difficulty */}
        <div className="space-y-1">
          <label className="text-[10px] font-mono text-soph-muted uppercase block">Difficulty</label>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="w-full bg-soph-bg border border-soph-border-light rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
      </div>

      {/* Chapter */}
      <div className="space-y-1">
        <label className="text-[10px] font-mono text-soph-muted uppercase block">Chapter</label>
        <input
          type="text"
          placeholder="e.g. Current Electricity"
          value={chapter}
          onChange={(e) => setChapter(e.target.value)}
          className="w-full bg-soph-bg border border-soph-border-light rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Lecture Input (Range support) */}
        <div className="space-y-1">
          <label className="text-[10px] font-mono text-soph-muted uppercase block">
            Lecture Number(s)
          </label>
          <input
            type="text"
            placeholder="e.g. 5 or 5-6"
            value={lectureInput}
            onChange={(e) => setLectureInput(e.target.value)}
            className="w-full bg-soph-bg border border-soph-border-light rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
            required
          />
          <span className="text-[8px] text-soph-muted font-mono block leading-none mt-1">
            "5-6" auto-creates Lecture 5 & 6
          </span>
        </div>

        {/* Estimated Hours */}
        <div className="space-y-1">
          <label className="text-[10px] font-mono text-soph-muted uppercase block">
            Est. Hours (Per Lecture)
          </label>
          <input
            type="number"
            step="0.5"
            min="0.5"
            max="12"
            value={estimatedHours}
            onChange={(e) => setEstimatedHours(e.target.value)}
            className="w-full bg-soph-bg border border-soph-border-light rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
            required
          />
        </div>
      </div>

      {/* Title */}
      <div className="space-y-1">
        <label className="text-[10px] font-mono text-soph-muted uppercase block">
          Custom Title <span className="text-zinc-600">(Optional)</span>
        </label>
        <input
          type="text"
          placeholder="Defaults to 'Lecture [No]'"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-soph-bg border border-soph-border-light rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* Category Toggle */}
      <div className="bg-soph-bg border border-soph-border-light p-3.5 rounded-xl space-y-3">
        <label className="text-[10px] font-mono text-soph-muted uppercase block leading-none">
          Lecture Category (Grow Together Philosophy)
        </label>
        
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => setIsTodayLecture(true)}
            className={`py-2 px-3 rounded-lg text-xs font-mono border transition-all flex flex-col items-center justify-center cursor-pointer ${
              isTodayLecture
                ? "bg-blue-600/10 border-blue-500/40 text-blue-400 font-bold"
                : "bg-transparent border-soph-border-light text-soph-muted hover:text-white"
            }`}
          >
            <span>Today's Lecture</span>
            <span className="text-[8px] font-normal mt-0.5 opacity-80">Locks 3.0h Protected</span>
          </button>

          <button
            type="button"
            onClick={() => setIsTodayLecture(false)}
            className={`py-2 px-3 rounded-lg text-xs font-mono border transition-all flex flex-col items-center justify-center cursor-pointer ${
              !isTodayLecture
                ? "bg-purple-600/10 border-purple-500/40 text-purple-400 font-bold"
                : "bg-transparent border-soph-border-light text-soph-muted hover:text-white"
            }`}
          >
            <span>Backlog Lecture</span>
            <span className="text-[8px] font-normal mt-0.5 opacity-80">Optimized Unscheduled</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="bg-soph-bg border border-soph-border-light hover:bg-soph-card text-white font-mono text-xs font-bold py-2.5 rounded-lg cursor-pointer transition-colors"
        >
          CANCEL
        </button>
        <button
          type="submit"
          disabled={loading}
          className="bg-white text-black hover:bg-zinc-200 font-mono text-xs font-bold py-2.5 rounded-lg cursor-pointer transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
        >
          {loading ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>SAVING...</span>
            </>
          ) : (
            <span>ADD LECTURE(S)</span>
          )}
        </button>
      </div>
    </form>
  );
}
