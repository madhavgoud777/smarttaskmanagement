/**
 * Application state and DOM Management
 */

const predefinedScenarios = {
    college: {
        title: "College Student",
        desc: "Managing assignments, exams, and classes.",
        tasks: [
            { id: 1, title: "Assignment submission", deadline: new Date(Date.now() + 24*3600*1000).toISOString(), hours: 3, importance: 4, completed: false },
            { id: 2, title: "Project report due", deadline: new Date(Date.now() + 72*3600*1000).toISOString(), hours: 8, importance: 3, completed: false },
            { id: 3, title: "Exam preparation", deadline: new Date(Date.now() + 168*3600*1000).toISOString(), hours: 15, importance: 4, completed: false },
            { id: 4, title: "Attend club meeting", deadline: new Date(Date.now() + 4*3600*1000).toISOString(), hours: 1.5, importance: 1, completed: false }
        ]
    },
    workplace: {
        title: "Workplace Manager",
        desc: "Juggling meetings, client work, and reports.",
        tasks: [
            { id: 101, title: "Team sprint planning", deadline: new Date(Date.now() + 2*3600*1000).toISOString(), hours: 1, importance: 3, completed: false },
            { id: 102, title: "Client presentation", deadline: new Date(Date.now() + 48*3600*1000).toISOString(), hours: 5, importance: 4, completed: false },
            { id: 103, title: "Q3 Report submission", deadline: new Date(Date.now() + 96*3600*1000).toISOString(), hours: 10, importance: 3, completed: false },
            { id: 104, title: "Email follow-ups", deadline: new Date(Date.now() + 8*3600*1000).toISOString(), hours: 1, importance: 2, completed: false }
        ]
    },
    custom: {
        title: "Personal Workspace",
        desc: "Add your own tasks to see the engine adapt.",
        tasks: []
    }
};

class App {
    constructor() {
        this.engine = new SmartEngine();
        this.currentTasks = [];
        this.currentScenario = 'college';
        
        this.init();
    }

    init() {
        this.loadTasksFromAPI();
        // Set date input min to current local time for task modal
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        document.getElementById('task-deadline').min = now.toISOString().slice(0, 16);
    }

    async loadTasksFromAPI() {
        try {
            const res = await fetch('/api/tasks');
            const data = await res.json();
            this.currentTasks = data;
            this.refreshUI();
        } catch (error) {
            console.error("Error fetching tasks:", error);
        }
    }

    loadScenario(scenarioKey) {
        // Update nav UI
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        document.getElementById(`btn-${scenarioKey}`).classList.add('active');

        // Update Text
        const scenario = predefinedScenarios[scenarioKey];
        document.getElementById('scenario-title').innerText = scenario.title;
        document.getElementById('scenario-desc').innerText = scenario.desc;

        // Clone deeply to avoid modifying the template when playing around
        this.currentTasks = JSON.parse(JSON.stringify(scenario.tasks));
        this.currentScenario = scenarioKey;
        
        this.refreshUI();
    }

    toggleProcrastinator(isActive) {
        this.engine.setProcrastinatorMode(isActive);
        this.refreshUI();
    }

    refreshUI() {
        // Run Smart Engine to parse scores and sort
        this.currentTasks = this.engine.analyzeTasks(this.currentTasks);
        
        // Generate contextual hints
        const insights = this.engine.generateInsights(this.currentTasks);

        this.renderTasks();
        this.renderInsights(insights);
    }

    formatDate(isoString) {
        const d = new Date(isoString);
        // "Mon, Nov 12, 10:00 AM" format
        return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' });
    }

    getImportanceLabel(val) {
        switch(parseInt(val)) {
            case 1: return 'Low';
            case 2: return 'Medium';
            case 3: return 'High';
            case 4: return 'Critical';
            default: return 'Unknown';
        }
    }

    renderTasks() {
        const list = document.getElementById('task-list');
        list.innerHTML = '';

        if (this.currentTasks.length === 0) {
            list.innerHTML = `<div style="text-align:center; color: var(--text-muted); padding: 3rem; background: rgba(0,0,0,0.2); border-radius: 12px; margin-top: 1rem;">No tasks found. Click 'New Task' to get started.</div>`;
            return;
        }

        this.currentTasks.forEach((task, index) => {
            // Determine priority class based on score
            let priorityClass = 'priority-low';
            if (task.score >= 70) priorityClass = 'priority-high';
            else if (task.score >= 40) priorityClass = 'priority-med';

            const card = document.createElement('div');
            card.className = `task-card ${task.completed ? 'completed' : ''}`;
            // Stagger animation based on sorted index
            card.style.animationDelay = `${index * 0.05}s`;
            
            card.innerHTML = `
                <div class="priority-strip ${priorityClass}"></div>
                <div class="task-header">
                    <div class="task-title">${task.title}</div>
                    <button class="task-actions" onclick="app.toggleTaskCompletion(${task.id})" title="${task.completed ? 'Reopen Task' : 'Complete Task'}">
                        <i class="fa-solid fa-check"></i>
                    </button>
                </div>
                <div class="task-meta">
                    <div class="meta-item" title="Deadline"><i class="fa-regular fa-clock"></i> ${this.formatDate(task.deadline)}</div>
                    <div class="meta-item" title="Est. Effort"><i class="fa-solid fa-hourglass-half"></i> ${task.hours}h</div>
                    <div class="meta-item" title="Importance"><i class="fa-solid fa-tag"></i> ${this.getImportanceLabel(task.importance)}</div>
                </div>
                <div class="task-ai-score">
                    <i class="fa-solid fa-bolt"></i> AI Priority Score: ${task.score === -1 ? 'Completed' : task.score.toFixed(1)}
                </div>
            `;
            list.appendChild(card);
        });
    }

    renderInsights(insights) {
        const container = document.getElementById('insights-container');
        container.innerHTML = '';

        insights.forEach(insight => {
            const el = document.createElement('div');
            el.className = `insight-item ${insight.type === 'urgent' ? 'insight-urgent' : ''}`;
            el.innerHTML = insight.text;
            container.appendChild(el);
        });
    }

    toggleTaskCompletion(id) {
        const task = this.currentTasks.find(t => t.id === id);
        if(task) {
            const newStatus = !task.completed;
            fetch(`/api/tasks/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ completed: newStatus })
            }).then(() => {
                task.completed = newStatus;
                this.refreshUI();
            }).catch(err => console.error(err));
        }
    }

    // Modal
    openTaskModal() {
        document.getElementById('task-modal').classList.remove('hidden');
    }

    closeTaskModal() {
        document.getElementById('task-modal').classList.add('hidden');
        document.getElementById('task-form').reset();
    }

    handleTaskSubmit(event) {
        event.preventDefault();
        
        const title = document.getElementById('task-title').value;
        const deadline = document.getElementById('task-deadline').value;
        const hours = parseFloat(document.getElementById('task-hours').value);
        const importance = parseInt(document.getElementById('task-importance').value);

        if (!title || !deadline || !hours) return;

        const newTask = {
            title,
            deadline: new Date(deadline).toISOString(),
            hours,
            importance,
        };

        fetch('/api/tasks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newTask)
        }).then(res => res.json()).then(data => {
            this.currentTasks.push(data);
            this.closeTaskModal();
            this.refreshUI();
        }).catch(err => console.error(err));
    }
}

// Boot application
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
