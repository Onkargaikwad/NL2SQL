<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# QueryMind Studio - Natural Language to SQL

A modern NL2SQL application powered by **FREE Local AI (Ollama + Qwen2.5-Coder)** that translates natural language into database queries.

**💰 ZERO API Costs - Runs 100% locally on your machine!**

## 🚀 Features

- 💬 **Natural Language Interface**: Chat with your database using plain English
- 🤖 **FREE Local AI**: Ollama + Qwen2.5-Coder (specialized for SQL generation)
- 💰 **Zero API Costs**: Runs completely free on your machine
- 🗄️ **Oracle Database**: Full support with real-time query execution
- 📊 **Schema Visualization**: Visual explorer for database tables and relationships
- 🔍 **Query Preview**: View and copy generated SQL queries
- 📈 **Live Results**: Execute queries and see real data from your Oracle database
- ⚠️ **Risk Assessment**: Automatic risk level detection (Low/Medium/High)
- 🔒 **100% Private**: Your data never leaves your machine

## 🛠️ Technology Stack

- **Frontend**: React 19 + TypeScript + Vite
- **Backend**: FastAPI + Python
- **AI Model**: Qwen2.5-Coder-7B-Instruct (via Ollama)
- **Database**: Oracle 21c Express Edition
- **Styling**: TailwindCSS
- **Cost**: **$0** - No API keys required!

## 📦 Installation

**Prerequisites:** Node.js 18+, Python 3.8+, Ollama

### **Step 1: Install Ollama**

Download from: https://ollama.com

```bash
# Pull the AI model (4.7GB)
ollama pull qwen2.5-coder:7b-instruct

# Start Ollama (auto-starts on Windows)
ollama serve
```

### **Step 2: Install Python Dependencies**

```bash
pip install -r requirements.txt
```

### **Step 3: Install Node Dependencies**

```bash
npm install
```

### **Step 4: Start Backend**

```bash
python backend.py
```

Expected: `✅ Ollama is running with qwen2.5-coder:7b-instruct`

### **Step 5: Start Frontend**

```bash
npm run dev
```

### **Step 6: Open Browser**

```
http://localhost:3000
```

## 💰 Cost Comparison

| Solution | Monthly Cost | Notes |
|----------|--------------|-------|
| **Ollama (This App)** | **$0** | Runs locally, completely free |
| OpenAI GPT-4 | $20-100+ | Pay per API call |
| DeepSeek V3 | $5-20 | Cheaper but still costs money |
| Google Gemini | $10-50 | Cloud-based, pay per use |

## 🎯 Why Qwen2.5-Coder?

- ✅ **Specialized for Code**: Trained specifically on code generation
- ✅ **Great SQL Generation**: Excellent at understanding database queries
- ✅ **7B Parameters**: Perfect balance of speed and accuracy
- ✅ **Free Forever**: No API costs, no subscriptions
- ✅ **Private**: Your data never leaves your machine

## 🗂️ Project Structure

```
├── components/
│   ├── ChatWindow.tsx       # Chat interface
│   ├── ConnectionModal.tsx  # Database connection setup
│   ├── SchemaView.tsx       # Schema visualization
│   └── Sidebar.tsx          # Navigation sidebar
├── services/
│   └── deepseekService.ts   # DeepSeek V3 + LangChain integration
├── types.ts                  # TypeScript type definitions
├── constants.tsx             # Sample database schemas
└── App.tsx                   # Main application component
```

## 🎯 How It Works

1. **User Input**: Type a natural language question (e.g., "Show me all IT employees in Bangalore")
2. **AI Processing**: DeepSeek V3 translates the question to SQL using your database schema
3. **Query Generation**: LangChain structures the output with risk assessment
4. **Execution**: Query is simulated (or executed on real DB in production)
5. **Results**: Display SQL query and results in an intuitive interface

## 🔮 Future Enhancements

- Real database connection support
- Query history and favorites
- Export results (CSV/JSON)
- Query optimization suggestions
- Multi-query support
- Dark/Light mode toggle

## 📝 License

MIT License
