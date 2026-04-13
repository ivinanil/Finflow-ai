import { useState, useRef } from "react"
import { Upload, FileText, AlertCircle, CheckCircle } from "lucide-react"
import axios from "axios"

export default function DocumentProcessor() {
  const [file, setFile] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const inputRef = useRef()

  const handleFile = (e) => {
    setFile(e.target.files[0])
    setResult(null)
    setError("")
  }

  const handleProcess = async () => {
    if (!file) return
    setLoading(true)
    setError("")
    try {
      const form = new FormData()
      form.append("file", file)
      const { data } = await axios.post("http://localhost:8000/api/process-document", form)
      setResult(data)
    } catch (e) {
      setError(e.response?.data?.detail || "Failed to process document")
    } finally {
      setLoading(false)
    }
  }

  const Field = ({ label, value, highlight }) => (
    <div style={{
      display: "flex", justifyContent: "space-between", alignItems: "center",
      padding: "10px 0", borderBottom: "1px solid #2a2a2a"
    }}>
      <span style={{ color: "#aaa", fontSize: 13 }}>{label}</span>
      <span style={{
        fontWeight: 600, fontSize: 14,
        color: highlight ? "#E87722" : "#f0f0f0"
      }}>
        {typeof value === "number" ? `$${value.toLocaleString()}` : value || "—"}
      </span>
    </div>
  )

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Tax Document Processor</h1>
      <p style={{ color: "#666", marginBottom: 28, fontSize: 14 }}>
        Upload W2s, 1099s, or any tax document — AI extracts all financial data instantly.
      </p>

      {/* Upload Area */}
      <div
        className="card"
        onClick={() => inputRef.current.click()}
        style={{
          border: "2px dashed #444", cursor: "pointer", textAlign: "center",
          padding: 40, marginBottom: 20, transition: "border-color 0.2s"
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); setFile(e.dataTransfer.files[0]) }}
      >
        <Upload size={32} color="#E87722" style={{ margin: "0 auto 12px" }} />
        <div style={{ fontWeight: 600, marginBottom: 6 }}>
          {file ? file.name : "Drop PDF here or click to browse"}
        </div>
        <div style={{ fontSize: 12, color: "#555" }}>Supports PDF tax documents</div>
        <input ref={inputRef} type="file" accept=".pdf" onChange={handleFile} style={{ display: "none" }} />
      </div>

      <button className="avant-btn" onClick={handleProcess} disabled={!file || loading}
        style={{ width: "100%", padding: 14, fontSize: 15 }}>
        {loading ? "Analyzing Document..." : "Extract Tax Data"}
      </button>

      {error && (
        <div style={{ marginTop: 16, padding: 12, background: "#2a1a1a", borderRadius: 8,
          border: "1px solid #6b2222", color: "#ff6b6b", display: "flex", gap: 8 }}>
          <AlertCircle size={16} />  {error}
        </div>
      )}

      {result && (
        <div style={{ marginTop: 24 }}>
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Extraction Results</h2>
              <span style={{
                background: "rgba(232,119,34,0.15)", color: "#E87722",
                padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 600
              }}>{result.document_type}</span>
            </div>
            <Field label="Taxpayer Name" value={result.taxpayer_name} />
            <Field label="Tax Year" value={result.tax_year} />
            <Field label="Employer" value={result.employer} />
            <Field label="Wages / Income" value={result.wages} highlight />
            <Field label="Federal Tax Withheld" value={result.federal_tax_withheld} highlight />
            <Field label="State Tax Withheld" value={result.state_tax_withheld} />
            <Field label="Social Security Wages" value={result.social_security_wages} />
            <Field label="Medicare Wages" value={result.medicare_wages} />
          </div>

          {result.flags?.length > 0 && (
            <div className="card" style={{ borderColor: "#6b2222", marginBottom: 16 }}>
              <h3 style={{ margin: "0 0 12px", color: "#ff6b6b", fontSize: 15 }}>⚠ Flags</h3>
              {result.flags.map((f, i) => (
                <div key={i} style={{ color: "#ff9999", fontSize: 13, marginBottom: 6 }}>• {f}</div>
              ))}
            </div>
          )}

          {result.missing_fields?.length > 0 && (
            <div className="card" style={{ borderColor: "#4a3a00", marginBottom: 16 }}>
              <h3 style={{ margin: "0 0 12px", color: "#C8960C", fontSize: 15 }}>Missing Fields</h3>
              {result.missing_fields.map((f, i) => (
                <div key={i} style={{ color: "#aaa", fontSize: 13, marginBottom: 6 }}>• {f}</div>
              ))}
            </div>
          )}

          {result.summary && (
            <div className="card" style={{ borderLeft: "3px solid #E87722" }}>
              <div style={{ fontSize: 13, color: "#ccc", lineHeight: 1.6 }}>{result.summary}</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}