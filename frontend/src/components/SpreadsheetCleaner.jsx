import { useState, useRef } from "react"
import { Upload, Download, CheckCircle, Table } from "lucide-react"
import axios from "axios"

export default function SpreadsheetCleaner() {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState("")
  const inputRef = useRef()

  const handleFile = (e) => {
    setFile(e.target.files[0])
    setResult(null)
    setError("")
  }

  const handleClean = async () => {
    if (!file) return
    setLoading(true)
    setError("")
    try {
      const form = new FormData()
      form.append("file", file)
      const response = await axios.post("http://localhost:8000/api/clean-spreadsheet", form, {
        responseType: "blob"
      })
      const issuesFixed = response.headers["x-issues-fixed"]
      const summary = response.headers["x-summary"]
      const url = window.URL.createObjectURL(new Blob([response.data]))
      setResult({ url, issuesFixed, summary, filename: "cleaned_" + file.name.replace(".csv", ".xlsx") })
    } catch (e) {
      setError("Failed to clean spreadsheet. Make sure it's a valid .xlsx or .csv file.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Spreadsheet Cleaner</h1>
      <p style={{ color: "#666", marginBottom: 28, fontSize: 14 }}>
        Upload any messy Excel or CSV file — AI cleans, standardizes, and fixes formatting automatically.
      </p>

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 14, color: "#aaa" }}>What gets fixed automatically:</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {["Inconsistent column headers", "Extra spaces & special chars", "Mixed date formats → YYYY-MM-DD", "Currency columns cleaned", "Empty rows & columns removed", "Duplicate rows removed"].map((item, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#ccc" }}>
              <CheckCircle size={14} color="#E87722" />
              {item}
            </div>
          ))}
        </div>
      </div>

      <div
        className="card"
        onClick={() => inputRef.current.click()}
        style={{ border: "2px dashed #444", cursor: "pointer", textAlign: "center", padding: 40, marginBottom: 20 }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); setFile(e.dataTransfer.files[0]) }}
      >
        <Table size={32} color="#E87722" style={{ margin: "0 auto 12px" }} />
        <div style={{ fontWeight: 600, marginBottom: 6 }}>
          {file ? file.name : "Drop Excel or CSV file here"}
        </div>
        <div style={{ fontSize: 12, color: "#555" }}>Supports .xlsx and .csv files</div>
        <input ref={inputRef} type="file" accept=".xlsx,.csv" onChange={handleFile} style={{ display: "none" }} />
      </div>

      <button className="avant-btn" onClick={handleClean} disabled={!file || loading}
        style={{ width: "100%", padding: 14, fontSize: 15 }}>
        {loading ? "Cleaning Spreadsheet..." : "Clean Spreadsheet"}
      </button>

      {error && (
        <div style={{ marginTop: 16, padding: 12, background: "#2a1a1a", borderRadius: 8,
          border: "1px solid #6b2222", color: "#ff6b6b" }}>
          {error}
        </div>
      )}

      {result && (
        <div style={{ marginTop: 24 }}>
          <div className="card" style={{ marginBottom: 16, borderColor: "#1a4a1a" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <CheckCircle size={20} color="#22c55e" />
              <span style={{ fontWeight: 600, color: "#22c55e" }}>
                Spreadsheet cleaned — {result.issuesFixed} issues fixed
              </span>
            </div>
            {result.summary && (
              <div style={{ fontSize: 13, color: "#ccc", lineHeight: 1.6, marginBottom: 16 }}>
                {result.summary}
              </div>
            )}
            <a href={result.url} download={result.filename}>
              <button className="avant-btn" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Download size={16} />
                Download Cleaned File
              </button>
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
