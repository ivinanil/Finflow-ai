import { useState } from "react"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"
import axios from "axios"

const COLORS = ["#E87722", "#C8960C", "#4a9eff"]

const defaultProfile = {
  name: "", age: 35, filing_status: "single",
  annual_income: 80000, monthly_expenses: 3500,
  total_assets: 50000, total_debt: 25000,
  retirement_age: 65, has_401k: true, has_ira: false,
  risk_tolerance: "moderate"
}

const ScoreRing = ({ score }) => {
  const r = 54, circ = 2 * Math.PI * r
  const color = score >= 70 ? "#22c55e" : score >= 40 ? "#E87722" : "#ef4444"
  return (
    <div style={{ textAlign: "center" }}>
      <svg width={130} height={130} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={65} cy={65} r={r} fill="none" stroke="#2a2a2a" strokeWidth={10} />
        <circle cx={65} cy={65} r={r} fill="none" stroke={color} strokeWidth={10}
          strokeDasharray={circ} strokeDashoffset={circ * (1 - score / 100)}
          strokeLinecap="round" style={{ transition: "stroke-dashoffset 1s ease" }} />
      </svg>
      <div style={{ marginTop: -96, fontSize: 28, fontWeight: 700, color }}>{score}</div>
      <div style={{ marginTop: 52, fontSize: 12, color: "#aaa" }}>Retirement Score</div>
    </div>
  )
}

const Stat = ({ label, value, sub }) => (
  <div className="card" style={{ textAlign: "center" }}>
    <div style={{ fontSize: 22, fontWeight: 700, color: "#E87722" }}>{value}</div>
    <div style={{ fontSize: 12, fontWeight: 600, color: "#ccc", marginTop: 4 }}>{label}</div>
    {sub && <div style={{ fontSize: 11, color: "#555", marginTop: 2 }}>{sub}</div>}
  </div>
)

const InputField = ({ label, field, type = "number", min, profile, set }) => (
  <div>
    <label>{label}</label>
    <input
      type={type}
      value={profile[field]}
      min={min}
      onChange={e => set(field, type === "number" ? parseFloat(e.target.value) || 0 : e.target.value)}
    />
  </div>
)

