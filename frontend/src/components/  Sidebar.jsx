import { FileText, BarChart2, MessageCircle } from "lucide-react"

const modules = [
  { id: "documents", label: "Tax Documents", icon: FileText, desc: "Extract & analyze" },
  { id: "planner", label: "Financial Planner", icon: BarChart2, desc: "Plan & report" },
  { id: "chat", label: "AI Assistant", icon: MessageCircle, desc: "Ask anything" },
]

export default function Sidebar({ active, setActive }) {
  return (
    <div style={{
      width: 240, background: "#111", borderRight: "1px solid #2a2a2a",
      display: "flex", flexDirection: "column", padding: "24px 16px"
    }}>
      {/* Logo */}
      <div style={{ marginBottom: 40 }}>
        <div style={{
          fontSize: 20, fontWeight: 700,
          background: "linear-gradient(135deg, #E87722, #C8960C)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
        }}>FinFlow AI</div>
        <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>Powered by Claude</div>
      </div>

      {/* Nav */}
      <nav style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {modules.map(({ id, label, icon: Icon, desc }) => (
          <button key={id} onClick={() => setActive(id)} style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "12px 14px", borderRadius: 10, border: "none",
            background: active === id
              ? "linear-gradient(135deg, rgba(232,119,34,0.2), rgba(200,150,12,0.1))"
              : "transparent",
            borderLeft: active === id ? "3px solid #E87722" : "3px solid transparent",
            cursor: "pointer", textAlign: "left", width: "100%", transition: "all 0.15s"
          }}>
            <Icon size={18} color={active === id ? "#E87722" : "#666"} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 500, color: active === id ? "#f0f0f0" : "#888" }}>
                {label}
              </div>
              <div style={{ fontSize: 11, color: "#555" }}>{desc}</div>
            </div>
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div style={{ marginTop: "auto", fontSize: 11, color: "#444", lineHeight: 1.6 }}>
        Financial AI Suite<br />
        Richardson, TX 75080
      </div>
    </div>
  )
}