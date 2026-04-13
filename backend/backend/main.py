from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import anthropic
import pdfplumber
import pandas as pd
import io
import os
import json
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))

# ─────────────────────────────────────────
# MODULE 1: TAX DOCUMENT PROCESSOR
# ─────────────────────────────────────────

@app.post("/api/process-document")
async def process_document(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        text = ""
        with pdfplumber.open(io.BytesIO(contents)) as pdf:
            for page in pdf.pages:
                text += page.extract_text() or ""

        message = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=1500,
            messages=[{
                "role": "user",
                "content": f"""You are a tax document analyzer for FinFlow AI.
Extract ALL financial data from this document and return ONLY a JSON object with these fields:
{{
  "document_type": "W2/1099/etc",
  "taxpayer_name": "",
  "tax_year": "",
  "employer": "",
  "wages": 0,
  "federal_tax_withheld": 0,
  "state_tax_withheld": 0,
  "social_security_wages": 0,
  "medicare_wages": 0,
  "missing_fields": [],
  "flags": [],
  "summary": ""
}}

Document text:
{text[:3000]}

Return only valid JSON, no explanation."""
            }]
        )

        raw = message.content[0].text
        raw = raw.replace("```json", "").replace("```", "").strip()
        return json.loads(raw)

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─────────────────────────────────────────
# MODULE 2: FINANCIAL PLANNER
# ─────────────────────────────────────────

class ClientProfile(BaseModel):
    name: str
    age: int
    filing_status: str
    annual_income: float
    monthly_expenses: float
    total_assets: float
    total_debt: float
    retirement_age: int
    has_401k: bool
    has_ira: bool
    risk_tolerance: str

@app.post("/api/financial-plan")
async def generate_financial_plan(profile: ClientProfile):
    try:
        net_worth = profile.total_assets - profile.total_debt
        monthly_savings = (profile.annual_income / 12) - profile.monthly_expenses
        years_to_retire = profile.retirement_age - profile.age
        projected_savings = monthly_savings * 12 * years_to_retire
        retirement_score = min(100, int((projected_savings / (profile.annual_income * 25)) * 100))
        debt_to_income = (profile.total_debt / profile.annual_income) * 100
        savings_rate = (monthly_savings / (profile.annual_income / 12)) * 100

        message = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=1500,
            messages=[{
                "role": "user",
                "content": f"""You are a financial advisor at FinFlow AI.
Analyze this client profile and return ONLY a JSON object:
{{
  "tax_insights": ["insight1", "insight2", "insight3"],
  "investment_recommendations": ["rec1", "rec2", "rec3"],
  "risk_warnings": ["warning1"] or [],
  "action_items": ["action1", "action2", "action3"],
  "summary": "2-3 sentence overall assessment"
}}

Client: {profile.name}, Age {profile.age}, {profile.filing_status}
Income: ${profile.annual_income:,.0f}/yr | Expenses: ${profile.monthly_expenses:,.0f}/mo
Assets: ${profile.total_assets:,.0f} | Debt: ${profile.total_debt:,.0f}
Retirement goal: age {profile.retirement_age} | Risk: {profile.risk_tolerance}
Has 401k: {profile.has_401k} | Has IRA: {profile.has_ira}

Return only valid JSON."""
            }]
        )

        raw = message.content[0].text
        raw = raw.replace("```json", "").replace("```", "").strip()
        ai_insights = json.loads(raw)

        return {
            "net_worth": net_worth,
            "monthly_savings": monthly_savings,
            "savings_rate": round(savings_rate, 1),
            "debt_to_income": round(debt_to_income, 1),
            "retirement_score": retirement_score,
            "projected_retirement_savings": projected_savings,
            "years_to_retire": years_to_retire,
            "cash_flow_data": [
                {"name": "Income", "value": profile.annual_income / 12},
                {"name": "Expenses", "value": profile.monthly_expenses},
                {"name": "Savings", "value": max(0, monthly_savings)},
            ],
            "net_worth_breakdown": [
                {"name": "Assets", "value": profile.total_assets},
                {"name": "Debt", "value": profile.total_debt},
                {"name": "Net Worth", "value": max(0, net_worth)},
            ],
            **ai_insights
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─────────────────────────────────────────
# MODULE 3: AI CHAT ASSISTANT
# ─────────────────────────────────────────

class ChatMessage(BaseModel):
    message: str
    history: list = []

@app.post("/api/chat")
async def chat(body: ChatMessage):
    try:
        messages = []
        for h in body.history[-6:]:
            messages.append({"role": h["role"], "content": h["content"]})
        messages.append({"role": "user", "content": body.message})

        response = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=800,
            system="""You are an expert financial and tax advisor assistant for FinFlow AI.
Answer questions about taxes, financial planning, insurance, retirement, and investment topics 
clearly and professionally. Always recommend consulting a licensed advisor for specific legal 
or financial decisions. Keep responses concise and actionable.

Important: You are a text-based assistant only. You cannot receive or process file uploads.
If someone asks you to analyze a document, politely let them know they should use the 
Tax Documents module or Document Agent module in the sidebar to process files.
Do not suggest uploading files to this chat.""",
            messages=messages
        )

        return {"response": response.content[0].text}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─────────────────────────────────────────
