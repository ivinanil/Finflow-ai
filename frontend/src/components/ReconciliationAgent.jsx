import { useState, useRef } from "react"
import { Upload, Bot, CheckCircle, AlertCircle, XCircle, GitMerge } from "lucide-react"
import axios from "axios"

export default function ReconciliationAgent() {
  const [bankFile, setBankFile] = useState(null)
  const [expenseFile, setExpenseFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState("")
  const [activeTab, setActiveTab] = useState("matched")
  const bankRef = useRef()
  const expenseRef = useRef()

  const handleRun = async () => {
    if (!bankFile || !expenseFile) return
    setLoading(true)
    setError("")
    try {
      const form = new FormData()
      form.append("bank_statement", bankFile)
      form.append("expense_report", expenseFile)
      const { data } = await axios.post("http://localhost:8000/api/reconciliation-agent", form)
      setResult(data)
    } catch (e) {
      setError(e.response?.data?.detail || "Agent failed to reconcile documents")
    } finally {
      setLoading(false)
    }
  }

  const StatusBadge = ({ status }) => {
    const map = {
      reconciled: { color: "#22c55e", bg: "rgba(34,197,94,0.15)", label: "Reconciled" },
      partially_reconciled: { color: "#E87722", bg: "rgba(232,119,34,0.15)", label: "Partially Reconciled" },
      not_reconciled: { color: "#ef4444", bg: "rgba(239,68,68,0.15)", label: "Not Reconciled" }
    }
    const s = map[status] || map.partially_reconciled
    return (
      <span style={{ background: s.bg, color: s.color, padding: "4px 14px", borderRadius: 20, fontSize: 13, fontWeight: 600 }}>
        {s.label}
      </span>
    )
  }

  const FileUploadBox = ({ label, file, setFile, accept, inputRef, icon: Icon, desc }) => (
    <div
      onClick={() => inputRef.current.click()}
      style={{
        flex: 1, border: file ? "2px solid #E87722" : "2px dashed #444",
        borderRadius: 12, padding: 24, textAlign: "center", cursor: "pointer",
        background: file ? "rgba(232,119,34,0.05)" : "#242424", transition: "all 0.2s"
      }}
    >
      <Icon size={28} color={file ? "#E87722" : "#555"} style={{ margin: "0 auto 10px" }} />
      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4, color: file ? "#E87722" : "#f0f0f0" }}>
        {file ? file.name : label}
      </div>
      <div style={{ fontSize: 12, color: "#555" }}>{desc}</div>
      <input ref={inputRef} type="file" accept={accept}
        onChange={e => setFile(e.target.files[0])} style={{ display: "none" }} />
    </div>
  )

  const Tab = ({ id, label, count, color }) => (
    <button onClick={() => setActiveTab(id)} style={{
      padding: "8px 16px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 500,
      background: activeTab === id ? "rgba(232,119,34,0.15)" : "transparent",
      color: activeTab === id ? "#E87722" : "#666",
      borderBottom: activeTab === id ? "2px solid #E87722" : "2px solid transparent"
    }}>
      {label} {count !== undefined && (
        <span style={{ background: color || "#333", color: "#fff", borderRadius: 10, padding: "1px 7px", fontSize: 11, marginLeft: 6 }}>
          {count}
        </span>
      )}
    </button>
  )

  const matching = result?.matching || {}
  const report = result?.report || {}

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
        <GitMerge size={28} color="#E87722" />
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Reconciliation Agent</h1>
      </div>
      <p style={{ color: "#666", marginBottom: 28, fontSize: 14 }}>
        Upload a bank statement and expense report — agent matches transactions, finds duplicates and produces a reconciliation report.
      </p>

      {/* Upload */}
      <div style={{ display: "flex", gap: 16, marginBottom: 20 }}>
        <FileUploadBox
          label="Upload Bank Statement"
          file={bankFile} setFile={setBankFile}
          accept=".pdf" inputRef={bankRef}
          icon={Upload} desc="PDF bank statement"
        />
        <FileUploadBox
          label="Upload Expense Report"
          file={expenseFile} setFile={setExpenseFile}
          accept=".xlsx,.csv" inputRef={expenseRef}
          icon={Upload} desc="Excel or CSV expense report"
        />
      </div>

      <button className="avant-btn" onClick={handleRun}
        disabled={!bankFile || !expenseFile || loading}
        style={{ width: "100%", padding: 14, fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <Bot size={18} />
        {loading ? "Agent reconciling..." : "Run Reconciliation Agent"}
      </button>

      {error && (
        <div style={{ marginTop: 16, padding: 12, background: "#2a1a1a", borderRadius: 8,
          border: "1px solid #6b2222", color: "#ff6b6b", display: "flex", gap: 8 }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {result && (
        <div style={{ marginTop: 24 }}>

          {/* Summary Header */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <StatusBadge status={report.reconciliation_status} />
              <div style={{ fontSize: 13, color: "#555" }}>{result.total_iterations} agent iterations</div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 12 }}>
              {[
                { label: "Match Rate", value: `${report.match_rate || 0}%`, color: "#22c55e" },
                { label: "Matched", value: matching.matched?.length || 0, color: "#E87722" },
                { label: "Unmatched", value: (matching.unmatched_bank?.length || 0) + (matching.unmatched_expenses?.length || 0), color: "#ef4444" },
                { label: "Duplicates", value: matching.duplicates?.length || 0, color: "#C8960C" },
              ].map((s, i) => (
                <div key={i} style={{ textAlign: "center", background: "#1a1a1a", borderRadius: 8, padding: 12 }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 12, color: "#aaa", marginTop: 4 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 4, marginBottom: 16, borderBottom: "1px solid #2a2a2a", paddingBottom: 0 }}>
            <Tab id="matched" label="Matched" count={matching.matched?.length} color="#E87722" />
            <Tab id="unmatched_bank" label="Unmatched Bank" count={matching.unmatched_bank?.length} color="#ef4444" />
            <Tab id="unmatched_expenses" label="Unmatched Expenses" count={matching.unmatched_expenses?.length} color="#ef4444" />
            <Tab id="duplicates" label="Duplicates" count={matching.duplicates?.length} color="#C8960C" />
            <Tab id="report" label="Report" />
          </div>

          {/* Matched Tab */}
          {activeTab === "matched" && (
            <div className="card">
              {matching.matched?.length === 0 && <div style={{ color: "#555", fontSize: 14 }}>No matched transactions found.</div>}
              {matching.matched?.map((m, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #2a2a2a" }}>
                  <div>
                    <div style={{ fontSize: 13, color: "#f0f0f0", marginBottom: 2 }}>{m.bank_entry}</div>
                    <div style={{ fontSize: 11, color: "#555" }}>Expense: {m.expense_entry}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#22c55e" }}>${m.amount?.toLocaleString()}</div>
                    <div style={{ fontSize: 11, color: "#555" }}>{m.date} · {m.match_confidence}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Unmatched Bank Tab */}
          {activeTab === "unmatched_bank" && (
            <div className="card">
              {matching.unmatched_bank?.length === 0 && <div style={{ color: "#555", fontSize: 14 }}>No unmatched bank transactions.</div>}
              {matching.unmatched_bank?.map((m, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #2a2a2a" }}>
                  <div>
                    <div style={{ fontSize: 13, color: "#f0f0f0", marginBottom: 2 }}>{m.description}</div>
                    <div style={{ fontSize: 11, color: "#ef4444" }}>⚠ {m.reason}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#ef4444" }}>${m.amount?.toLocaleString()}</div>
                    <div style={{ fontSize: 11, color: "#555" }}>{m.date}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Unmatched Expenses Tab */}
          {activeTab === "unmatched_expenses" && (
            <div className="card">
              {matching.unmatched_expenses?.length === 0 && <div style={{ color: "#555", fontSize: 14 }}>No unmatched expense entries.</div>}
              {matching.unmatched_expenses?.map((m, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #2a2a2a" }}>
                  <div>
                    <div style={{ fontSize: 13, color: "#f0f0f0", marginBottom: 2 }}>{m.description}</div>
                    <div style={{ fontSize: 11, color: "#ef4444" }}>⚠ {m.reason}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#ef4444" }}>${m.amount?.toLocaleString()}</div>
                    <div style={{ fontSize: 11, color: "#555" }}>{m.date}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Duplicates Tab */}
          {activeTab === "duplicates" && (
            <div className="card">
              {matching.duplicates?.length === 0 && <div style={{ color: "#555", fontSize: 14 }}>No duplicates found.</div>}
              {matching.duplicates?.map((d, i) => (
                <div key={i} style={{ padding: "10px 0", borderBottom: "1px solid #2a2a2a" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <div style={{ fontSize: 13, color: "#f0f0f0" }}>{d.description}</div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#C8960C" }}>${d.amount?.toLocaleString()}</div>
                  </div>
                  <div style={{ fontSize: 11, color: "#C8960C", marginTop: 4 }}>
                    Appears on: {d.dates?.join(", ")} · Source: {d.source}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Report Tab */}
          {activeTab === "report" && (
            <div>
              <div className="card" style={{ marginBottom: 16, borderLeft: "3px solid #E87722" }}>
                <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>Summary</h3>
                <p style={{ fontSize: 14, color: "#ccc", lineHeight: 1.6 }}>{report.summary}</p>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div className="card">
                  <h3 style={{ margin: "0 0 12px", fontSize: 14, color: "#E87722" }}>🔍 Key Findings</h3>
                  {report.findings?.map((f, i) => (
                    <div key={i} style={{ fontSize: 13, color: "#ccc", marginBottom: 8, lineHeight: 1.5 }}>• {f}</div>
                  ))}
                </div>
                <div className="card">
                  <h3 style={{ margin: "0 0 12px", fontSize: 14, color: "#22c55e" }}>✅ Recommendations</h3>
                  {report.recommendations?.map((r, i) => (
                    <div key={i} style={{ fontSize: 13, color: "#ccc", marginBottom: 8, display: "flex", gap: 8 }}>
                      <span style={{ color: "#E87722", fontWeight: 700 }}>{i + 1}.</span> {r}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Agent Trace */}
          <div className="card" style={{ marginTop: 16 }}>
            <h3 style={{ margin: "0 0 14px", fontSize: 15, color: "#aaa" }}>Agent Trace</h3>
            {result.agent_steps?.map((step, i) => (
              <div key={i} style={{ marginBottom: 10, paddingBottom: 10, borderBottom: "1px solid #2a2a2a" }}>
                <div style={{ fontSize: 12, color: "#E87722", fontWeight: 600, marginBottom: 4 }}>
                  Iteration {step.iteration}
                </div>
                {step.actions?.map((action, j) => (
                  <div key={j} style={{ fontSize: 12, color: "#888", paddingLeft: 12, borderLeft: "2px solid #333", marginBottom: 2 }}>
                    <span style={{ color: "#C8960C" }}>→ {action.tool}</span>: {action.result}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
