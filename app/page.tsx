"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Upload, Moon, Sun, Plane, CheckCircle, AlertTriangle,
  XCircle, Info, Download, RefreshCw, ChevronDown, ChevronUp,
  FileSpreadsheet, FileText, ClipboardCheck
} from "lucide-react";
import { QCResult, UtilisationEntry, FlagType } from "@/types";

function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = stored === "dark" || (!stored && prefersDark);
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };
  return { dark, toggle };
}

function FileZone({ label, accept, file, onFile, hint }: {
  label: string; accept: string; file: File | null;
  onFile: (f: File) => void; hint?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0]; if (f) onFile(f);
  };
  return (
    <div
      className={`input-file-zone${dragging ? " drag-over" : ""}${file ? " has-file" : ""}`}
      onClick={() => ref.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)} onDrop={handleDrop}
    >
      <input ref={ref} type="file" accept={accept} style={{ display: "none" }}
        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      <div className="flex flex-col items-center gap-2">
        {file ? (
          <>
            <CheckCircle size={20} style={{ color: "var(--success)" }} />
            <span style={{ color: "var(--success)", fontWeight: 600, fontSize: 13 }}>{file.name}</span>
            <span style={{ color: "var(--text-muted)", fontSize: 11 }}>{(file.size / 1024).toFixed(1)} KB · Click to replace</span>
          </>
        ) : (
          <>
            <Upload size={20} style={{ color: "var(--text-muted)" }} />
            <span style={{ color: "var(--text-secondary)", fontWeight: 600, fontSize: 13 }}>{label}</span>
            {hint && <span style={{ color: "var(--text-muted)", fontSize: 11 }}>{hint}</span>}
          </>
        )}
      </div>
    </div>
  );
}

const FLAG_META: Record<FlagType, { label: string; cls: string; icon: React.ReactNode }> = {
  ok: { label: "OK", cls: "badge-ok", icon: <CheckCircle size={10} /> },
  minor_diff: { label: "MINOR DIFF", cls: "badge-info", icon: <Info size={10} /> },
  major_diff: { label: "MAJOR DIFF", cls: "badge-danger", icon: <XCircle size={10} /> },
  major_diff_oases_match: { label: "CHECK TECHLOG", cls: "badge-danger", icon: <AlertTriangle size={10} /> },
  wingtrac_only: { label: "WINGTRAC ONLY", cls: "badge-warn", icon: <AlertTriangle size={10} /> },
  oases_only: { label: "OASES ONLY", cls: "badge-info", icon: <Info size={10} /> },
  missing_techlog: { label: "MISSING TECHLOG", cls: "badge-danger", icon: <XCircle size={10} /> },
};

function FlagBadge({ flag }: { flag: FlagType }) {
  const m = FLAG_META[flag];
  return <span className={`badge ${m.cls}`}>{m.icon} {m.label}</span>;
}

function getCellStyle(flag: FlagType): React.CSSProperties {
  if (flag === "wingtrac_only") return { background: "var(--warn-bg)", color: "var(--warn)", fontWeight: 700 };
  if (flag === "major_diff_oases_match" || flag === "major_diff") return { background: "var(--danger-bg)", color: "var(--danger)", fontWeight: 700 };
  if (flag === "oases_only") return { background: "var(--info-bg)", color: "var(--info)" };
  return {};
}

