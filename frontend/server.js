const express = require('express');
const axios = require('axios');
const sqlite3 = require('sqlite3').verbose();
const app = express();
const PORT = 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// --- 1. DATABASE ---
const db = new sqlite3.Database('./tasks.db');
db.serialize(() => {
    db.run("CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY, title TEXT, description TEXT, priority TEXT, due_date TEXT, tags TEXT, assignee TEXT, status TEXT DEFAULT 'Todo', archived INTEGER DEFAULT 0)");
    db.all("PRAGMA table_info(tasks)", (err, columns) => {
        if (!columns.some(c => c.name === 'status')) {
            db.run("ALTER TABLE tasks ADD COLUMN status TEXT DEFAULT 'Todo'");
        }
        if (!columns.some(c => c.name === 'archived')) {
            db.run("ALTER TABLE tasks ADD COLUMN archived INTEGER DEFAULT 0");
        }
    });
});

// --- 2. FRONTEND ---
app.get('/', (req, res) => {
    db.all("SELECT * FROM tasks WHERE archived = 0 ORDER BY id DESC", (err, rows) => {
        let tasksJson = JSON.stringify(rows);

        res.send(`
            <!DOCTYPE html>
            <html lang="en" data-theme="dark">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Aura OS | Future of Productivity</title>
                <link rel="preconnect" href="https://fonts.googleapis.com">
                <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
                <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet">
                <style>
                    :root {
                        --bg: #09090b;
                        --surface: #18181b;
                        --accent: #3b82f6;
                        --text-main: #fafafa;
                        --text-dim: #a1a1aa;
                        --border: rgba(255,255,255,0.1);
                        --dock-bg: rgba(24, 24, 27, 0.8);
                        --card-bg: rgba(255, 255, 255, 0.03);
                        --radius-xl: 32px;
                        --radius-lg: 20px;
                        --radius-md: 12px;
                        --ease: cubic-bezier(0.16, 1, 0.3, 1);
                        --danger: #ef4444;
                        --warning: #f59e0b;
                        --success: #10b981;
                    }

                    [data-theme="light"] {
                        --bg: #f8fafc;
                        --surface: #ffffff;
                        --accent: #2563eb;
                        --text-main: #0f172a;
                        --text-dim: #64748b;
                        --border: rgba(0,0,0,0.08);
                        --dock-bg: rgba(255, 255, 255, 0.8);
                        --card-bg: #fff;
                    }

                    * { box-sizing: border-box; -webkit-font-smoothing: antialiased; }

                    body {
                        font-family: 'Plus Jakarta Sans', sans-serif;
                        background: var(--bg);
                        color: var(--text-main);
                        margin: 0;
                        overflow: hidden;
                        height: 100vh;
                        display: flex;
                        flex-direction: column;
                        transition: background 0.5s var(--ease);
                    }

                    .viewport {
                        flex: 1;
                        padding: 60px 40px;
                        overflow-y: auto;
                        max-width: 1400px;
                        margin: 0 auto;
                        width: 100%;
                    }

                    .view-container { display: none; width: 100%; animation: slideFade 0.6s var(--ease); }
                    .view-container.active { display: block; }

                    @keyframes slideFade {
                        from { opacity: 0; transform: translateY(15px); }
                        to { opacity: 1; transform: translateY(0); }
                    }

                    /* Dock Architecture */
                    .dock-container {
                        position: fixed;
                        bottom: 30px;
                        left: 50%;
                        transform: translateX(-50%);
                        z-index: 1000;
                        display: flex;
                        gap: 12px;
                        align-items: center;
                    }

                    .dock {
                        background: var(--dock-bg);
                        backdrop-filter: blur(24px);
                        border: 1px solid var(--border);
                        padding: 10px;
                        border-radius: 24px;
                        display: flex;
                        gap: 8px;
                        box-shadow: 0 20px 50px rgba(0,0,0,0.3);
                    }

                    .dock-item {
                        width: 50px;
                        height: 50px;
                        border-radius: 14px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        cursor: pointer;
                        transition: all 0.3s var(--ease);
                        background: transparent;
                        border: none;
                        color: var(--text-dim);
                    }

                    .dock-item:hover {
                        transform: scale(1.15) translateY(-8px);
                        background: rgba(255,255,255,0.08);
                        color: var(--text-main);
                    }

                    .dock-item.active {
                        color: var(--accent);
                        background: rgba(59, 130, 246, 0.1);
                    }

                    /* Kanban Engine */
                    .kanban-board {
                        display: grid;
                        grid-template-columns: repeat(3, 1fr);
                        gap: 28px;
                        height: calc(100vh - 250px);
                    }

                    .kanban-col {
                        background: rgba(128,128,128,0.03);
                        border-radius: var(--radius-xl);
                        padding: 24px;
                        display: flex;
                        flex-direction: column;
                        gap: 16px;
                    }

                    .col-tasks {
                        flex: 1;
                        min-height: 200px;
                    }

                    .task-card {
                        background: var(--surface);
                        border: 1px solid var(--border);
                        border-radius: var(--radius-lg);
                        padding: 20px;
                        cursor: grab;
                        transition: all 0.2s;
                        margin-bottom: 16px;
                        position: relative;
                    }

                    .task-card:active { cursor: grabbing; }
                    .task-card:hover { transform: translateY(-4px); box-shadow: 0 12px 24px rgba(0,0,0,0.2); }

                    /* Priority/Status Colors */
                    .status-pill {
                        font-size: 10px; font-weight: 800; text-transform: uppercase;
                        padding: 4px 8px; border-radius: 6px; letter-spacing: 0.5px;
                    }
                    .status-Todo { background: rgba(59, 130, 246, 0.1); color: #3b82f6; }
                    .status-Progress { background: rgba(168, 85, 247, 0.1); color: #a855f7; }
                    .status-Done { background: rgba(16, 185, 129, 0.1); color: #10b981; }
                    
                    .prio-High { border-right: 4px solid var(--danger); }
                    .prio-Medium { border-right: 4px solid var(--warning); }
                    .prio-Low { border-right: 4px solid var(--success); }

                    /* Modal Architecture */
                    .overlay {
                        position: fixed; inset: 0; background: rgba(0,0,0,0.6); backdrop-filter: blur(12px);
                        display: none; justify-content: center; align-items: center; z-index: 2000;
                        padding: 20px;
                    }
                    .overlay.active { display: flex; }

                    .modal {
                        background: var(--surface);
                        width: 100%; max-width: 540px;
                        padding: 40px; border-radius: 40px;
                        border: 1px solid var(--border);
                        box-shadow: 0 40px 80px rgba(0,0,0,0.4);
                        animation: modalIn 0.4s var(--ease);
                        position: relative;
                    }

                    .close-x {
                        position: absolute; top: 32px; right: 32px;
                        background: transparent; border: none; color: var(--text-dim);
                        cursor: pointer; transition: 0.2s;
                    }
                    .close-x:hover { color: var(--text-main); transform: rotate(90deg); }

                    @keyframes modalIn { from { opacity: 0; transform: scale(0.9) translateY(20px); } }

                    .form-group { margin-bottom: 24px; }
                    .form-label { font-size: 12px; font-weight: 700; color: var(--text-dim); text-transform: uppercase; margin-bottom: 8px; display: block; }

                    input, textarea, select {
                        width: 100%; background: rgba(128,128,128,0.05); border: 1px solid var(--border);
                        border-radius: 16px; padding: 16px; color: var(--text-main); font-family: inherit; font-size: 15px; outline: none;
                        transition: border-color 0.2s;
                    }
                    input:focus, textarea:focus, select:focus { border-color: var(--accent); border-width: 2px; }

                    .btn {
                        padding: 14px 28px; border-radius: 18px; font-weight: 700; cursor: pointer; border: none; transition: 0.2s;
                        display: flex; align-items: center; gap: 8px;
                    }
                    .btn-accent { background: var(--accent); color: white; }
                    .btn-accent:hover { transform: translateY(-2px); box-shadow: 0 8px 16px rgba(59, 130, 246, 0.3); }
                    .btn-danger { background: rgba(239, 68, 68, 0.1); color: #ef4444; }
                    .btn-danger:hover { background: #ef4444; color: white; }
                    .btn-archive { background: rgba(161, 161, 170, 0.1); color: #a1a1aa; }
                    .btn-restore { background: rgba(59, 130, 246, 0.1); color: #3b82f6; }
                    .btn-ghost { background: transparent; color: var(--text-dim); }

                    .placeholder-msg { text-align: center; margin-top: 100px; color: var(--text-dim); }
                </style>
            </head>
            <body>
                <div class="viewport" id="v-port">
                    <!-- Home View -->
                    <div id="listView" class="view-container active">
                        <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:40px">
                            <h2 style="font-size: 40px; margin:0; letter-spacing: -2px;">Focus</h2>
                            <span style="color:var(--text-dim); font-size:14px">${rows.length} Active Items</span>
                        </div>
                        <div id="taskList" class="task-grid"></div>
                    </div>

                    <!-- Board View -->
                    <div id="kanbanView" class="view-container">
                        <h2 style="font-size: 40px; margin-bottom: 40px; letter-spacing: -2px;">Pipeline</h2>
                        <div class="kanban-board">
                            <div class="kanban-col">
                                <span class="form-label" style="color:var(--danger)">Todo</span>
                                <div id="board-Todo" class="col-tasks" ondrop="drop(event, 'Todo')" ondragover="allowDrop(event)"></div>
                            </div>
                            <div class="kanban-col">
                                <span class="form-label" style="color:var(--accent)">Progress</span>
                                <div id="board-Progress" class="col-tasks" ondrop="drop(event, 'Progress')" ondragover="allowDrop(event)"></div>
                            </div>
                            <div class="kanban-col">
                                <span class="form-label" style="color:var(--success)">Completed</span>
                                <div id="board-Done" class="col-tasks" ondrop="drop(event, 'Done')" ondragover="allowDrop(event)"></div>
                            </div>
                        </div>
                    </div>

                    <!-- Archive View -->
                    <div id="archiveView" class="view-container">
                        <h2 style="font-size: 40px; margin-bottom: 40px; letter-spacing: -2px;">Archive</h2>
                        <div id="archivedList" class="task-grid"></div>
                    </div>
                </div>

                <!-- OS Dock -->
                <div class="dock-container">
                    <button class="dock-item" onclick="openModal('addModal')" style="background: var(--accent); color: white;" title="New Entry">
                        <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M12 6v12m6-6H6"></path></svg>
                    </button>
                    <div class="dock">
                        <button class="dock-item active" onclick="switchView('listView', this)" title="Timeline">
                            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
                        </button>
                        <button class="dock-item" onclick="switchView('kanbanView', this)" title="Pipeline">
                            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h2a2 2 0 012 2"></path></svg>
                        </button>
                        <button class="dock-item" onclick="loadArchived(this)" title="Archive">
                            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path></svg>
                        </button>
                    </div>
                    <button class="dock-item" onclick="toggleTheme()" id="themeToggle" title="Theme Switcher">
                        <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>
                    </button>
                </div>

                <!-- Modals -->
                <div class="overlay" id="addModal">
                    <div class="modal">
                        <button class="close-x" onclick="closeModal('addModal')"><svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg></button>
                        <h3 style="margin: 0 0 24px; font-size: 24px;">New Task</h3>
                        <form id="addForm">
                            <div class="form-group">
                                <label class="form-label">Task Request</label>
                                <textarea id="rawInput" rows="4" placeholder="Natural Language Task..." required autofocus></textarea>
                            </div>
                            <div style="display: flex; justify-content: flex-end;"><button type="submit" class="btn btn-accent">Materialize</button></div>
                        </form>
                    </div>
                </div>

                <div class="overlay" id="editModal">
                    <div class="modal">
                        <button class="close-x" onclick="closeModal('editModal')"><svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg></button>
                        <h3 style="margin: 0 0 24px; font-size: 24px;">Refinement</h3>
                        <form id="editForm">
                            <input type="hidden" id="e-id">
                            <div class="form-group"><label class="form-label">Subject</label><input type="text" id="e-title" required></div>
                            <div class="form-group"><label class="form-label">Context</label><textarea id="e-desc" rows="3"></textarea></div>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                                <div class="form-group"><label class="form-label">Priority</label><select id="e-pri"><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option></select></div>
                                <div class="form-group"><label class="form-label">State</label><select id="e-stat"><option value="Todo">Todo</option><option value="Progress">Progress</option><option value="Done">Done</option></select></div>
                            </div>
                            <div class="form-group"><label class="form-label">Deadline</label><input type="date" id="e-due"></div>
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 40px;">
                                <div style="display:flex; gap:12px">
                                    <button type="button" class="btn btn-danger" id="deleteBtn" title="Delete"><svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg></button>
                                    <button type="button" class="btn btn-archive" id="archiveBtn" title="Archive"><svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path></svg></button>
                                    <button type="button" class="btn btn-restore" id="restoreBtn" title="Restore" style="display:none"><svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg></button>
                                </div>
                                <button type="submit" class="btn btn-accent">Synchronize</button>
                            </div>
                        </form>
                    </div>
                </div>

                <script>
                    let tasks = ${tasksJson};
                    let archivedTasks = [];

                    // Theme Persistence
                    const savedTheme = localStorage.getItem('aura-theme') || 'dark';
                    document.documentElement.setAttribute('data-theme', savedTheme);

                    function render() {
                        const list = document.getElementById('taskList');
                        const todo = document.getElementById('board-Todo');
                        const progress = document.getElementById('board-Progress');
                        const done = document.getElementById('board-Done');

                        [list, todo, progress, done].forEach(el => el.innerHTML = '');

                        if(tasks.length === 0) list.innerHTML = '<div class="placeholder-msg">Clear skies.</div>';

                        tasks.forEach(t => {
                            const card = createTaskCard(t);
                            
                            // Only show pending items in Focus list
                            if(t.status !== 'Done') {
                                const listClone = card.cloneNode(true);
                                listClone.onclick = () => openEdit(t.id);
                                list.appendChild(listClone);
                            }

                            const col = document.getElementById('board-' + (t.status || 'Todo'));
                            if(col) col.appendChild(card);
                        });
                    }

                    function createTaskCard(t) {
                        const card = document.createElement('div');
                        card.className = \`task-card prio-$\{t.priority}\`;
                        card.draggable = true;
                        card.id = 'task-' + t.id;
                        card.ondragstart = (e) => { e.dataTransfer.setData('text', t.id); card.classList.add('dragging'); };
                        card.ondragend = () => card.classList.remove('dragging');
                        card.onclick = () => openEdit(t.id);
                        card.innerHTML = \`
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px">
                                <span class="status-pill status-$\{t.status}">$\{t.status}</span>
                                <span style="font-size: 11px; opacity:0.6">$\{t.due_date || ''}</span>
                            </div>
                            <div style="font-weight: 700; margin-bottom: 6px; font-size:16px">$\{t.title}</div>
                            <div style="color: var(--text-dim); font-size: 13px;">$\{t.description || ''}</div>
                        \`;
                        return card;
                    }

                    async function loadArchived(btn) {
                        const res = await fetch('/archived-data');
                        archivedTasks = await res.json();
                        const arcList = document.getElementById('archivedList');
                        arcList.innerHTML = '';
                        if(archivedTasks.length === 0) arcList.innerHTML = '<div class="placeholder-msg">Empty Archive.</div>';
                        archivedTasks.forEach(t => {
                            const card = createTaskCard(t);
                            arcList.appendChild(card);
                        });
                        switchView('archiveView', btn);
                    }

                    async function archiveTask(id, state) {
                        await fetch('/archive/' + id + '?state=' + state);
                        window.location.reload();
                    }

                    function allowDrop(e) { e.preventDefault(); }
                    function drop(e, newSt) {
                        e.preventDefault();
                        const id = e.dataTransfer.getData('text');
                        updateStatus(id, newSt);
                    }

                    async function updateStatus(id, st) {
                        const t = tasks.find(x => x.id == id);
                        if(t) {
                            t.status = st;
                            await fetch('/update', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(t) });
                            window.location.reload();
                        }
                    }

                    document.getElementById('addForm').onsubmit = async (e) => {
                        e.preventDefault();
                        await fetch('/add', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({raw_sentence: document.getElementById('rawInput').value}) });
                        window.location.reload();
                    };

                    document.getElementById('editForm').onsubmit = async (e) => {
                        e.preventDefault();
                        const task = {
                            id: document.getElementById('e-id').value,
                            title: document.getElementById('e-title').value,
                            description: document.getElementById('e-desc').value,
                            priority: document.getElementById('e-pri').value,
                            status: document.getElementById('e-stat').value,
                            due_date: document.getElementById('e-due').value
                        };
                        await fetch('/update', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(task) });
                        window.location.reload();
                    };

                    function toggleTheme() {
                        const html = document.documentElement;
                        const newT = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
                        html.setAttribute('data-theme', newT);
                        localStorage.setItem('aura-theme', newT);
                    }

                    function switchView(vid, btn) {
                        document.querySelectorAll('.view-container').forEach(v => v.classList.remove('active'));
                        document.querySelectorAll('.dock-item').forEach(d => d.classList.remove('active'));
                        document.getElementById(vid).classList.add('active');
                        if(btn) btn.classList.add('active');
                        sessionStorage.setItem('aura-view', vid);
                    }

                    // Restore View on Load
                    const savedView = sessionStorage.getItem('aura-view') || 'listView';
                    if (savedView === 'archiveView') {
                        const arcBtn = document.querySelector('button[title="Archive"]');
                        loadArchived(arcBtn);
                    } else {
                        const targetBtn = document.querySelector(\`[onclick*="$\{savedView}"]\`);
                        switchView(savedView, targetBtn);
                    }

                    function openModal(id) { document.getElementById(id).classList.add('active'); }
                    function closeModal(id) { document.getElementById(id).classList.remove('active'); }

                    // Escape Key Listener
                    window.addEventListener('keydown', (e) => {
                        if(e.key === 'Escape') document.querySelectorAll('.overlay.active').forEach(m => m.classList.remove('active'));
                    });

                    function openEdit(id) {
                        const t = tasks.find(x => x.id == id) || archivedTasks.find(x => x.id == id);
                        document.getElementById('e-id').value = t.id;
                        document.getElementById('e-title').value = t.title || '';
                        document.getElementById('e-desc').value = t.description || '';
                        document.getElementById('e-pri').value = t.priority || 'Medium';
                        document.getElementById('e-stat').value = t.status || 'Todo';
                        document.getElementById('e-due').value = t.due_date || '';
                        
                        document.getElementById('deleteBtn').onclick = () => { if(confirm('Delete?')) window.location.href='/delete/'+t.id; };
                        
                        const isArchived = archivedTasks.some(x => x.id == id);
                        document.getElementById('archiveBtn').style.display = isArchived ? 'none' : 'block';
                        document.getElementById('restoreBtn').style.display = isArchived ? 'block' : 'none';
                        document.getElementById('archiveBtn').onclick = () => archiveTask(t.id, 1);
                        document.getElementById('restoreBtn').onclick = () => archiveTask(t.id, 0);
                        
                        openModal('editModal');
                    }

                    render();
                </script>
            </body>
            </html>
        `);
    });
});