# MODULE 4: SPREADSHEET CLEANER
# ─────────────────────────────────────────

@app.post("/api/clean-spreadsheet")
async def clean_spreadsheet(file: UploadFile = File(...)):
    try:
        contents = await file.read()

        if file.filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(contents))
        else:
            df = pd.read_excel(io.BytesIO(contents))

        issues = []

        # Fix column names
        original_cols = list(df.columns)
        df.columns = [str(c).strip().title().replace("  ", " ") for c in df.columns]
        if list(df.columns) != original_cols:
            issues.append("Standardized column headers")

        # Drop fully empty rows and columns
        before_rows = len(df)
        df = df.dropna(how="all")
        df = df.loc[:, df.notna().any()]
        if len(df) < before_rows:
            issues.append(f"Removed {before_rows - len(df)} empty rows")

        # Fix string columns
        for col in df.select_dtypes(include="object").columns:
            df[col] = df[col].astype(str).str.strip()
            df[col] = df[col].str.replace(r"\s+", " ", regex=True)
            df[col] = df[col].replace("nan", "")

        # Fix date columns
        for col in df.columns:
            if "date" in col.lower() or "dob" in col.lower():
                try:
                    df[col] = pd.to_datetime(df[col], errors="coerce").dt.strftime("%Y-%m-%d")
                    issues.append(f"Standardized dates in '{col}'")
                except:
                    pass

        # Fix currency columns
        for col in df.columns:
            if any(x in col.lower() for x in ["amount", "salary", "income", "wage", "tax", "cost", "price", "revenue", "expense"]):
                try:
                    df[col] = df[col].astype(str).str.replace(r"[$,\s]", "", regex=True)
                    df[col] = pd.to_numeric(df[col], errors="coerce")
                    issues.append(f"Cleaned currency values in '{col}'")
                except:
                    pass

        # Remove duplicate rows
        before_dedup = len(df)
        df = df.drop_duplicates()
        if len(df) < before_dedup:
            issues.append(f"Removed {before_dedup - len(df)} duplicate rows")

        # Get AI summary
        sample = df.head(5).to_string()
        ai_message = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=500,
            messages=[{
                "role": "user",
                "content": f"""You are a data analyst. A spreadsheet was cleaned. Here are the issues fixed: {issues}
Here is a sample of the cleaned data:
{sample}

Write a brief 2-3 sentence summary of what was cleaned and what the data appears to contain. Be concise."""
            }]
        )

        # Return cleaned file
        output = io.BytesIO()
        df.to_excel(output, index=False)
        output.seek(0)

        headers = {
            "Content-Disposition": f"attachment; filename=cleaned_{file.filename.replace('.csv', '.xlsx')}",
            "X-Issues-Fixed": str(len(issues)),
            "X-Summary": ai_message.content[0].text[:200],
            "Access-Control-Expose-Headers": "X-Issues-Fixed, X-Summary"
        }

        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers=headers
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    # ─────────────────────────────────────────
# MODULE 5: DOCUMENT AGENT
# ─────────────────────────────────────────

