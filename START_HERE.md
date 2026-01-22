# 🎯 START HERE - FREE Local Model (No API Costs!)

## Your NL2SQL App with Ollama + Qwen2.5-Coder - Completely FREE!

---

## ⚡ **Quick Start (3 Steps)**

### **Step 1 - Setup Ollama:**
```bash
# Download Ollama: https://ollama.com
# Pull model:
ollama pull qwen2.5-coder:7b-instruct

# Start Ollama (or it auto-starts on Windows)
ollama serve
```

### **Step 2 - Start Backend:**
```bash
pip install -r requirements.txt
python backend.py
```
Wait for: `✅ Ollama is running with qwen2.5-coder:7b-instruct`

### **Step 3 - Start Frontend:**
```bash
npm install
npm run dev
```
Wait for: `➜  Local:   http://localhost:3000/`

### **Browser:**
Open: **http://localhost:3000**

---

## 🎯 **What You'll See**

A beautiful chat interface where you can ask:
- "How many orders do we have?"
- "Show me IT employees"  
- "Average salary by department"
- "Find highest paid employee"

The AI will:
1. Generate SQL
2. Execute on your Oracle database
3. Show results in the chat (not as tables, but as conversational responses!)

---

## 📁 **Which File to Run?**

| File | Purpose | Command |
|------|---------|---------|
| **`backend.py`** | ✅ **RUN THIS** - FastAPI server | `python backend.py` |
| `demo_langchain_nl2sql.py` | ❌ Old terminal demo | Don't run |
| `app.py` | ❌ Deleted (was Flask) | N/A |

---

## 🔧 **First Time Setup**

```bash
# 1. Install Python packages
pip install -r requirements.txt

# 2. Install Node packages  
npm install

# 3. Start backend
python backend.py

# 4. In new terminal, start frontend
npm run dev

# 5. Open browser
# Go to: http://localhost:5173
```

---

## ✅ **Success Checklist**

- [ ] Oracle database is running
- [ ] Backend shows: "✅ Found X table(s)"
- [ ] Frontend shows chat interface
- [ ] Can type a question and get response
- [ ] Response includes SQL + results

---

## 📊 **How It Works**

```
Your Question (in browser)
       ↓
React Frontend (localhost:5173)
       ↓
FastAPI Backend (localhost:8000)
       ↓
DeepSeek V3 AI (generates SQL)
       ↓
Oracle Database (executes SQL)
       ↓
Results back to chat interface
```

---

## 🎨 **What It Looks Like**

You'll see a chat interface similar to the screenshot you showed:

```
┌─────────────────────────────────────────┐
│  Langchain NL2SQL Chatbot               │
├─────────────────────────────────────────┤
│                                         │
│  👤 How many orders do we have?         │
│                                         │
│  🤖 We have a total of 326 orders.      │
│                                         │
│  👤 and employees?                      │
│                                         │
│  🤖 There are 23 employees in the       │
│     company.                            │
│                                         │
└─────────────────────────────────────────┘
```

The response will be **conversational text** (from the `explanation` field), not a raw data table!

---

## 🚨 **Troubleshooting**

### Backend won't start?
```bash
pip install -r requirements.txt
```

### Frontend won't start?
```bash
npm install
```

### Can't connect to Oracle?
```bash
# Check Oracle is running
lsnrctl status
```

### Connection error in browser?
- Make sure `python backend.py` is running first
- Check http://localhost:8000 shows API info

---

## 📚 **Full Documentation**

- **`FULLSTACK_QUICKSTART.md`** - Complete setup guide
- **`ORACLE_QUICKSTART.md`** - Oracle-specific help
- **`README.md`** - Project overview

---

## 🎉 **Ready to Go!**

Run these two commands in separate terminals:

```bash
# Terminal 1
python backend.py

# Terminal 2
npm run dev
```

Then open **http://localhost:5173** and start chatting! 🚀

