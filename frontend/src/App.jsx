import { useState } from "react"
import Sidebar from "./components/Sidebar"
import DocumentProcessor from "./components/DocumentProcessor"
import FinancialPlanner from "./components/FinancialPlanner"
import ChatAssistant from "./components/ChatAssistant"
import SpreadsheetCleaner from "./components/SpreadsheetCleaner"
import DocumentAgent from "./components/DocumentAgent"
import ReconciliationAgent from "./components/ReconciliationAgent"

export default function App() {
  const [activeModule, setActiveModule] = useState("documents")

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      <Sidebar active={activeModule} setActive={setActiveModule} />
      <main style={{ flex: 1, overflowY: "auto", padding: "32px", position: "relative" }}>
        <div style={{ display: activeModule === "documents" ? "block" : "none", height: "100%" }}>
          <DocumentProcessor />
        </div>
        <div style={{ display: activeModule === "planner" ? "block" : "none", height: "100%" }}>
          <FinancialPlanner />
        </div>
        <div style={{ display: activeModule === "spreadsheet" ? "block" : "none", height: "100%" }}>
          <SpreadsheetCleaner />
        </div>
        <div style={{ display: activeModule === "agent" ? "block" : "none", height: "100%" }}>
          <DocumentAgent />
        </div>
        <div style={{ display: activeModule === "reconciliation" ? "block" : "none", height: "100%" }}>
          <ReconciliationAgent />
        </div>
        <div style={{ display: activeModule === "chat" ? "block" : "none", height: "100%" }}>
          <ChatAssistant />
        </div>
      </main>
    </div>
  )
}