import json

# Define the tools the agent can use
AGENT_TOOLS = [
    {
        "name": "classify_document",
        "description": "Classify what type of financial document this is based on its text content",
        "input_schema": {
            "type": "object",
            "properties": {
                "document_type": {
                    "type": "string",
                    "description": "The type of document e.g. W2, 1099-NEC, 1099-INT, invoice, bank statement, pay stub, tax return, receipt"
                },
                "confidence": {
                    "type": "string",
                    "enum": ["high", "medium", "low"],
                    "description": "How confident you are in the classification"
                },
                "reasoning": {
                    "type": "string",
                    "description": "Brief reason for classification"
                }
            },
            "required": ["document_type", "confidence", "reasoning"]
        }
    },
    {
        "name": "extract_data",
        "description": "Extract all relevant financial data fields from the document",
        "input_schema": {
            "type": "object",
            "properties": {
                "fields": {
                    "type": "object",
                    "description": "Key-value pairs of all extracted financial data from the document"
                },
                "extraction_notes": {
                    "type": "string",
                    "description": "Any notes about the extraction process"
                }
            },
            "required": ["fields"]
        }
    },
    {
        "name": "validate_data",
        "description": "Validate the extracted data for completeness, consistency and flag any issues",
        "input_schema": {
            "type": "object",
            "properties": {
                "missing_fields": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "List of expected fields that are missing"
                },
                "flags": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "List of issues, warnings or anomalies found"
                },
                "is_valid": {
                    "type": "boolean",
                    "description": "Whether the document passed validation"
                }
            },
            "required": ["missing_fields", "flags", "is_valid"]
        }
    },
    {
        "name": "generate_report",
        "description": "Generate a final structured report summarizing the document analysis",
        "input_schema": {
            "type": "object",
            "properties": {
                "summary": {
                    "type": "string",
                    "description": "2-3 sentence human readable summary of the document"
                },
                "action_items": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "List of recommended actions based on the document"
                },
                "priority": {
                    "type": "string",
                    "enum": ["high", "medium", "low"],
                    "description": "Priority level for processing this document"
                }
            },
            "required": ["summary", "action_items", "priority"]
        }
    }
]

def run_tool(tool_name: str, tool_input: dict, context: dict) -> str:
    """Execute a tool and return the result as a string"""
    if tool_name == "classify_document":
        context["classification"] = tool_input
        return f"Document classified as: {tool_input['document_type']} (confidence: {tool_input['confidence']})"

    elif tool_name == "extract_data":
        context["extracted_fields"] = tool_input["fields"]
        return f"Extracted {len(tool_input['fields'])} fields from document"

    elif tool_name == "validate_data":
        context["validation"] = tool_input
        status = "PASSED" if tool_input["is_valid"] else "FAILED"
        return f"Validation {status}. Missing: {tool_input['missing_fields']}. Flags: {tool_input['flags']}"

    elif tool_name == "generate_report":
        context["report"] = tool_input
        return f"Report generated with priority: {tool_input['priority']}"

    return "Unknown tool"


