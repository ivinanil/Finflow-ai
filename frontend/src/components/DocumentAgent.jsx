import { useState, useRef } from "react"
import { Upload, Bot, CheckCircle, AlertCircle, FileText, Zap } from "lucide-react"
import ReactMarkdown from "react-markdown"
import axios from "axios"

export default function DocumentAgent() {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState("")
  const [currentStep, setCurrentStep] = useState("")
  const inputRef = useRef()

  const handleFile = (e) => {
    setFile(e.target.files[0])
    setResult(null)
    setError("")
  }

  const handleRun = async () => {
    if (!file) return
    setLoading(true)
    setError("")
    setCurrentStep("Agent starting...")
    try {
      const form = new FormData()
      form.append("file", file)
      setCurrentStep("Classifying document...")
      const { data } = await axios.post("http://localhost:8000/api/document-agent", form)
      setResult(data)
      setCurrentStep("")
    } catch (e) {
      setError(e.response?.data?.detail || "Agent failed to process document")
      setCurrentStep("")
    } finally {
      setLoading(false)
    }
  }

  const PriorityBadge = ({ priority }) => {
    const colors = {
      high: { bg: "rgba(239,68,68,0.15)", color: "#ef4444" },
      medium: { bg: "rgba(232,119,34,0.15)", color: "#E87722" },
      low: { bg: "rgba(34,197,94,0.15)", color: "#22c55e" }
    }
    const c = colors[priority] || colors.medium
    return (
      <span style={{ background: c.bg, color: c.color, padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600 }}>
        {priority?.toUpperCase()} PRIORITY
      </span>
    )
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
        <Bot size={28} color="#E87722" />
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Document Agent</h1>
      </div>
      <p style={{ color: "#666", marginBottom: 28, fontSize: 14 }}>
        AI agent that autonomously reads, classifies, extracts, validates and reports on any financial document.
      </p>

      {/* How it works */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ margin: "0 0 14px", fontSize: 14, color: "#aaa" }}>Agent runs 4 steps autonomously:</h3>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            { step: "1", label: "Classify", desc: "Identifies document type" },
            { step: "2", label: "Extract", desc: "Pulls all data fields" },
            { step: "3", label: "Validate", desc: "Checks for issues" },
            { step: "4", label: "Report", desc: "Generates summary" },
          ].map((s) => (
            <div key={s.step} style={{ flex: 1, minWidth: 120, background: "#1a1a1a", borderRadius: 8, padding: "12px", textAlign: "center" }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: "#E87722", marginBottom: 4 }}>{s.step}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#f0f0f0" }}>{s.label}</div>
              <div style={{ fontSize: 11, color: "#555", marginTop: 2 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Upload */}
      <div
        className="card"
        onClick={() => inputRef.current.click()}
        style={{ border: "2px dashed #444", cursor: "pointer", textAlign: "center", padding: 40, marginBottom: 20 }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); setFile(e.dataTransfer.files[0]) }}
      >
        <FileText size={32} color="#E87722" style={{ margin: "0 auto 12px" }} />
        <div style={{ fontWeight: 600, marginBottom: 6 }}>
          {file ? file.name : "Drop any financial document here"}
        </div>
        <div style={{ fontSize: 12, color: "#555" }}>W2, 1099, invoice, bank statement, pay stub</div>
        <input ref={inputRef} type="file" accept=".pdf" onChange={handleFile} style={{ display: "none" }} />
      </div>

      <button className="avant-btn" onClick={handleRun} disabled={!file || loading}
        style={{ width: "100%", padding: 14, fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <Zap size={18} />
        {loading ? currentStep || "Agent processing..." : "Run Document Agent"}
      </button>

      {error && (
        <div style={{ marginTop: 16, padding: 12, background: "#2a1a1a", borderRadius: 8, border: "1px solid #6b2222", color: "#ff6b6b", display: "flex", gap: 8 }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Results */}
      {result && (
        <div style={{ marginTop: 24 }}>

          {/* Header */}
          <div className="card" style={{ marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 13, color: "#aaa", marginBottom: 4 }}>Document Type</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: "#E87722" }}>
                {result.classification?.document_type || "Unknown"}
              </div>
              <div style={{ fontSize: 12, color: "#555", marginTop: 4 }}>
                Confidence: {result.classification?.confidence} — {result.classification?.reasoning}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <PriorityBadge priority={result.report?.priority} />
              <div style={{ fontSize: 11, color: "#555", marginTop: 8 }}>
                {result.total_iterations} agent iterations
              </div>
            </div>
          </div>

          {/* Extracted Fields */}
          {result.extracted_fields && Object.keys(result.extracted_fields).length > 0 && (
            <div className="card" style={{ marginBottom: 16 }}>
              <h3 style={{ margin: "0 0 14px", fontSize: 15 }}>Extracted Data</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {Object.entries(result.extracted_fields).map(([key, value]) => (
                  <div key={key} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #2a2a2a" }}>
                    <span style={{ color: "#aaa", fontSize: 12, textTransform: "capitalize" }}>{key.replace(/_/g, " ")}</span>
                    <span style={{ color: "#f0f0f0", fontSize: 12, fontWeight: 600 }}>{String(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Validation */}
          <div className="card" style={{ marginBottom: 16, borderColor: result.validation?.is_valid ? "#1a4a1a" : "#4a1a1a" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              {result.validation?.is_valid
                ? <CheckCircle size={18} color="#22c55e" />
                : <AlertCircle size={18} color="#ef4444" />}
              <h3 style={{ margin: 0, fontSize: 15, color: result.validation?.is_valid ? "#22c55e" : "#ef4444" }}>
                Validation {result.validation?.is_valid ? "Passed" : "Failed"}
              </h3>
            </div>
            {result.validation?.flags?.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 12, color: "#aaa", marginBottom: 6 }}>Flags:</div>
                {result.validation.flags.map((f, i) => (
                  <div key={i} style={{ fontSize: 13, color: "#ff9999", marginBottom: 4 }}>⚠ {f}</div>
                ))}
              </div>
            )}
            {result.validation?.missing_fields?.length > 0 && (
              <div>
                <div style={{ fontSize: 12, color: "#aaa", marginBottom: 6 }}>Missing Fields:</div>
                {result.validation.missing_fields.map((f, i) => (
                  <div key={i} style={{ fontSize: 13, color: "#C8960C", marginBottom: 4 }}>• {f}</div>
                ))}
              </div>
            )}
          </div>

          {/* Report */}
          {result.report && (
            <div className="card" style={{ marginBottom: 16, borderLeft: "3px solid #E87722" }}>
              <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>Agent Report</h3>
              <p style={{ fontSize: 14, color: "#ccc", lineHeight: 1.6, marginBottom: 14 }}>{result.report.summary}</p>
              {result.report.action_items?.length > 0 && (
                <>
                  <div style={{ fontSize: 12, color: "#aaa", marginBottom: 8 }}>Action Items:</div>
                  {result.report.action_items.map((a, i) => (
                    <div key={i} style={{ fontSize: 13, color: "#ccc", marginBottom: 8, display: "flex", gap: 8 }}>
                      <span style={{ color: "#E87722", fontWeight: 700 }}>{i + 1}.</span> {a}
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {/* Agent Steps */}
          <div className="card">
            <h3 style={{ margin: "0 0 14px", fontSize: 15, color: "#aaa" }}>Agent Trace — {result.total_iterations} iterations</h3>
            {result.agent_steps?.map((step, i) => (
              <div key={i} style={{ marginBottom: 12, paddingBottom: 12, borderBottom: "1px solid #2a2a2a" }}>
                <div style={{ fontSize: 12, color: "#E87722", fontWeight: 600, marginBottom: 6 }}>
                  Iteration {step.iteration}
                </div>
                {step.actions?.map((action, j) => (
                  <div key={j} style={{ fontSize: 12, color: "#888", marginBottom: 4, paddingLeft: 12, borderLeft: "2px solid #333" }}>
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
