import React, { useState, useEffect } from "react";
import { PracticeSession, Test } from "../types";
import { Calendar, Clock, Award, Plus, Trash2, CheckCircle2, Circle, RefreshCw, ClipboardList, PenTool, CheckSquare, Target, AlertTriangle, HelpCircle, ShieldAlert } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface TestsPageProps {
  date: string;
  onRefreshStats: () => void;
}

export default function TestsPage({ date, onRefreshStats }: TestsPageProps) {
  const [activeTab, setActiveTab] = useState<"tests" | "practice" | "mistakes">("tests");
  
  // Practice states
  const [practiceSessions, setPracticeSessions] = useState<PracticeSession[]>([]);
  const [loadingPractice, setLoadingPractice] = useState<boolean>(true);
  const [showPracticeForm, setShowPracticeForm] = useState<boolean>(false);
  const [practiceSubject, setPracticeSubject] = useState<string>("Physics");
  const [practiceChapter, setPracticeChapter] = useState<string>("");
  const [questionsCount, setQuestionsCount] = useState<string>("30");
  const [durationMinutes, setDurationMinutes] = useState<string>("60");
  const [practiceNotes, setPracticeNotes] = useState<string>("");
  const [submittingPractice, setSubmittingPractice] = useState<boolean>(false);

  // Test states
  const [tests, setTests] = useState<Test[]>([]);
  const [loadingTests, setLoadingTests] = useState<boolean>(true);
  const [showTestForm, setShowTestForm] = useState<boolean>(false);
  const [testTitle, setTestTitle] = useState<string>("");
  const [testDate, setTestDate] = useState<string>(date);
  const [testSyllabus, setTestSyllabus] = useState<string>("");
  const [testDuration, setTestDuration] = useState<string>("3.0");
  const [submittingTest, setSubmittingTest] = useState<boolean>(false);
  
  // Scoring modal state
  const [scoringTestId, setScoringTestId] = useState<string | null>(null);
  const [testScore, setTestScore] = useState<string>("80");

  // Mistake States
  const [mistakes, setMistakes] = useState<any[]>([]);
  const [loadingMistakes, setLoadingMistakes] = useState<boolean>(true);
  const [showMistakeForm, setShowMistakeForm] = useState<boolean>(false);
  const [mistakeSubject, setMistakeSubject] = useState<string>("Physics");
  const [mistakeChapter, setMistakeChapter] = useState<string>("");
  const [mistakeConcept, setMistakeConcept] = useState<string>("");
  const [mistakeFormula, setMistakeFormula] = useState<string>("");
  const [mistakeType, setMistakeType] = useState<string>("Calculation");
  const [mistakeSource, setMistakeSource] = useState<string>("Mock Test Series");
  const [submittingMistake, setSubmittingMistake] = useState<boolean>(false);

  // Flashcard Drill states
  const [revealFormulaId, setRevealFormulaId] = useState<string | null>(null);

  useEffect(() => {
    fetchPracticeSessions();
    fetchTests();
    fetchMistakes();
  }, [activeTab]);

  const fetchPracticeSessions = async () => {
    try {
      setLoadingPractice(true);
      const res = await fetch("/api/practice");
      const data = await res.json();
      setPracticeSessions(data);
    } catch (err) {
      console.error("Error fetching practice logs:", err);
    } finally {
      setLoadingPractice(false);
    }
  };

  const fetchTests = async () => {
    try {
      setLoadingTests(true);
      const res = await fetch("/api/tests");
      const data = await res.json();
      setTests(data);
    } catch (err) {
      console.error("Error fetching mock tests:", err);
    } finally {
      setLoadingTests(false);
    }
  };

  const fetchMistakes = async () => {
    try {
      setLoadingMistakes(true);
      const res = await fetch("/api/mistakes");
      if (res.ok) {
        const data = await res.json();
        setMistakes(data);
      }
    } catch (err) {
      console.error("Error fetching mistakes:", err);
    } finally {
      setLoadingMistakes(false);
    }
  };

  const handleAddPractice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!practiceChapter.trim()) return;

    try {
      setSubmittingPractice(true);
      const res = await fetch("/api/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          subject: practiceSubject,
          chapter: practiceChapter,
          questionsCount: parseInt(questionsCount) || 0,
          durationMinutes: parseInt(durationMinutes) || 0,
          notes: practiceNotes,
        }),
      });

      if (res.ok) {
        setPracticeChapter("");
        setPracticeNotes("");
        setShowPracticeForm(false);
        fetchPracticeSessions();
        onRefreshStats();
      }
    } catch (err) {
      console.error("Error adding practice session:", err);
    } finally {
      setSubmittingPractice(false);
    }
  };

  const handleAddTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testTitle.trim() || !testSyllabus.trim()) return;

    try {
      setSubmittingTest(true);
      const res = await fetch("/api/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: testTitle,
          date: testDate,
          syllabus: testSyllabus,
          duration: parseFloat(testDuration) || 3.0,
        }),
      });

      if (res.ok) {
        setTestTitle("");
        setTestSyllabus("");
        setShowTestForm(false);
        fetchTests();
        onRefreshStats();
      }
    } catch (err) {
      console.error("Error adding test:", err);
    } finally {
      setSubmittingTest(false);
    }
  };

  const handleCompleteTest = async (id: string, scoreVal: number) => {
    try {
      const res = await fetch(`/api/tests/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          completed: true,
          score: scoreVal,
        }),
      });
      if (res.ok) {
        setScoringTestId(null);
        fetchTests();
        onRefreshStats();
      }
    } catch (err) {
      console.error("Error completing test:", err);
    }
  };

  const handleDeleteTest = async (id: string) => {
    if (!window.confirm("Delete this JRTS test log?")) return;
    try {
      const res = await fetch(`/api/tests/${id}`, { method: "DELETE" });
      if (res.ok) fetchTests();
    } catch (err) {
      console.error("Error deleting test:", err);
    }
  };

  const handleAddMistake = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mistakeChapter.trim() || !mistakeConcept.trim()) return;

    try {
      setSubmittingMistake(true);
      const res = await fetch("/api/mistakes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: mistakeSubject,
          chapter: mistakeChapter,
          concept: mistakeConcept,
          formula: mistakeFormula,
          mistakeType,
          questionSource: mistakeSource,
          lastSeen: date,
        }),
      });

      if (res.ok) {
        setMistakeChapter("");
        setMistakeConcept("");
        setMistakeFormula("");
        setShowMistakeForm(false);
        fetchMistakes();
        onRefreshStats();
      }
    } catch (err) {
      console.error("Error adding mistake:", err);
    } finally {
      setSubmittingMistake(false);
    }
  };

  const handleDeleteMistake = async (id: string) => {
    if (!window.confirm("Permanently archive this mistake record?")) return;
    try {
      const res = await fetch(`/api/mistakes/${id}`, { method: "DELETE" });
      if (res.ok) fetchMistakes();
    } catch (err) {
      console.error("Error deleting mistake:", err);
    }
  };

  const getSubjectColor = (subj: string) => {
    switch (subj.toLowerCase()) {
      case "physics":
        return "text-blue-400 bg-blue-500/10 border border-blue-500/20";
      case "chemistry":
        return "text-emerald-400 bg-emerald-500/10 border border-emerald-500/20";
      case "mathematics":
        return "text-orange-400 bg-orange-500/10 border border-orange-500/20";
      default:
        return "text-zinc-400 bg-zinc-500/10 border border-zinc-500/20";
    }
  };

  // Test metrics
  const completedTests = tests.filter(t => t.completed);
  const totalTestsCount = completedTests.length;
  const avgScore = totalTestsCount > 0 ? Math.round(completedTests.reduce((acc, t) => acc + (t.score || 0), 0) / totalTestsCount) : 0;
  const highestScore = totalTestsCount > 0 ? Math.max(...completedTests.map(t => t.score || 0)) : 0;
  const upcomingCount = tests.filter(t => !t.completed).length;

  return (
    <div className="space-y-6 max-w-6xl mx-auto" id="tests-and-logs-view">
      
      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="test-metrics-grid">
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-4 flex flex-col justify-between">
          <span className="text-soph-muted font-mono text-[10px] uppercase tracking-wider">Completed Tests</span>
          <span className="text-2xl font-mono font-bold text-white mt-1.5">{totalTestsCount}</span>
          <span className="text-soph-muted text-[9px] font-mono mt-1 uppercase">JRTS sessions logged</span>
        </div>
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-4 flex flex-col justify-between">
          <span className="text-soph-muted font-mono text-[10px] uppercase tracking-wider">Average Score</span>
          <span className="text-2xl font-mono font-bold text-blue-400 mt-1.5">{avgScore}%</span>
          <span className="text-soph-muted text-[9px] font-mono mt-1 uppercase">Mean performance</span>
        </div>
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-4 flex flex-col justify-between">
          <span className="text-soph-muted font-mono text-[10px] uppercase tracking-wider">Highest Score</span>
          <span className="text-2xl font-mono font-bold text-emerald-400 mt-1.5">{highestScore}%</span>
          <span className="text-soph-muted text-[9px] font-mono mt-1 uppercase">Record peak score</span>
        </div>
        <div className="bg-soph-sidebar border border-soph-border rounded-xl p-4 flex flex-col justify-between">
          <span className="text-soph-muted font-mono text-[10px] uppercase tracking-wider">Mistakes Logged</span>
          <span className="text-2xl font-mono font-bold text-rose-400 mt-1.5">{mistakes.length}</span>
          <span className="text-soph-muted text-[9px] font-mono mt-1 uppercase">Active error cues</span>
        </div>
      </div>

      {/* Tab select bar */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center border-b border-soph-border pb-2 gap-4">
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab("tests")}
            className={`font-mono text-xs px-4 py-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "tests"
                ? "border-white text-white font-medium"
                : "border-transparent text-soph-muted hover:text-zinc-300"
            }`}
          >
            JRTS TEST CENTER
          </button>
          <button
            onClick={() => setActiveTab("practice")}
            className={`font-mono text-xs px-4 py-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "practice"
                ? "border-white text-white font-medium"
                : "border-transparent text-soph-muted hover:text-zinc-300"
            }`}
          >
            PRACTICE LOGS
          </button>
          <button
            onClick={() => setActiveTab("mistakes")}
            className={`font-mono text-xs px-4 py-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "mistakes"
                ? "border-white text-white font-medium"
                : "border-transparent text-soph-muted hover:text-zinc-300"
            }`}
          >
            ERROR COGNITIVE LOGS
          </button>
        </div>

        <button
          onClick={() => {
            if (activeTab === "practice") setShowPracticeForm(!showPracticeForm);
            else if (activeTab === "tests") setShowTestForm(!showTestForm);
            else setShowMistakeForm(!showMistakeForm);
          }}
          className="flex items-center justify-center space-x-1.5 bg-white text-black font-mono text-[11px] py-1.5 px-3.5 rounded-lg cursor-pointer hover:bg-zinc-200 transition-all font-bold shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-blue-600" />
          <span>{activeTab === "tests" ? "SCHEDULE MOCK" : activeTab === "practice" ? "LOG PRACTICE" : "TAG NEW MISTAKE"}</span>
        </button>
      </div>

      {/* Collapsible Forms */}
      <AnimatePresence>
        {activeTab === "practice" && showPracticeForm && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleAddPractice} className="bg-soph-sidebar border border-soph-border rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4 mb-4" id="add-practice-form">
              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Subject</label>
                <select
                  value={practiceSubject}
                  onChange={(e) => setPracticeSubject(e.target.value)}
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none"
                >
                  <option value="Physics">Physics</option>
                  <option value="Chemistry">Chemistry</option>
                  <option value="Mathematics">Mathematics</option>
                </select>
              </div>

              <div className="flex flex-col space-y-1 col-span-2">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Chapter / Topic</label>
                <input
                  type="text"
                  placeholder="e.g. Newton's Laws of Motion"
                  value={practiceChapter}
                  onChange={(e) => setPracticeChapter(e.target.value)}
                  required
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none placeholder-zinc-700"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Questions Done</label>
                <input
                  type="number"
                  value={questionsCount}
                  onChange={(e) => setQuestionsCount(e.target.value)}
                  required
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Duration (Minutes)</label>
                <input
                  type="number"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  required
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none"
                />
              </div>

              <div className="flex flex-col space-y-1 col-span-2">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Notes / Key Takeaways</label>
                <input
                  type="text"
                  placeholder="e.g. Tricky pulley constraints on Q15. Needs formula review."
                  value={practiceNotes}
                  onChange={(e) => setPracticeNotes(e.target.value)}
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none placeholder-zinc-700"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={submittingPractice}
                  className="w-full bg-soph-card text-white hover:bg-soph-border-light border border-soph-border-light font-mono text-xs py-2.5 px-3 rounded-lg cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {submittingPractice ? "SAVING LOGS..." : "LOG SESSION"}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {activeTab === "tests" && showTestForm && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleAddTest} className="bg-soph-sidebar border border-soph-border rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4 mb-4" id="add-test-form">
              <div className="flex flex-col space-y-1 col-span-2">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Test Title</label>
                <input
                  type="text"
                  placeholder="e.g. JRTS-04 Physics & Chemistry"
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  required
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none placeholder-zinc-700"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Test Date</label>
                <input
                  type="date"
                  value={testDate}
                  onChange={(e) => setTestDate(e.target.value)}
                  required
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Duration (Hours)</label>
                <input
                  type="number"
                  step="0.5"
                  value={testDuration}
                  onChange={(e) => setTestDuration(e.target.value)}
                  required
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none"
                />
              </div>

              <div className="flex flex-col space-y-1 col-span-3">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Syllabus / Topics covered</label>
                <input
                  type="text"
                  placeholder="e.g. Electrostatics, Magnetism, Chemical Kinetics"
                  value={testSyllabus}
                  onChange={(e) => setTestSyllabus(e.target.value)}
                  required
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none placeholder-zinc-700"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={submittingTest}
                  className="w-full bg-soph-card text-white hover:bg-soph-border-light border border-soph-border-light font-mono text-xs py-2.5 px-3 rounded-lg cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {submittingTest ? "SCHEDULING..." : "SCHEDULE JRTS"}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {activeTab === "mistakes" && showMistakeForm && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleAddMistake} className="bg-soph-sidebar border border-soph-border rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4 mb-4" id="add-mistake-form">
              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase font-bold text-rose-400">Subject</label>
                <select
                  value={mistakeSubject}
                  onChange={(e) => setMistakeSubject(e.target.value)}
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none font-bold"
                >
                  <option value="Physics">Physics</option>
                  <option value="Chemistry">Chemistry</option>
                  <option value="Mathematics">Mathematics</option>
                </select>
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Chapter Name</label>
                <input
                  type="text"
                  placeholder="e.g. Electrostatics"
                  value={mistakeChapter}
                  onChange={(e) => setMakeChapter(e)}
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none placeholder-zinc-700"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Concept / Question Hotspot</label>
                <input
                  type="text"
                  placeholder="e.g. Work done by electrostatic torque"
                  value={mistakeConcept}
                  onChange={(e) => setMistakeConcept(e.target.value)}
                  required
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none placeholder-zinc-700"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Mistake Type</label>
                <select
                  value={mistakeType}
                  onChange={(e) => setMistakeType(e.target.value)}
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none"
                >
                  <option value="Calculation">Calculation Error</option>
                  <option value="Conceptual">Conceptual Gap</option>
                  <option value="Formula Recall">Formula Recall Failure</option>
                  <option value="Silly">Silly / Overlooked Value</option>
                </select>
              </div>

              <div className="flex flex-col space-y-1 col-span-2">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Associated Formula / Recall Cue</label>
                <input
                  type="text"
                  placeholder="e.g. W = - pE ( cos theta_2 - cos theta_1 )"
                  value={mistakeFormula}
                  onChange={(e) => setMistakeFormula(e.target.value)}
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none placeholder-zinc-700"
                />
              </div>

              <div className="flex flex-col space-y-1">
                <label className="text-soph-muted font-mono text-[10px] uppercase">Question Source</label>
                <input
                  type="text"
                  placeholder="e.g. HC Verma, Irodov"
                  value={mistakeSource}
                  onChange={(e) => setMistakeSource(e.target.value)}
                  className="bg-soph-bg border border-soph-border-light text-white font-mono text-xs rounded-lg p-2.5 focus:outline-none placeholder-zinc-700"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={submittingMistake}
                  className="w-full bg-rose-600 hover:bg-rose-700 text-white font-mono text-xs py-2.5 px-3 rounded-lg cursor-pointer disabled:opacity-50 transition-colors font-bold"
                >
                  {submittingMistake ? "LOGGER WORKING..." : "ARCHIVE ERROR"}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Render Lists */}
      {activeTab === "practice" ? (
        <div className="space-y-4" id="practice-list-container">
          {loadingPractice ? (
            <div className="py-12 text-center text-soph-muted font-mono text-xs animate-pulse">
              RETRIEVING PRACTICE LOG HISTORY...
            </div>
          ) : practiceSessions.length === 0 ? (
            <div className="bg-soph-sidebar border border-soph-border rounded-xl p-8 text-center font-mono text-xs text-soph-muted">
              No custom practice sessions logged. Complete PYQs to log them here.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {practiceSessions.map((session) => (
                <div
                  key={session.id}
                  className="bg-soph-sidebar border border-soph-border p-5 rounded-xl space-y-3 font-mono hover:border-soph-border-light transition-all duration-300"
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] px-2 py-0.5 rounded border uppercase font-bold ${getSubjectColor(session.subject)}`}>
                      {session.subject}
                    </span>
                    <span className="text-[10px] text-soph-muted">{session.date}</span>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-white truncate">{session.chapter}</h4>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-soph-bg p-2.5 rounded-lg border border-soph-border-light text-soph-muted">
                    <div className="flex items-center space-x-1.5">
                      <PenTool className="w-3.5 h-3.5 text-zinc-500" />
                      <span>{session.questionsCount} Questions</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <Clock className="w-3.5 h-3.5 text-zinc-500" />
                      <span>{session.durationMinutes} Minutes</span>
                    </div>
                  </div>

                  {session.notes && (
                    <p className="text-[10px] text-soph-muted leading-relaxed max-h-[35px] overflow-hidden truncate">
                      Notes: {session.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeTab === "tests" ? (
        <div className="space-y-4" id="tests-list-container">
          {/* Scoring Dialog Modal */}
          {scoringTestId && (
            <div className="bg-soph-sidebar border border-soph-border-light p-5 rounded-xl font-mono text-xs space-y-3 animate-fade-in">
              <span className="text-yellow-500 uppercase font-bold block tracking-wider">Enter Test Score (%)</span>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={testScore}
                  onChange={(e) => setTestScore(e.target.value)}
                  className="bg-soph-bg border border-soph-border p-2.5 text-white font-mono rounded-lg w-24 text-center focus:outline-none focus:border-blue-500"
                />
                <button
                  onClick={() => handleCompleteTest(scoringTestId, parseFloat(testScore))}
                  className="bg-white text-black px-4 py-2.5 rounded-lg hover:bg-zinc-200 cursor-pointer font-medium"
                >
                  SAVE SCORE
                </button>
                <button
                  onClick={() => setScoringTestId(null)}
                  className="text-soph-muted border border-soph-border p-2.5 rounded-lg hover:text-white"
                >
                  CANCEL
                </button>
              </div>
            </div>
          )}

          {loadingTests ? (
            <div className="py-12 text-center text-soph-muted font-mono text-xs animate-pulse">
              RETRIEVING JRTS RECORDS...
            </div>
          ) : tests.length === 0 ? (
            <div className="bg-soph-sidebar border border-soph-border rounded-xl p-8 text-center font-mono text-xs text-soph-muted">
              No tests scheduled. Organize mock exams here.
            </div>
          ) : (
            <div className="bg-soph-sidebar border border-soph-border rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse font-mono text-xs" id="tests-table">
                  <thead>
                     <tr className="border-b border-soph-border bg-soph-bg text-[10px] text-soph-muted uppercase">
                      <th className="py-3.5 px-4 font-normal">Title</th>
                      <th className="py-3.5 px-4 font-normal">Date</th>
                      <th className="py-3.5 px-4 font-normal">Syllabus</th>
                      <th className="py-3.5 px-4 font-normal text-center">Duration</th>
                      <th className="py-3.5 px-4 font-normal text-center">Score</th>
                      <th className="py-3.5 px-4 font-normal text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-soph-border text-zinc-300">
                    {tests.map((test) => (
                      <tr key={test.id} className={`hover:bg-soph-bg/30 transition-colors ${test.completed ? "bg-soph-bg/10 opacity-80" : ""}`}>
                        <td className="py-3.5 px-4 text-white font-medium">{test.title}</td>
                        <td className="py-3.5 px-4 text-soph-muted">{test.date}</td>
                        <td className="py-3.5 px-4 max-w-[200px] truncate" title={test.syllabus}>
                          {test.syllabus}
                        </td>
                        <td className="py-3.5 px-4 text-center text-soph-muted">{test.duration}h</td>
                        <td className="py-3.5 px-4 text-center">
                          {test.completed ? (
                            <span className="text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                              {test.score}%
                            </span>
                          ) : (
                            <button
                              onClick={() => setScoringTestId(test.id)}
                              className="text-[10px] text-yellow-500 border border-yellow-500/20 hover:bg-yellow-500/10 px-2.5 py-1 rounded-lg cursor-pointer transition-all font-bold"
                            >
                              MARK DONE
                            </button>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleDeleteTest(test.id)}
                            className="p-1 text-soph-muted hover:text-red-500 hover:bg-red-950/20 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Mistake logs & interactive recall cues */
        <div className="space-y-4" id="mistakes-list-container">
          {loadingMistakes ? (
            <div className="py-12 text-center text-soph-muted font-mono text-xs animate-pulse">
              LOADING SYSTEM MISTAKE INDEX...
            </div>
          ) : mistakes.length === 0 ? (
            <div className="bg-soph-sidebar border border-soph-border rounded-xl p-8 text-center font-mono text-xs text-soph-muted">
              No mistakes archived. Use the logger to track repeated errors, conceptual gaps, and formula recall failures.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mistakes.map((m) => {
                const isRevealed = revealFormulaId === m.id;
                return (
                  <div key={m.id} className="bg-soph-sidebar border border-soph-border p-5 rounded-xl space-y-3 font-mono hover:border-soph-border-light transition-all duration-300">
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] px-2 py-0.5 rounded border uppercase font-bold ${getSubjectColor(m.subject)}`}>
                        {m.subject}
                      </span>
                      <div className="flex items-center space-x-2">
                        {m.timesRepeated > 1 && (
                          <span className="text-[9px] font-bold text-red-400 bg-red-950/10 border border-red-800/20 py-0.5 px-1.5 rounded">
                            Repeated x{m.timesRepeated}
                          </span>
                        )}
                        <span className="text-[10px] text-soph-muted">{m.mistakeType}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[9px] uppercase tracking-wider text-soph-muted block">{m.chapter}</span>
                      <h4 className="text-xs font-semibold text-white mt-0.5 leading-relaxed">{m.concept}</h4>
                    </div>

                    {/* Formula Cue Card flashcard container */}
                    {m.formula && (
                      <div className="bg-soph-bg p-3 rounded-lg border border-soph-border-light flex flex-col justify-between items-stretch">
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] text-soph-muted uppercase font-bold">Recall Cue Formula</span>
                          <button
                            onClick={() => setRevealFormulaId(isRevealed ? null : m.id)}
                            className="text-[9px] text-blue-400 font-bold hover:underline cursor-pointer"
                          >
                            {isRevealed ? "HIDE CUE" : "REVEAL CUE"}
                          </button>
                        </div>
                        {isRevealed ? (
                          <p className="text-xs text-emerald-400 font-bold mt-1.5 font-mono select-none text-center bg-zinc-950 p-2 rounded">{m.formula}</p>
                        ) : (
                          <div className="flex items-center justify-center space-x-1.5 text-soph-dark-muted font-bold text-[10px] mt-2 py-1 select-none">
                            <HelpCircle className="w-3.5 h-3.5 text-zinc-600" />
                            <span>Formula Hidden (Click reveal to drill memory)</span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex justify-between items-center text-[10px] text-soph-muted pt-2 border-t border-soph-border">
                      <span className="truncate max-w-[150px]">Source: {m.questionSource || "Self Practice"}</span>
                      <button
                        onClick={() => handleDeleteMistake(m.id)}
                        className="text-[9px] text-soph-dark-muted hover:text-red-400 transition-colors cursor-pointer uppercase"
                      >
                        ARCHIVE ERROR
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

    </div>
  );

  function setMakeChapter(e: React.ChangeEvent<HTMLInputElement>) {
    setMistakeChapter(e.target.value);
  }
}