@app.post("/api/document-agent")
async def document_agent(file: UploadFile = File(...)):
    try:
        # Extract text from PDF
        contents = await file.read()
        text = ""
        with pdfplumber.open(io.BytesIO(contents)) as pdf:
            for page in pdf.pages:
                text += page.extract_text() or ""

        if not text.strip():
            raise HTTPException(status_code=400, detail="Could not extract text from document")

        # Agent context — stores results from each tool call
        context = {}
        agent_steps = []

        # Initial message to the agent
        messages = [{
            "role": "user",
            "content": f"""You are a financial document processing agent for FinFlow AI.
Analyze this document step by step using your tools in this order:
1. First classify_document to identify what type it is
2. Then extract_data to pull all relevant fields
3. Then validate_data to check for issues
4. Finally generate_report to produce the summary

Document text:
{text[:4000]}"""
        }]

        # Agent loop — keeps running until agent stops using tools
        max_iterations = 10
        iteration = 0

        while iteration < max_iterations:
            iteration += 1

            response = client.messages.create(
                model="claude-sonnet-4-20250514",
                max_tokens=2000,
                tools=AGENT_TOOLS,
                messages=messages
            )

            # Track what the agent did this step
            step_info = {
                "iteration": iteration,
                "stop_reason": response.stop_reason,
                "actions": []
            }

            # Process each content block
            for block in response.content:
                if block.type == "text":
                    step_info["thought"] = block.text

                elif block.type == "tool_use":
                    tool_result = run_tool(block.name, block.input, context)
                    step_info["actions"].append({
                        "tool": block.name,
                        "input": block.input,
                        "result": tool_result
                    })

            agent_steps.append(step_info)

            # If agent is done using tools, break the loop
            if response.stop_reason == "end_turn":
                break

            # Add assistant response and tool results to messages
            messages.append({"role": "assistant", "content": response.content})

            # Add tool results back so agent can continue
            tool_results = []
            for block in response.content:
                if block.type == "tool_use":
                    tool_result = run_tool(block.name, block.input, context)
                    tool_results.append({
                        "type": "tool_result",
                        "tool_use_id": block.id,
                        "content": tool_result
                    })

            if tool_results:
                messages.append({"role": "user", "content": tool_results})
            else:
                break

        # Return everything the agent found
        return {
            "filename": file.filename,
            "classification": context.get("classification", {}),
            "extracted_fields": context.get("extracted_fields", {}),
            "validation": context.get("validation", {}),
            "report": context.get("report", {}),
            "agent_steps": agent_steps,
            "total_iterations": iteration
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
    # ─────────────────────────────────────────
# MODULE 6: RECONCILIATION AGENT
# ─────────────────────────────────────────

RECONCILIATION_TOOLS = [
    {
        "name": "extract_bank_transactions",
        "description": "Extract all transactions from the bank statement text",
        "input_schema": {
            "type": "object",
            "properties": {
                "transactions": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "date": {"type": "string"},
                            "description": {"type": "string"},
                            "amount": {"type": "number"},
                            "type": {"type": "string", "enum": ["debit", "credit"]}
                        }
                    },
                    "description": "List of all transactions found in the bank statement"
                },
                "total_debits": {"type": "number"},
                "total_credits": {"type": "number"},
                "statement_period": {"type": "string"}
            },
            "required": ["transactions", "total_debits", "total_credits"]
        }
    },
    {
        "name": "match_transactions",
        "description": "Match bank transactions against expense report entries and identify matched, unmatched and duplicate transactions",
        "input_schema": {
            "type": "object",
            "properties": {
                "matched": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "bank_entry": {"type": "string"},
                            "expense_entry": {"type": "string"},
                            "amount": {"type": "number"},
                            "date": {"type": "string"},
                            "match_confidence": {"type": "string", "enum": ["exact", "fuzzy", "amount_only"]}
                        }
                    }
                },
                "unmatched_bank": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "date": {"type": "string"},
                            "description": {"type": "string"},
                            "amount": {"type": "number"},
                            "reason": {"type": "string"}
                        }
                    }
                },
                "unmatched_expenses": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "date": {"type": "string"},
                            "description": {"type": "string"},
                            "amount": {"type": "number"},
                            "reason": {"type": "string"}
                        }
                    }
                },
                "duplicates": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "description": {"type": "string"},
                            "amount": {"type": "number"},
                            "dates": {"type": "array", "items": {"type": "string"}},
                            "source": {"type": "string"}
                        }
                    }
                }
            },
            "required": ["matched", "unmatched_bank", "unmatched_expenses", "duplicates"]
        }
    },
    {
        "name": "generate_reconciliation_report",
        "description": "Generate a final reconciliation summary report",
        "input_schema": {
            "type": "object",
            "properties": {
                "reconciliation_status": {
                    "type": "string",
                    "enum": ["reconciled", "partially_reconciled", "not_reconciled"]
                },
                "match_rate": {"type": "number", "description": "Percentage of transactions matched 0-100"},
                "total_matched_amount": {"type": "number"},
                "total_unmatched_amount": {"type": "number"},
                "total_duplicates_amount": {"type": "number"},
                "findings": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Key findings from the reconciliation"
                },
                "recommendations": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Recommended actions to resolve discrepancies"
                },
                "summary": {"type": "string"}
            },
            "required": ["reconciliation_status", "match_rate", "findings", "recommendations", "summary"]
        }
    }
]

