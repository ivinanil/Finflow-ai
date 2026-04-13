import { useState, useRef, useEffect } from "react"
import { Send } from "lucide-react"
import ReactMarkdown from "react-markdown"
import axios from "axios"

const SUGGESTIONS = [
  "What deductions can I claim as a self-employed person?",
  "Should I open a Roth IRA or traditional IRA?",
  "How does the standard deduction work for 2024?",
  "What's the best strategy for Roth conversions?",
]

export default function ChatAssistant() {
  const [messages, setMessages] = useState([{
    role: "assistant",
    content: "Hello! I'm the FinFlow AI Assistant. I can help with tax questions, financial planning, insurance, and investment strategies. What would you like to know?"
  }])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const send = async (text) => {
    const msg = text || input.trim()
    if (!msg || loading) return
    setInput("")
    const newMessages = [...messages, { role: "user", content: msg }]
    setMessages(newMessages)
    setLoading(true)
    try {
      const history = newMessages.slice(-8)
      const { data } = await axios.post("http://localhost:8000/api/chat", { message: msg, history })
      setMessages(m => [...m, { role: "assistant", content: data.response }])
    } catch {
      setMessages(m => [...m, { role: "assistant", content: "Sorry, I encountered an error. Please try again." }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 64px)" }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>AI Tax & Finance Assistant</h1>
      <p style={{ color: "#666", marginBottom: 20, fontSize: 14 }}>
        Ask anything about taxes, financial planning, insurance, or investment strategies.
      </p>

      {messages.length <= 1 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
          {SUGGESTIONS.map((s, i) => (
            <button key={i} onClick={() => send(s)} style={{
              background: "#242424", border: "1px solid #333", color: "#ccc",
              padding: "8px 14px", borderRadius: 20, cursor: "pointer", fontSize: 13,
              transition: "border-color 0.2s"
            }}
              onMouseOver={e => e.target.style.borderColor = "#E87722"}
              onMouseOut={e => e.target.style.borderColor = "#333"}>
              {s}
            </button>
          ))}
        </div>
      )}

      <div style={{
        flex: 1, overflowY: "auto", display: "flex",
        flexDirection: "column", gap: 16, paddingRight: 4
      }}>
        {messages.map((m, i) => (
          <div key={i} style={{
            display: "flex",
            justifyContent: m.role === "user" ? "flex-end" : "flex-start"
          }}>
            {m.role === "assistant" && (
              <div style={{
                width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
                background: "linear-gradient(135deg, #E87722, #C8960C)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 14, fontWeight: 700, marginRight: 10, marginTop: 2
              }}>F</div>
            )}
            <div style={{
              maxWidth: "70%", padding: "12px 16px", borderRadius: 14,
              background: m.role === "user"
                ? "linear-gradient(135deg, #E87722, #C8960C)"
                : "#242424",
              color: "#f0f0f0", fontSize: 14, lineHeight: 1.6,
              borderBottomRightRadius: m.role === "user" ? 4 : 14,
              borderBottomLeftRadius: m.role === "assistant" ? 4 : 14,
            }}>
              <ReactMarkdown>{m.content}</ReactMarkdown>
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: "50%",
              background: "linear-gradient(135deg, #E87722, #C8960C)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 14, fontWeight: 700
            }}>F</div>
            <div style={{ background: "#242424", padding: "12px 16px", borderRadius: 14 }}>
              <span style={{ color: "#E87722" }}>●</span>
              <span style={{ color: "#555" }}> ● ●</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div style={{
        marginTop: 16, display: "flex", gap: 10,
        padding: "12px", background: "#242424",
        borderRadius: 12, border: "1px solid #333"
      }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
          placeholder="Ask about taxes, investments, retirement..."
          style={{ flex: 1, background: "transparent", border: "none", outline: "none" }}
        />
        <button onClick={() => send()} disabled={!input.trim() || loading}
          style={{
            background: "linear-gradient(135deg, #E87722, #C8960C)",
            border: "none", borderRadius: 8, padding: "8px 14px",
            cursor: "pointer", opacity: (!input.trim() || loading) ? 0.5 : 1
          }}>
          <Send size={16} color="white" />
        </button>
      </div>
    </div>
  )
}