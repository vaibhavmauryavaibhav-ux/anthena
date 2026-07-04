import React, { useState } from "react";
import { Lecture } from "../types";
import { Search, Plus, Trash2, CheckCircle2, Circle, Eye, Filter, RefreshCw, CheckSquare, Square, Inbox, Trash, Check, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface LectureDatabaseProps {
  lectures: Lecture[];
  onRefreshLectures: () => void;
}

export default function LectureDatabase({ lectures, onRefreshLectures }: LectureDatabaseProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedSubject, setSelectedSubject] = useState<string>("All");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Bulk Actions Selection State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Add form fields
  const [subject, setSubject] = useState<string>("Physics");
  const [chapter, setChapter] = useState<string>("");
  const [lectureNumber, setLectureNumber] = useState<string>("1");
  const [title, setTitle] = useState<string>("");
  const [estimatedHours, setEstimatedHours] = useState<string>("3.0");
  const [difficulty, setDifficulty] = useState<string>("Medium");
  const [priority, setPriority] = useState<string>("1.0");

  const handleToggleChecklist = async (lectureId: string, field: "lectureDone" | "notesDone" | "homeworkDone" | "dppDone", currentValue: boolean) => {
    try {
      const res = await fetch(`/api/lectures/${lectureId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          [field]: !currentValue,
        }),
      });
      if (res.ok) {
        onRefreshLectures();
      }
    } catch (err) {
      console.error("Error toggling checklist field:", err);
    }
  };

  const handleAddLecture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapter.trim() || !title.trim()) return;

    try {
      setSubmitting(true);
      const res = await fetch("/api/lectures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          chapter,
          lectureNumber: parseInt(lectureNumber) || 1,
          title,
          estimatedHours: parseFloat(estimatedHours) || 3.0,
          difficulty,
          priority: parseFloat(priority) || 1.0,
        }),
      });

      if (res.ok) {
        // Clear fields
        setChapter("");
        setLectureNumber((parseInt(lectureNumber) + 1).toString());
        setTitle("");
        setShowAddForm(false);
        onRefreshLectures();
      }
    } catch (err) {
      console.error("Error adding lecture:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLecture = async (id: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this lecture? This deletes its history and revision status.")) return;

    try {
      const res = await fetch(`/api/lectures/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        onRefreshLectures();
      }
    } catch (err) {
      console.error("Error deleting lecture:", err);
    }
  };

  // Filter Lectures
  const filteredLectures = lectures.filter((lec) => {
    const matchesSearch =
      lec.chapter.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lec.title.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesSubject = selectedSubject === "All" || lec.subject === selectedSubject;
    const matchesStatus = selectedStatus === "All" || lec.status === selectedStatus;

    return matchesSearch && matchesSubject && matchesStatus;
  });

  // Bulk Actions Selection Handlers
  const isAllSelected = filteredLectures.length > 0 && selectedIds.length === filteredLectures.length;
  
  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredLectures.map(l => l.id));
    }
  };

  const handleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(prev => prev.filter(item => item !== id));
    } else {
      setSelectedIds(prev => [...prev, id]);
    }
  };

  const handleBulkComplete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Mark ${selectedIds.length} lectures as 100% complete (Lecture, Notes, Homework, DPP) and insert into Spaced Repetition Revision Engine?`)) return;

    setSubmitting(true);
    try {
      await Promise.all(
        selectedIds.map(async (id) => {
          await fetch(`/api/lectures/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              lectureDone: true,
              notesDone: true,
              homeworkDone: true,
              dppDone: true,
            }),
          });
        })
      );
      setSelectedIds([]);
      onRefreshLectures();
    } catch (err) {
      console.error("Error bulk completing:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Are you sure you want to permanently delete the ${selectedIds.length} selected lectures?`)) return;

    setSubmitting(true);
    try {
      await Promise.all(
        selectedIds.map(async (id) => {
          await fetch(`/api/lectures/${id}`, {
            method: "DELETE",
          });
        })
      );
      setSelectedIds([]);
      onRefreshLectures();
    } catch (err) {
      console.error("Error bulk deleting:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const getDifficultyBadge = (diff: string) => {
    switch (diff.toLowerCase()) {
      case "easy":
        return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
      case "hard":
        return "text-rose-400 bg-rose-500/10 border-rose-500/20";
      case "medium":
      default:
        return "text-yellow-400 bg-yellow-500/10 border-yellow-500/20";
    }
  };

  const getSubjectBadge = (subj: string) => {
    switch (subj.toLowerCase()) {
      case "physics":
      case "p":
        return "text-blue-400 bg-blue-500/10 border-blue-500/20";
      case "chemistry":
      case "c":
        return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
      case "mathematics":
      case "math":
      case "m":
        return "text-orange-400 bg-orange-500/10 border-orange-500/20";
      default:
        return "text-zinc-400 bg-zinc-500/10 border-zinc-500/20";
    }
  };

  return (
    <div className="space-y-6" id="lecture-db-view">
      {/* Search & Actions Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-mono font-medium text-white tracking-wider uppercase flex items-center gap-2">
            <Inbox className="w-5 h-5 text-blue-500" />
            <span>Syllabus Backlog Manager</span>
          </h2>
          <p className="text-soph-muted text-xs font-mono mt-0.5">
            Full-scope coaching first-pass checklist database. Maintain complete transparency of what remains.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const event = new CustomEvent("trigger-tab-change", { detail: "import" });
              window.dispatchEvent(event);
            }}
            className="flex items-center justify-center space-x-1.5 bg-zinc-900 text-zinc-400 border border-soph-border text-xs font-mono py-2 px-3.5 rounded-lg hover:bg-zinc-800 hover:text-white transition-all cursor-pointer"
          >
            <span>BULK IMPORT SYLLABUS</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center justify-center space-x-1.5 bg-white text-black text-xs font-mono py-2 px-3.5 rounded-lg hover:bg-zinc-200 transition-colors duration-200 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>ADD LECTURE</span>
          </button>
        </div>
      </div>

      {/* Manual Collapsible Add Lecture Form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleAddLecture} className="bg-soph-sidebar border border-soph-border rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4" id="add-lecture-form">
              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Subject</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none focus:border-blue-500"
                >
                  <option value="Physics">Physics</option>
                  <option value="Chemistry">Chemistry</option>
                  <option value="Mathematics">Mathematics</option>
                </select>
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Chapter</label>
                <input
                  type="text"
                  placeholder="e.g. Electrostatics"
                  value={chapter}
                  onChange={(e) => setChapter(e.target.value)}
                  required
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none focus:border-blue-500 placeholder-zinc-700"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Lecture Number</label>
                <input
                  type="number"
                  placeholder="e.g. 1"
                  value={lectureNumber}
                  onChange={(e) => setLectureNumber(e.target.value)}
                  required
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Lecture Title</label>
                <input
                  type="text"
                  placeholder="e.g. Coulomb's Law and Fields"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none focus:border-blue-500 placeholder-zinc-700"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Duration (Hours)</label>
                <input
                  type="number"
                  step="0.5"
                  value={estimatedHours}
                  onChange={(e) => setEstimatedHours(e.target.value)}
                  required
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none focus:border-blue-500"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Priority Multiplier</label>
                <input
                  type="number"
                  step="0.1"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  required
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-soph-card text-white hover:bg-soph-border-light border border-soph-border-light font-mono text-xs py-2.5 px-3 rounded-lg cursor-pointer disabled:opacity-50 transition-colors font-bold"
                >
                  {submitting ? "ADDING TO DATABASE..." : "SAVE LECTURE"}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid Filters */}
      <div className="bg-soph-sidebar border border-soph-border rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-4">
        {/* Search Input */}
        <div className="relative w-full lg:w-1/3">
          <Search className="absolute left-3 top-3 h-4 w-4 text-soph-muted" />
          <input
            type="text"
            placeholder="Search by Chapter or Title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-soph-bg border border-soph-border-light pl-9 pr-4 py-2.5 text-xs font-mono rounded-lg text-white placeholder-zinc-700 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Subject Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-soph-muted font-mono text-xs shrink-0 font-bold">Subject:</span>
          {["All", "Physics", "Chemistry", "Mathematics"].map((sub) => (
            <button
              key={sub}
              onClick={() => setSelectedSubject(sub)}
              className={`font-mono text-xs px-3 py-1.5 rounded-lg border cursor-pointer transition-all ${
                selectedSubject === sub
                  ? "bg-white text-black border-white font-bold"
                  : "bg-soph-bg border-soph-border-light text-soph-muted hover:text-white"
              }`}
            >
              {sub}
            </button>
          ))}
        </div>

        {/* Status Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-soph-muted font-mono text-xs shrink-0 font-bold">Status:</span>
          {["All", "not_started", "in_progress", "completed"].map((stat) => (
            <button
              key={stat}
              onClick={() => setSelectedStatus(stat)}
              className={`font-mono text-xs px-3 py-1.5 rounded-lg border cursor-pointer transition-all ${
                selectedStatus === stat
                  ? "bg-white text-black border-white font-bold"
                  : "bg-soph-bg border-soph-border-light text-soph-muted hover:text-white"
              }`}
            >
              {stat.replace("_", " ").toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Action Status Board */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-blue-600/10 border border-blue-500/20 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono text-xs"
          >
            <div className="flex items-center space-x-2 text-blue-400 font-bold">
              <CheckSquare className="w-4 h-4" />
              <span>{selectedIds.length} lectures selected for bulk actions</span>
            </div>
            
            <div className="flex items-center gap-2.5">
              <button
                onClick={handleBulkComplete}
                className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-all uppercase tracking-wider text-[10px]"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Bulk Complete Package</span>
              </button>

              <button
                onClick={handleBulkDelete}
                className="flex items-center space-x-1.5 bg-rose-950/20 hover:bg-rose-950/40 border border-rose-900/30 text-rose-400 font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-all uppercase tracking-wider text-[10px]"
              >
                <Trash className="w-3.5 h-3.5" />
                <span>Bulk Delete</span>
              </button>

              <button
                onClick={() => setSelectedIds([])}
                className="text-soph-muted hover:text-white transition-colors cursor-pointer font-bold px-2 py-1 text-[10px]"
              >
                CLEAR SELECTION
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lectures Spreadsheet Grid */}
      <div className="bg-soph-sidebar border border-soph-border rounded-xl overflow-hidden shadow-xl" id="lectures-table-container">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" id="lectures-table">
            <thead>
              <tr className="border-b border-soph-border bg-soph-bg font-mono text-[10px] text-soph-muted uppercase">
                <th className="py-3.5 px-4 font-bold text-center w-10">
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="p-1 text-soph-muted hover:text-white transition-colors cursor-pointer"
                  >
                    {isAllSelected ? <CheckSquare className="w-4 h-4 text-blue-400" /> : <Square className="w-4 h-4" />}
                  </button>
                </th>
                <th className="py-3.5 px-4 font-bold">Subject</th>
                <th className="py-3.5 px-4 font-bold">Chapter</th>
                <th className="py-3.5 px-4 font-bold">L# & Title</th>
                <th className="py-3.5 px-4 font-bold">Est. Hrs</th>
                <th className="py-3.5 px-4 font-bold text-center bg-soph-bg/25">Checklist Package (All 4 needed)</th>
                <th className="py-3.5 px-4 font-bold text-center">Difficulty</th>
                <th className="py-3.5 px-4 font-bold text-center">Revision</th>
                <th className="py-3.5 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-soph-border font-mono text-xs text-zinc-300">
              {filteredLectures.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-soph-muted">
                    No lectures matched your database queries. Add or import them.
                  </td>
                </tr>
              ) : (
                filteredLectures.map((lec) => {
                  const isSelected = selectedIds.includes(lec.id);
                  return (
                    <tr
                      key={lec.id}
                      className={`hover:bg-soph-bg/30 transition-colors ${
                        lec.status === "completed" ? "bg-emerald-950/5 opacity-85" : ""
                      } ${isSelected ? "bg-blue-950/10" : ""}`}
                    >
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleSelectOne(lec.id)}
                          className="p-1 text-soph-muted hover:text-white transition-colors cursor-pointer"
                        >
                          {isSelected ? <CheckSquare className="w-4 h-4 text-blue-400" /> : <Square className="w-4 h-4" />}
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`text-[10px] px-2 py-0.5 rounded border ${getSubjectBadge(lec.subject)}`}>
                          {lec.subject}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-white font-medium max-w-[150px] truncate" title={lec.chapter}>
                        {lec.chapter}
                      </td>
                      <td className="py-3.5 px-4 max-w-[200px] truncate" title={`${lec.lectureNumber}. ${lec.title}`}>
                        <span className="text-soph-muted mr-1">L{lec.lectureNumber}</span>
                        <span className={lec.status === "completed" ? "text-soph-muted" : "text-zinc-100"}>
                          {lec.title}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-soph-muted">{lec.estimatedHours}h</td>
                      
                      {/* Checklist Package Cells */}
                      <td className="py-3.5 px-4 bg-soph-bg/10 text-center">
                        <div className="flex items-center justify-center space-x-4">
                          <button
                            type="button"
                            onClick={() => handleToggleChecklist(lec.id, "lectureDone", lec.lectureDone)}
                            className={`flex items-center space-x-1 p-1 rounded hover:bg-soph-card transition-colors cursor-pointer ${
                              lec.lectureDone ? "text-blue-400 font-bold" : "text-soph-muted"
                            }`}
                            title="Lecture Completed"
                          >
                            {lec.lectureDone ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                            <span className="text-[10px]">LEC</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleChecklist(lec.id, "notesDone", lec.notesDone)}
                            className={`flex items-center space-x-1 p-1 rounded hover:bg-soph-card transition-colors cursor-pointer ${
                              lec.notesDone ? "text-emerald-400 font-bold" : "text-soph-muted"
                            }`}
                            title="Notes Taken"
                          >
                            {lec.notesDone ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                            <span className="text-[10px]">NOTES</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleChecklist(lec.id, "homeworkDone", lec.homeworkDone)}
                            className={`flex items-center space-x-1 p-1 rounded hover:bg-soph-card transition-colors cursor-pointer ${
                              lec.homeworkDone ? "text-fuchsia-400 font-bold" : "text-soph-muted"
                            }`}
                            title="Homework Done"
                          >
                            {lec.homeworkDone ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                            <span className="text-[10px]">HW</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleChecklist(lec.id, "dppDone", lec.dppDone)}
                            className={`flex items-center space-x-1 p-1 rounded hover:bg-soph-card transition-colors cursor-pointer ${
                              lec.dppDone ? "text-orange-400 font-bold" : "text-soph-muted"
                            }`}
                            title="Daily Practice Problem Finished"
                          >
                            {lec.dppDone ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                            <span className="text-[10px]">DPP</span>
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className={`text-[10px] px-2 py-0.5 rounded border ${getDifficultyBadge(lec.difficulty)}`}>
                          {lec.difficulty}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {lec.status === "completed" ? (
                          <div className="flex flex-col items-center justify-center">
                            <span className="text-yellow-500 font-bold text-[10px]">Level {lec.revisionLevel}</span>
                            <span className="text-[9px] text-soph-muted">Next: {lec.nextRevision || "Fully Rev."}</span>
                          </div>
                        ) : (
                          <span className="text-soph-dark-muted text-[10px]">N/A</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteLecture(lec.id)}
                          className="p-1 text-soph-muted hover:text-red-500 hover:bg-red-950/20 rounded transition-colors cursor-pointer"
                          title="Delete Lecture"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
