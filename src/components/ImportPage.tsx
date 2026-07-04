import React, { useState, useRef } from "react";
import { Upload, FileText, CheckCircle2, RefreshCw, AlertCircle, Copy, HelpCircle, Check } from "lucide-react";
import { motion } from "motion/react";

interface ImportPageProps {
  onRefreshLectures: () => void;
}

export default function ImportPage({ onRefreshLectures }: ImportPageProps) {
  const [format, setFormat] = useState<"json" | "csv" | "txt">("csv");
  const [inputText, setInputText] = useState<string>("");
  const [importing, setImporting] = useState<boolean>(false);
  const [successCount, setSuccessCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sampleCsv = `Subject,Chapter,LectureNumber,Title,EstimatedHours,Difficulty,Priority
Physics,Electrostatics,1,Coulomb's Law,3.0,Medium,1.0
Physics,Electrostatics,2,Electric Field,3.0,Medium,1.0
Chemistry,Chemical Bonding,1,Kossel-Lewis Approach,2.5,Easy,1.2
Chemistry,Chemical Bonding,2,Ionic Bond,3.0,Medium,1.0
Mathematics,Complex Numbers,1,Introduction & Algebra,3.0,Easy,1.0
Mathematics,Complex Numbers,2,Conjugate & Modulus,3.5,Hard,1.5`;

  const sampleJson = `[
  {
    "subject": "Physics",
    "chapter": "Electrostatics",
    "lectureNumber": 1,
    "title": "Coulomb's Law",
    "estimatedHours": 3.0,
    "difficulty": "Medium",
    "priority": 1.0
  },
  {
    "subject": "Mathematics",
    "chapter": "Complex Numbers",
    "lectureNumber": 1,
    "title": "Introduction to Complex Plane",
    "estimatedHours": 3.5,
    "difficulty": "Easy",
    "priority": 1.0
  }
]`;

  const handleCopySample = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleImport = async (textToImport?: string) => {
    const rawData = textToImport !== undefined ? textToImport : inputText;
    if (!rawData.trim()) {
      setError("Please paste some data or upload a file first.");
      return;
    }

    try {
      setImporting(true);
      setError(null);
      setSuccessCount(null);

      const res = await fetch("/api/lectures/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format,
          data: rawData,
        }),
      });

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccessCount(result.count);
        setInputText("");
        onRefreshLectures();
      } else {
        setError(result.error || "Failed to parse and import data. Verify column formats.");
      }
    } catch (err: any) {
      setError(err.message || "Network error occurred.");
    } finally {
      setImporting(false);
    }
  };

  // Drag and Drop File Handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    const extension = file.name.split(".").pop()?.toLowerCase();

    // Auto-detect format from file extension
    if (extension === "json") setFormat("json");
    else if (extension === "csv") setFormat("csv");
    else setFormat("txt");

    reader.onload = async (e) => {
      const text = e.target?.result as string;
      setInputText(text);
      handleImport(text);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto" id="import-view">
      <div>
        <h2 className="text-lg font-mono font-medium text-white tracking-wider uppercase">Lecture Bulk Import Engine</h2>
        <p className="text-soph-muted text-xs font-mono mt-0.5">
          Seed your entire JEE lecture series instantly using standard plain files.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Core Import form panel */}
        <div className="md:col-span-2 space-y-4">
          <div className="bg-soph-sidebar border border-soph-border rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-soph-border pb-3">
              <span className="text-soph-muted font-mono text-xs font-semibold">SOURCE FORMAT:</span>
              <div className="flex space-x-2">
                {(["csv", "txt", "json"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => {
                      setFormat(fmt);
                      setError(null);
                      setSuccessCount(null);
                    }}
                    className={`font-mono text-xs px-3 py-1.5 rounded-lg border cursor-pointer uppercase transition-all ${
                      format === fmt
                        ? "bg-white text-black border-white font-medium"
                        : "bg-soph-bg border-soph-border-light text-soph-muted"
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            {/* Drag and Drop Box */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                dragActive
                  ? "border-white bg-soph-card/30 text-white"
                  : "border-soph-border hover:border-zinc-500 bg-soph-bg/40 text-soph-muted"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt,.json"
                className="hidden"
                onChange={handleFileChange}
              />
              <Upload className="w-8 h-8 mb-3 text-zinc-400" />
              <p className="text-xs font-mono font-medium text-zinc-300">
                Drag & drop your .{format} file here or click to browse
              </p>
              <p className="text-[10px] text-soph-dark-muted font-mono mt-1">
                Supports CSV, TXT (Tab-separated) and JSON lists
              </p>
            </div>

            <div className="text-center font-mono text-[10px] text-soph-dark-muted font-semibold uppercase tracking-wider">OR PASTE RAW VALUES BELOW</div>

            {/* Raw Text Input */}
            <div className="flex flex-col space-y-1">
              <textarea
                rows={10}
                placeholder={format === "json" ? "Paste JSON array..." : "Paste CSV columns with headers..."}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="w-full bg-soph-bg border border-soph-border-light text-xs font-mono p-3.5 rounded-lg text-white placeholder-zinc-800 focus:outline-none focus:border-blue-500"
              />
            </div>

            {error && (
              <div className="bg-red-950/20 border border-red-800/40 rounded-lg p-3.5 flex items-start space-x-2 text-red-400 font-mono text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                <span>{error}</span>
              </div>
            )}

            {successCount !== null && (
              <div className="bg-emerald-950/20 border border-emerald-800/40 rounded-lg p-3.5 flex items-start space-x-2 text-emerald-400 font-mono text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                <span>Successfully seeded {successCount} lectures into your command base!</span>
              </div>
            )}

            <button
              onClick={() => handleImport()}
              disabled={importing || !inputText.trim()}
              className="w-full flex items-center justify-center space-x-1.5 bg-white hover:bg-zinc-200 text-black font-mono text-xs py-3 px-4 rounded-lg cursor-pointer transition-colors disabled:opacity-40 font-medium"
            >
              {importing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>PARSING AND VERIFYING DATA SCHEMAS...</span>
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>EXECUTE IMPORT DIRECTIVE</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Templates and tips sidebar */}
        <div className="space-y-4">
          {/* Template Info Card */}
          <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-4">
            <h4 className="text-xs font-mono font-medium text-white uppercase tracking-wider">SCHEMATICS GUIDE</h4>
            <p className="text-soph-muted text-xs font-mono leading-relaxed">
              Ensure your headers match exactly (case-insensitive). Positional inputs are supported even if headers are absent.
            </p>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono text-soph-muted uppercase">
                  {format.toUpperCase()} TEMPLATE
                </span>
                <button
                  onClick={() => handleCopySample(format === "json" ? sampleJson : sampleCsv)}
                  className="text-soph-muted hover:text-white font-mono text-[9px] flex items-center space-x-1 border border-soph-border-light px-2.5 py-1.5 rounded-lg bg-soph-bg hover:bg-soph-card cursor-pointer transition-all"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? "COPIED" : "COPY SAMPLE"}</span>
                </button>
              </div>

              <pre className="text-[9px] font-mono bg-soph-bg p-3 rounded-lg border border-soph-border-light overflow-x-auto text-soph-muted max-h-[220px]">
                {format === "json" ? sampleJson : sampleCsv}
              </pre>
            </div>
          </div>

          {/* Quick tips card */}
          <div className="bg-soph-sidebar border border-soph-border rounded-xl p-5 space-y-3 font-mono">
            <h4 className="text-xs font-medium text-white uppercase tracking-wider">SYSTEM RULES</h4>
            <ul className="space-y-2 text-[11px] text-soph-muted list-disc list-inside">
              <li>Difficulty can be: Easy, Medium, or Hard.</li>
              <li>Priority is a multiplier (default is 1.0). High multipliers are planned first.</li>
              <li>EstimatedHours defaults to 3.0h if unspecified.</li>
              <li>Checklists are initialized as blank/unstarted on import.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