export default function FinancialPlanner() {
  const [profile, setProfile] = useState(defaultProfile)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const set = (k, v) => setProfile(p => ({ ...p, [k]: v }))

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const { data } = await axios.post("http://localhost:8000/api/financial-plan", profile)
      setResult(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Financial Planner</h1>
      <p style={{ color: "#666", marginBottom: 28, fontSize: 14 }}>
        Enter client details to generate a full financial plan with AI-powered tax insights.
      </p>

      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, marginBottom: 20 }}>Client Profile</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <InputField label="Full Name" field="name" type="text" profile={profile} set={set} />
          <InputField label="Age" field="age" min={18} profile={profile} set={set} />
          <div>
            <label>Filing Status</label>
            <select value={profile.filing_status} onChange={e => set("filing_status", e.target.value)}>
              <option value="single">Single</option>
              <option value="married_filing_jointly">Married Filing Jointly</option>
              <option value="married_filing_separately">Married Filing Separately</option>
              <option value="head_of_household">Head of Household</option>
            </select>
          </div>
          <InputField label="Annual Income ($)" field="annual_income" profile={profile} set={set} />
          <InputField label="Monthly Expenses ($)" field="monthly_expenses" profile={profile} set={set} />
          <InputField label="Total Assets ($)" field="total_assets" profile={profile} set={set} />
          <InputField label="Total Debt ($)" field="total_debt" profile={profile} set={set} />
          <InputField label="Target Retirement Age" field="retirement_age" min={50} profile={profile} set={set} />
          <div>
            <label>Risk Tolerance</label>
            <select value={profile.risk_tolerance} onChange={e => set("risk_tolerance", e.target.value)}>
              <option value="conservative">Conservative</option>
              <option value="moderate">Moderate</option>
              <option value="aggressive">Aggressive</option>
            </select>
          </div>
          <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
              <input type="checkbox" checked={profile.has_401k}
                onChange={e => set("has_401k", e.target.checked)}
                style={{ width: "auto", accentColor: "#E87722" }} />
              Has 401(k)
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
              <input type="checkbox" checked={profile.has_ira}
                onChange={e => set("has_ira", e.target.checked)}
                style={{ width: "auto", accentColor: "#E87722" }} />
              Has IRA
            </label>
          </div>
        </div>

        <button className="avant-btn" onClick={handleSubmit} disabled={loading}
          style={{ marginTop: 20, width: "100%", padding: 14, fontSize: 15 }}>
          {loading ? "Generating Plan..." : "Generate Financial Plan"}
        </button>
      </div>

      {result && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr 1fr 1fr", gap: 16, marginBottom: 20, alignItems: "center" }}>
            <div className="card"><ScoreRing score={result.retirement_score} /></div>
            <Stat label="Net Worth" value={`$${result.net_worth.toLocaleString()}`} />
            <Stat label="Monthly Savings" value={`$${Math.round(result.monthly_savings).toLocaleString()}`}
              sub={`${result.savings_rate}% savings rate`} />
            <Stat label="Debt-to-Income" value={`${result.debt_to_income}%`}
              sub={result.debt_to_income < 36 ? "✓ Healthy" : "⚠ High"} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
            <div className="card">
              <h3 style={{ margin: "0 0 16px", fontSize: 14 }}>Monthly Cash Flow</h3>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={result.cash_flow_data}>
                  <XAxis dataKey="name" tick={{ fill: "#888", fontSize: 12 }} axisLine={false} />
                  <YAxis tick={{ fill: "#888", fontSize: 11 }} axisLine={false} tickLine={false}
                    tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                  <Tooltip formatter={v => `$${v.toLocaleString()}`}
                    contentStyle={{ background: "#1a1a1a", border: "1px solid #333" }} />
                  <Bar dataKey="value" fill="#E87722" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h3 style={{ margin: "0 0 16px", fontSize: 14 }}>Net Worth Breakdown</h3>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={result.net_worth_breakdown} dataKey="value" cx="50%" cy="50%"
                    outerRadius={70} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}>
                    {result.net_worth_breakdown.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={v => `$${v.toLocaleString()}`}
                    contentStyle={{ background: "#1a1a1a", border: "1px solid #333" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div className="card">
              <h3 style={{ margin: "0 0 14px", fontSize: 15, color: "#E87722" }}>💡 Tax Insights</h3>
              {result.tax_insights?.map((t, i) => (
                <div key={i} style={{ fontSize: 13, color: "#ccc", marginBottom: 10, lineHeight: 1.5 }}>• {t}</div>
              ))}
            </div>
            <div className="card">
              <h3 style={{ margin: "0 0 14px", fontSize: 15, color: "#C8960C" }}>📈 Investment Recs</h3>
              {result.investment_recommendations?.map((r, i) => (
                <div key={i} style={{ fontSize: 13, color: "#ccc", marginBottom: 10, lineHeight: 1.5 }}>• {r}</div>
              ))}
            </div>
          </div>

          <div className="card" style={{ borderLeft: "3px solid #E87722" }}>
            <h3 style={{ margin: "0 0 10px", fontSize: 14 }}>📋 Action Items</h3>
            {result.action_items?.map((a, i) => (
              <div key={i} style={{ fontSize: 13, color: "#ccc", marginBottom: 8, display: "flex", gap: 8 }}>
                <span style={{ color: "#E87722", fontWeight: 700 }}>{i + 1}.</span> {a}
              </div>
            ))}
          </div>

          {result.summary && (
            <div className="card" style={{ marginTop: 16, background: "rgba(232,119,34,0.05)" }}>
              <div style={{ fontSize: 14, color: "#ddd", lineHeight: 1.7 }}>{result.summary}</div>
            </div>
          )}
        </>
      )}
    </div>
  )
}