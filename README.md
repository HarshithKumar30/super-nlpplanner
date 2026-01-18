# Aura OS 2.0 | Productivity Redefined 🚀

Aura OS is a high-performance, full-stack task management application that blends the power of **Natural Language Processing (NLP)** with a sleek, minimalist OS-like interface. It allows you to log thoughts instantly and materializes them into structured tasks automatically.

---

## ✨ Key Features

*   **⚡ NLP-Powered Entry**: Type naturally (e.g., "Submit annual report by Friday urgent") and watch the system resolve due dates, priority, and tags.
*   **🎨 Dynamic Interface**: Choose between high-contrast Dark Mode and elegant Light Mode with theme persistence.
*   **📋 Multi-View Workspace**:
    *   **Focus View**: A streamlined list of your current pending actions.
    *   **Pipeline (Kanban)**: Drag and drop cards through "Todo", "Progress", and "Completed" stages.
    *   **Archive**: Declutter your space by moving resolved tasks to long-term storage.
*   **🧠 Visual Intelligence**: Color-coded priority indicators and phase pills for rapid information processing.
*   **⌨️ Power User Navigation**: Fast modal interactions with global Escape key support.

---

## 🏗️ Architecture

The system operates on a dual-service architecture:
- **Frontend Core (Node.js)**: Manages the user interface, SQLite database interactions, and application logic.
- **NLP Service (Python)**: Deciphers natural language patterns to extract titles, dates, and priorities.

---

## 🚀 Getting Started

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v16+)
- [Python](https://www.python.org/) (v3.8+)

### 2. Setup the NLP Service (Backend)
```bash
cd backend
pip install -r requirements.txt
python app.py
```
*The NLP service will start on `http://127.0.0.1:5000`.*

### 3. Setup the Application Core (Frontend)
```bash
cd frontend
npm install
node server.js
```
*Access the interface at `http://localhost:3000`.*

---

## 🧪 Testing the Workflow

1.  **Log a Task**: Click the **+** (New Entry) icon in the dock.
2.  **Use Natural Language**: Type: `Meeting with Sarah tomorrow at 10am High Importance`.
3.  **Verify Extraction**: Hit "Materialize" and see the task appear with the correct due date and "High" priority bar.
4.  **Manage Pipeline**: Navigate to the **Pipeline** view and drag the task into "Progress".
5.  **Clean Up**: Open a task, click the **Archive** icon to hide it from your immediate focus.

---

## 🛠️ Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Vanilla JS, CSS3 (Aura Design System) |
| **Servers** | Express (Node.js), Flask (Python) |
| **Database** | SQLite3 |
| **NLP** | Pattern Recognition Engine |
| **Icons** | Custom SVG Pathing |

---

## 🤝 Contributing
Contributions are welcome! Please feel free to submit a Pull Request.

---

*“Clarity is the ultimate sophisticated productivity.” – Aura OS*