function UtilisationTable({ entries, showQC }: { entries: UtilisationEntry[]; showQC: boolean }) {
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set());
  const toggle = (d: string) => setExpandedDays(prev => {
    const n = new Set(prev); n.has(d) ? n.delete(d) : n.add(d); return n;
  });
  const maxSectors = Math.max(...entries.map(e => e.sectors.length), 0);

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, fontFamily: "DM Mono, monospace" }}>
        <thead>
          <tr style={{ borderBottom: "2px solid var(--border)" }}>
            <th style={{ padding: "8px 10px", textAlign: "left", color: "var(--text-muted)", fontWeight: 600, whiteSpace: "nowrap" }}>DATE</th>
            {Array.from({ length: maxSectors }, (_, i) => (
              <th key={i} style={{ padding: "8px 6px", textAlign: "center", color: "var(--text-muted)", fontWeight: 600 }}>S{i + 1}</th>
            ))}
            <th style={{ padding: "8px 10px", textAlign: "right", color: "var(--text-muted)", fontWeight: 600 }}>TOT MIN</th>
            <th style={{ padding: "8px 10px", textAlign: "right", color: "var(--text-muted)", fontWeight: 600 }}>HRS</th>
            <th style={{ padding: "8px 10px", textAlign: "right", color: "var(--text-muted)", fontWeight: 600 }}>CYC</th>
            {showQC && <th style={{ padding: "8px 10px", color: "var(--text-muted)", fontWeight: 600 }}>FLAGS</th>}
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => {
            const hasFlags = entry.sectors.some(s => s.flag !== "ok");
            const isExpanded = expandedDays.has(entry.date);
            return (
              <React.Fragment key={entry.date}>
                <tr
                  style={{ borderBottom: "1px solid var(--border)", background: hasFlags ? "rgba(200,98,42,0.03)" : undefined, cursor: showQC && hasFlags ? "pointer" : undefined }}
                  onClick={() => showQC && hasFlags && toggle(entry.date)}
                >
                  <td style={{ padding: "7px 10px", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      {showQC && hasFlags && (isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
                      {entry.date.split("-").reverse().join("/")}
                    </span>
                  </td>
                  {Array.from({ length: maxSectors }, (_, i) => {
                    const sector = entry.sectors[i];
                    if (!sector) return <td key={i} style={{ padding: "7px 6px", textAlign: "center", color: "var(--text-muted)" }}>—</td>;
                    return (
                      <td key={i} style={{ padding: "7px 6px", textAlign: "center", borderRadius: 4, ...getCellStyle(sector.flag as FlagType) }}>
                        {sector.minutes}
                      </td>
                    );
                  })}
                  <td style={{ padding: "7px 10px", textAlign: "right", fontWeight: 600 }}>{entry.totalMin}</td>
                  <td style={{ padding: "7px 10px", textAlign: "right", color: "var(--text-secondary)" }}>{entry.totalHrs.toFixed(2)}</td>
                  <td style={{ padding: "7px 10px", textAlign: "right", color: "var(--text-secondary)" }}>{entry.totalCycles}</td>
                  {showQC && (
                    <td style={{ padding: "7px 10px" }}>
                      {hasFlags && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
                          {[...new Set(entry.sectors.filter(s => s.flag !== "ok").map(s => s.flag))].map(f => (
                            <FlagBadge key={f} flag={f as FlagType} />
                          ))}
                        </div>
                      )}
                    </td>
                  )}
                </tr>
                {showQC && isExpanded && (
                  <tr key={`${entry.date}-detail`} style={{ background: "var(--bg-subtle)" }}>
                    <td colSpan={maxSectors + (showQC ? 5 : 4)} style={{ padding: "8px 16px 12px" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        {entry.sectors.filter(s => s.flag !== "ok").map(s => (
                          <div key={s.sectorIndex} style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "6px 10px", background: "var(--bg-card)", borderRadius: 6, border: "1px solid var(--border)" }}>
                            <span style={{ color: "var(--text-muted)", fontSize: 11, minWidth: 60 }}>Sector {s.sectorIndex}</span>
                            <FlagBadge flag={s.flag as FlagType} />
                            <span style={{ color: "var(--text-secondary)", fontSize: 11, flex: 1 }}>{s.comment}</span>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function QCSummary({ result }: { result: QCResult }) {
  const s = result.summary;
  const items = [
    { label: "Total Sectors", val: s.total, cls: "badge-neutral" },
    { label: "OK", val: s.ok, cls: "badge-ok" },
    { label: "Major Diff / Check Techlog", val: s.majorDiff, cls: "badge-danger" },
    { label: "Wingtrac Only", val: s.wingtracOnly, cls: "badge-warn" },
    { label: "Oases Only", val: s.oasesOnly, cls: "badge-info" },
  ];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
      {items.map(item => (
        <div key={item.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 16px", background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, minWidth: 110 }}>
          <span style={{ fontSize: 22, fontWeight: 700, fontFamily: "DM Mono" }}>{item.val}</span>
          <span style={{ fontSize: 10, color: "var(--text-muted)", textAlign: "center", marginTop: 2 }}>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

function StepHeader({ n, title, subtitle }: { n: number; title: string; subtitle: string }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 20 }}>
      <div style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--accent)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14, flexShrink: 0 }}>{n}</div>
      <div>
        <div style={{ fontWeight: 700, fontSize: 15 }}>{title}</div>
        <div style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 2 }}>{subtitle}</div>
      </div>
    </div>
  );
}



export default function Home() {
  const { dark, toggle } = useTheme();
  const [activeTab, setActiveTab] = useState<"fill" | "qc">("fill");

  const [utilisationFile, setUtilisationFile] = useState<File | null>(null);
  const [utilisationSheets, setUtilisationSheets] = useState<string[]>([]);
  const [utilisationLoading, setUtilisationLoading] = useState(false);
  const [utilisationError, setUtilisationError] = useState("");

  const [oasesFile, setOasesFile] = useState<File | null>(null);
  const [selectedAircraft, setSelectedAircraft] = useState("");
  const [fillMonth, setFillMonth] = useState("");
  const [fillLoading, setFillLoading] = useState(false);
  const [fillResult, setFillResult] = useState<{ entries: UtilisationEntry[]; excelBase64: string; totalFlights: number } | null>(null);
  const [fillError, setFillError] = useState("");

  const [qcOasesFile, setQcOasesFile] = useState<File | null>(null);
  const [wingtracFile, setWingtracFile] = useState<File | null>(null);
  const [qcAircraft, setQcAircraft] = useState("");
  const [qcMonth, setQcMonth] = useState("");
  const [qcLoading, setQcLoading] = useState(false);
  const [qcResult, setQcResult] = useState<{ qcResult: QCResult; excelBase64: string } | null>(null);
  const [qcError, setQcError] = useState("");

  const handleUtilisationFile = async (f: File) => {
    setUtilisationFile(f); setUtilisationSheets([]); setUtilisationError(""); setUtilisationLoading(true);
    try {
      const fd = new FormData(); fd.append("file", f);
      const res = await fetch("/api/parse-utilisation", { method: "POST", body: fd });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setUtilisationSheets(data.sheetNames);
    } catch (e) { setUtilisationError(String(e)); }
    finally { setUtilisationLoading(false); }
  };

  const runFill = async () => {
    if (!oasesFile || !utilisationFile || !selectedAircraft || !fillMonth) return;
    setFillLoading(true); setFillError(""); setFillResult(null);
    try {
      const fd = new FormData();
      fd.append("oasesFile", oasesFile); fd.append("utilisationFile", utilisationFile);
      fd.append("aircraft", selectedAircraft); fd.append("month", fillMonth);
      const res = await fetch("/api/fill-utilisation", { method: "POST", body: fd });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setFillResult(data);
    } catch (e) { setFillError(String(e)); }
    finally { setFillLoading(false); }
  };

  const runQCCheck = async () => {
    if (!qcOasesFile || !wingtracFile || !utilisationFile || !qcAircraft || !qcMonth) return;
    setQcLoading(true); setQcError(""); setQcResult(null);
    try {
      const fd = new FormData();
      fd.append("oasesFile", qcOasesFile); fd.append("wingtracFile", wingtracFile);
      fd.append("utilisationFile", utilisationFile); fd.append("aircraft", qcAircraft); fd.append("month", qcMonth);
      const res = await fetch("/api/run-qc", { method: "POST", body: fd });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setQcResult(data);
    } catch (e) { setQcError(String(e)); }
    finally { setQcLoading(false); }
  };

  const downloadExcel = (base64: string, filename: string) => {
    const link = document.createElement("a");
    link.href = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${base64}`;
    link.download = filename; link.click();
  };

  const selectStyle: React.CSSProperties = {
    width: "100%", padding: "8px 10px", background: "var(--bg-subtle)",
    border: "1px solid var(--border)", borderRadius: 6, color: "var(--text-primary)",
    fontFamily: "Syne, sans-serif", fontSize: 13,
  };
  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "8px 10px", background: "var(--bg-subtle)",
    border: "1px solid var(--border)", borderRadius: 6, color: "var(--text-primary)",
    fontFamily: "DM Mono, monospace", fontSize: 13,
  };
  const labelStyle: React.CSSProperties = {
    fontSize: 11, color: "var(--text-muted)", fontWeight: 600, display: "block", marginBottom: 4,
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <header style={{ borderBottom: "1px solid var(--border)", background: "var(--bg-card)", padding: "0 24px", height: 56, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, boxShadow: "var(--shadow)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: 6, background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Plane size={14} color="white" />
          </div>
          <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: "0.04em" }}>
            UTIL<span style={{ color: "var(--accent)" }}>TRACK</span>
          </span>
          <span style={{ color: "var(--text-muted)", fontSize: 11, marginLeft: 6 }}>Aircraft Utilisation Manager</span>
        </div>
        <button onClick={toggle} style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)", borderRadius: 6, padding: "5px 10px", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, color: "var(--text-secondary)", fontSize: 12 }}>
          {dark ? <Sun size={13} /> : <Moon size={13} />} {dark ? "Light" : "Dark"}
        </button>
      </header>

      <main style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 20px" }}>
        {/* Utilisation Template */}
        <div className="card animate-fade-in" style={{ padding: "20px 24px", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
            <FileSpreadsheet size={16} style={{ color: "var(--accent)" }} />
            <span style={{ fontWeight: 700, fontSize: 13 }}>Utilisation Template</span>
            <span style={{ color: "var(--text-muted)", fontSize: 11 }}>Upload once — reused across fill and QC</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <FileZone label="Drop Utilisation Excel (.xlsx)" accept=".xlsx,.xls" file={utilisationFile} onFile={handleUtilisationFile} hint="MAY_UTILISATION.xlsx or similar" />
            <div>
              {utilisationLoading && <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text-muted)", fontSize: 12, padding: 12 }}><RefreshCw size={14} /> Reading sheets…</div>}
              {utilisationSheets.length > 0 && (
                <div style={{ padding: "12px 14px", background: "var(--bg-subtle)", borderRadius: 8, border: "1px solid var(--border)", height: "100%" }}>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 8, fontWeight: 600 }}>{utilisationSheets.length} AIRCRAFT SHEETS DETECTED</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {utilisationSheets.map(s => <span key={s} className="badge badge-neutral">{s}</span>)}
                  </div>
                </div>
              )}
              {!utilisationLoading && utilisationSheets.length === 0 && utilisationFile && (
                <div style={{ padding: 12, color: "var(--text-muted)", fontSize: 12 }}>No aircraft sheets found.</div>
              )}
            </div>
          </div>
          {utilisationError && <div style={{ marginTop: 10, padding: "8px 12px", background: "var(--danger-bg)", borderRadius: 6, color: "var(--danger)", fontSize: 12 }}>{utilisationError}</div>}
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 0, marginBottom: 20, borderBottom: "2px solid var(--border)" }}>
          {([{ id: "fill" as const, label: "Fill Utilisation", icon: <FileText size={14} /> }, { id: "qc" as const, label: "Quality Check", icon: <ClipboardCheck size={14} /> }]).map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 20px", background: "none", border: "none", borderBottom: activeTab === tab.id ? "2px solid var(--accent)" : "2px solid transparent", marginBottom: -2, color: activeTab === tab.id ? "var(--accent)" : "var(--text-secondary)", fontWeight: activeTab === tab.id ? 700 : 500, fontSize: 13, cursor: "pointer", fontFamily: "Syne, sans-serif", transition: "color 0.15s" }}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* FILL TAB */}
        {activeTab === "fill" && (
          <div className="animate-fade-in">
            <div className="card" style={{ padding: "24px" }}>
              <StepHeader n={1} title="Fill Utilisation from Oases" subtitle="Upload the Oases export for a single aircraft. Flights are sorted by departure time and filled into Sector 1, 2, 3… in order." />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                <FileZone label="Oases Export (.xls / .xlsx)" accept=".xls,.xlsx" file={oasesFile} onFile={setOasesFile} hint="Single aircraft Oases export" />
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div>
                    <label style={labelStyle}>AIRCRAFT</label>
                    <select value={selectedAircraft} onChange={e => setSelectedAircraft(e.target.value)} style={selectStyle}>
                      <option value="">Select aircraft…</option>
                      {utilisationSheets.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    {utilisationSheets.length === 0 && <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Upload utilisation template first.</p>}
                  </div>
                  <div>
                    <label style={labelStyle}>MONTH</label>
                    <input type="month" value={fillMonth} onChange={e => setFillMonth(e.target.value)} style={inputStyle} />
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <button className="btn-primary" onClick={runFill} disabled={!oasesFile || !utilisationFile || !selectedAircraft || !fillMonth || fillLoading}>
                  {fillLoading ? <span style={{ display: "flex", alignItems: "center", gap: 6 }}><RefreshCw size={13} /> Processing…</span> : "Generate Utilisation Data"}
                </button>
                {fillResult && (
                  <button className="btn-secondary" onClick={() => downloadExcel(fillResult.excelBase64, `${selectedAircraft}_${fillMonth}_filled.xlsx`)} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Download size={13} /> Download Excel
                  </button>
                )}
              </div>
              {fillError && <div style={{ marginTop: 12, padding: "10px 14px", background: "var(--danger-bg)", borderRadius: 6, color: "var(--danger)", fontSize: 12 }}>{fillError}</div>}
            </div>

            {fillResult && (
              <div className="card animate-fade-in" style={{ padding: "24px", marginTop: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>{selectedAircraft}</span>
                    <span style={{ color: "var(--text-muted)", fontSize: 12, marginLeft: 10 }}>{fillMonth}</span>
                    <span className="badge badge-ok" style={{ marginLeft: 10 }}>{fillResult.totalFlights} flights</span>
                  </div>
                  <button className="btn-secondary" onClick={() => downloadExcel(fillResult.excelBase64, `${selectedAircraft}_${fillMonth}_filled.xlsx`)} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Download size={13} /> Download Filled Excel
                  </button>
                </div>
                <UtilisationTable entries={fillResult.entries} showQC={false} />
              </div>
            )}
          </div>
        )}

        {/* QC TAB */}
        {activeTab === "qc" && (
          <div className="animate-fade-in">
            <div className="card" style={{ padding: "24px" }}>
              <StepHeader n={2} title="Quality Check — Wingtrac vs Oases" subtitle="Flights matched sequentially by departure order per day. Discrepancies >5 min flagged for techlog verification." />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                <FileZone label="Oases Export (.xls / .xlsx)" accept=".xls,.xlsx" file={qcOasesFile} onFile={setQcOasesFile} hint="Single aircraft Oases export" />
                <FileZone label="Wingtrac Data (.csv)" accept=".csv" file={wingtracFile} onFile={setWingtracFile} hint="wingtrac_data.csv" />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={labelStyle}>AIRCRAFT</label>
                  <select value={qcAircraft} onChange={e => setQcAircraft(e.target.value)} style={selectStyle}>
                    <option value="">Select aircraft…</option>
                    {utilisationSheets.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>MONTH</label>
                  <input type="month" value={qcMonth} onChange={e => setQcMonth(e.target.value)} style={inputStyle} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <button className="btn-primary" onClick={runQCCheck} disabled={!qcOasesFile || !wingtracFile || !utilisationFile || !qcAircraft || !qcMonth || qcLoading}>
                  {qcLoading ? <span style={{ display: "flex", alignItems: "center", gap: 6 }}><RefreshCw size={13} /> Running QC…</span> : "Run Quality Check"}
                </button>
                {qcResult && (
                  <button className="btn-secondary" onClick={() => downloadExcel(qcResult.excelBase64, `${qcAircraft}_${qcMonth}_QC.xlsx`)} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Download size={13} /> Download QC Excel
                  </button>
                )}
              </div>
              {qcError && <div style={{ marginTop: 12, padding: "10px 14px", background: "var(--danger-bg)", borderRadius: 6, color: "var(--danger)", fontSize: 12 }}>{qcError}</div>}
            </div>

            <div style={{ marginTop: 12, padding: "14px 16px", background: "var(--bg-subtle)", borderRadius: 8, border: "1px solid var(--border)", fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.8 }}>
              <strong style={{ color: "var(--text-primary)" }}>QC Logic:</strong> Flights matched sequentially per day by departure order.
              {" "}<strong>≤5 min diff</strong> → ✅ OK, use Oases value.
              {" "}<strong>&gt;5 min diff</strong> → 🔴 flagged for techlog check, highlighted red.
              {" "}<strong>Wingtrac only</strong> (not in Oases) → 🟡 fill with Wingtrac, highlighted yellow.
              {" "}<strong>Oases only</strong> (no Wingtrac) → 🔵 flag for review.
            </div>

            {qcResult && (
              <div className="card animate-fade-in" style={{ padding: "24px", marginTop: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>{qcResult.qcResult.aircraft}</span>
                    <span style={{ color: "var(--text-muted)", fontSize: 12, marginLeft: 10 }}>{qcResult.qcResult.month}</span>
                  </div>
                  <button className="btn-secondary" onClick={() => downloadExcel(qcResult.excelBase64, `${qcAircraft}_${qcMonth}_QC.xlsx`)} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Download size={13} /> Download QC Excel
                  </button>
                </div>
                <QCSummary result={qcResult.qcResult} />
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12, padding: "8px 12px", background: "var(--bg-subtle)", borderRadius: 8, fontSize: 11 }}>
                  <span style={{ color: "var(--text-muted)", fontWeight: 600, marginRight: 4 }}>LEGEND:</span>
                  <span className="badge badge-ok"><CheckCircle size={9} /> OK</span>
                  <span className="badge badge-warn"><AlertTriangle size={9} /> Wingtrac only — review</span>
                  <span className="badge badge-danger"><XCircle size={9} /> Major diff — verify techlog</span>
                  <span className="badge badge-info"><Info size={9} /> Oases only — no Wingtrac</span>
                </div>
                <UtilisationTable entries={qcResult.qcResult.entries} showQC={true} />
              </div>
            )}
          </div>
        )}
      </main>

      <footer style={{ borderTop: "1px solid var(--border)", padding: "16px 24px", textAlign: "center", color: "var(--text-muted)", fontSize: 11, marginTop: 40 }}>
        UtilTrack · Aircraft Utilisation Automation · Threshold: ±5 min discrepancy
      </footer>
    </div>
  );
}