def run_reconciliation_tool(tool_name: str, tool_input: dict, context: dict) -> str:
    if tool_name == "extract_bank_transactions":
        context["bank_transactions"] = tool_input
        count = len(tool_input.get("transactions", []))
        return f"Extracted {count} transactions. Total debits: ${tool_input.get('total_debits', 0):,.2f}, Credits: ${tool_input.get('total_credits', 0):,.2f}"

    elif tool_name == "match_transactions":
        context["matching"] = tool_input
        matched = len(tool_input.get("matched", []))
        unmatched_bank = len(tool_input.get("unmatched_bank", []))
        unmatched_exp = len(tool_input.get("unmatched_expenses", []))
        duplicates = len(tool_input.get("duplicates", []))
        return f"Matched: {matched}, Unmatched bank: {unmatched_bank}, Unmatched expenses: {unmatched_exp}, Duplicates: {duplicates}"

    elif tool_name == "generate_reconciliation_report":
        context["report"] = tool_input
        return f"Report generated. Status: {tool_input['reconciliation_status']}, Match rate: {tool_input['match_rate']}%"

    return "Unknown tool"


@app.post("/api/reconciliation-agent")
async def reconciliation_agent(
    bank_statement: UploadFile = File(...),
    expense_report: UploadFile = File(...)
):
    try:
        # Extract bank statement text
        bank_contents = await bank_statement.read()
        bank_text = ""
        with pdfplumber.open(io.BytesIO(bank_contents)) as pdf:
            for page in pdf.pages:
                bank_text += page.extract_text() or ""

        # Extract expense report data
        expense_contents = await expense_report.read()
        df = pd.read_excel(io.BytesIO(expense_contents))
        expense_text = df.to_string()

        context = {}
        agent_steps = []

        messages = [{
            "role": "user",
            "content": f"""You are a financial reconciliation agent for FinFlow AI.
Your job is to reconcile a bank statement against an expense report.

Use your tools in this exact order:
1. extract_bank_transactions — extract all transactions from the bank statement
2. match_transactions — compare bank transactions against expense report entries, find matches, unmatched items and duplicates
3. generate_reconciliation_report — produce the final reconciliation summary

BANK STATEMENT:
{bank_text[:3000]}

EXPENSE REPORT:
{expense_text[:3000]}"""
        }]

        max_iterations = 10
        iteration = 0

        while iteration < max_iterations:
            iteration += 1

            response = client.messages.create(
                model="claude-sonnet-4-20250514",
                max_tokens=4000,
                tools=RECONCILIATION_TOOLS,
                messages=messages
            )

            step_info = {
                "iteration": iteration,
                "stop_reason": response.stop_reason,
                "actions": []
            }

            tool_results = []
            for block in response.content:
                if block.type == "text":
                    step_info["thought"] = block.text
                elif block.type == "tool_use":
                    result = run_reconciliation_tool(block.name, block.input, context)
                    step_info["actions"].append({
                        "tool": block.name,
                        "result": result
                    })
                    tool_results.append({
                        "type": "tool_result",
                        "tool_use_id": block.id,
                        "content": result
                    })

            agent_steps.append(step_info)

            if response.stop_reason == "end_turn":
                break

            messages.append({"role": "assistant", "content": response.content})
            if tool_results:
                messages.append({"role": "user", "content": tool_results})
            else:
                break

        return {
            "bank_transactions": context.get("bank_transactions", {}),
            "matching": context.get("matching", {}),
            "report": context.get("report", {}),
            "agent_steps": agent_steps,
            "total_iterations": iteration
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))