app.get('/archived-data', (req, res) => {
    db.all("SELECT * FROM tasks WHERE archived = 1 ORDER BY id DESC", (err, rows) => res.json(rows));
});

app.get('/archive/:id', (req, res) => {
    const state = req.query.state || 1;
    db.run("UPDATE tasks SET archived = ? WHERE id = ?", [state, req.params.id], () => res.json({ success: true }));
});

app.post('/add', async (req, res) => {
    try {
        const response = await axios.post('http://127.0.0.1:5000/process', { sentence: req.body.raw_sentence });
        const { title, description, priority, due_date, tags, assignee } = response.data;
        db.run("INSERT INTO tasks (title, description, priority, due_date, tags, assignee, status, archived) VALUES (?, ?, ?, ?, ?, ?, 'Todo', 0)",
            [title, description, priority, due_date, tags, assignee], () => res.json({ success: true }));
    } catch (e) { res.status(500).send("NLP Service Unavailable"); }
});

app.post('/update', (req, res) => {
    const { id, title, description, priority, due_date, status } = req.body;
    db.run("UPDATE tasks SET title = ?, description = ?, priority = ?, due_date = ?, status = ? WHERE id = ?",
        [title, description, priority, due_date, status, id], () => res.json({ success: true }));
});

app.get('/delete/:id', (req, res) => {
    db.run("DELETE FROM tasks WHERE id = ?", req.params.id, () => res.redirect('/'));
});

app.listen(PORT, () => console.log(`🚀 Aura OS running at http://localhost:${PORT}`));
