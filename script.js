const STORAGE_KEY = "draftdesk_study_tasks_v1";

let tasks = [];
let currentFilter = "all";

const taskForm = document.getElementById("taskForm");
const formHeading = document.getElementById("formHeading");
const editTaskIdInput = document.getElementById("editTaskId");
const taskTitleInput = document.getElementById("taskTitle");
const taskSubjectInput = document.getElementById("taskSubject");
const taskPriorityInput = document.getElementById("taskPriority");
const taskDueDateInput = document.getElementById("taskDueDate");
const submitBtn = document.getElementById("submitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const resetJsonBtn = document.getElementById("resetJsonBtn");
const taskListContainer = document.getElementById("taskListContainer");
const filterButtons = document.querySelectorAll(".filter-btn");

const totalCountEl = document.getElementById("totalCount");
const pendingCountEl = document.getElementById("pendingCount");
const completedCountEl = document.getElementById("completedCount");
const progressPercentEl = document.getElementById("progressPercent");
const progressFillEl = document.getElementById("progressFill");

async function initPlanner() {
  const savedData = localStorage.getItem(STORAGE_KEY);

  if (savedData) {
    tasks = JSON.parse(savedData);
    renderTasks();
  } else {
    await loadSeedFromJson();
  }
}

async function loadSeedFromJson() {
  try {
    const response = await fetch("tasks.json");
    if (!response.ok) throw new Error("Could not fetch tasks.json");
    tasks = await response.json();
    saveToLocalStorage();
    renderTasks();
  } catch (error) {
    console.warn("Fallback active (run via Live Server for fetch):", error);
    tasks = [];
    renderTasks();
  }
}

function saveToLocalStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const title = taskTitleInput.value.trim();
  const subject = taskSubjectInput.value.trim() || "GENERAL STUDY";
  const priority = taskPriorityInput.value;
  const dueDate = taskDueDateInput.value;
  const editingId = editTaskIdInput.value;

  if (!title || !dueDate) return;

  if (editingId) {
    tasks = tasks.map((task) =>
      task.id === editingId
        ? { ...task, title, subject, priority, dueDate }
        : task
    );
    resetFormState();
  } else {
    const newTask = {
      id: "tsk-" + Date.now(),
      title,
      subject,
      priority,
      dueDate,
      completed: false,
    };
    tasks.unshift(newTask);
    taskForm.reset();
    taskPriorityInput.value = "Medium";
  }

  saveToLocalStorage();
  renderTasks();
});

function startEditTask(id) {
  const target = tasks.find((t) => t.id === id);
  if (!target) return;

  editTaskIdInput.value = target.id;
  taskTitleInput.value = target.title;
  taskSubjectInput.value = target.subject;
  taskPriorityInput.value = target.priority;
  taskDueDateInput.value = target.dueDate;

  formHeading.textContent = "01. MODIFYING ENTRY";
  submitBtn.textContent = "✓ SAVE REVISION";
  cancelEditBtn.classList.remove("hidden");
  taskTitleInput.focus();
}

function resetFormState() {
  taskForm.reset();
  editTaskIdInput.value = "";
  taskPriorityInput.value = "Medium";
  formHeading.textContent = "NEW TASK ENTRY";
  submitBtn.textContent = "+ PIN TO BOARD";
  cancelEditBtn.classList.add("hidden");
}

cancelEditBtn.addEventListener("click", resetFormState);

function toggleTaskStatus(id) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );
  saveToLocalStorage();
  renderTasks();
}

function removeTask(id) {
  if (editTaskIdInput.value === id) {
    resetFormState();
  }
  tasks = tasks.filter((task) => task.id !== id);
  saveToLocalStorage();
  renderTasks();
}

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

resetJsonBtn.addEventListener("click", async () => {
  localStorage.removeItem(STORAGE_KEY);
  resetFormState();
  await loadSeedFromJson();
});

function updateTelemetry() {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const ratio = total === 0 ? 0 : Math.round((completed / total) * 100);

  totalCountEl.textContent = total;
  pendingCountEl.textContent = pending;
  completedCountEl.textContent = completed;
  progressPercentEl.textContent = `${ratio}%`;
  progressFillEl.style.width = `${ratio}%`;
}

function renderTasks() {
  updateTelemetry();

  const filteredTasks = tasks.filter((task) => {
    if (currentFilter === "pending") return !task.completed;
    if (currentFilter === "completed") return task.completed;
    return true;
  });

  if (filteredTasks.length === 0) {
    taskListContainer.innerHTML = `
      <div class="empty-state">
        NO STUDY MODULES FOUND IN [${currentFilter.toUpperCase()}] VIEW.
      </div>
    `;
    return;
  }

  taskListContainer.innerHTML = filteredTasks
    .map(
      (task) => `
      <article class="task-card priority-${task.priority} ${
        task.completed ? "is-completed" : ""
      }">
        <div class="task-details">
          <div class="task-meta">
            <span class="badge badge-${task.priority}">${task.priority.toUpperCase()}</span>
            <span class="badge">${escapeHTML(task.subject)}</span>
            <span class="task-due">DUE: ${task.dueDate}</span>
          </div>
          <h3 class="task-title">${escapeHTML(task.title)}</h3>
        </div>
        <div class="card-controls">
          <button
            type="button"
            class="icon-btn"
            onclick="toggleTaskStatus('${task.id}')"
            title="Toggle Status"
          >
            ${task.completed ? "UNDO" : "DONE"}
          </button>
          <button
            type="button"
            class="icon-btn"
            onclick="startEditTask('${task.id}')"
            title="Edit Task"
          >
            EDIT
          </button>
          <button
            type="button"
            class="icon-btn delete-btn"
            onclick="removeTask('${task.id}')"
            title="Delete Task"
          >
            DEL
          </button>
        </div>
      </article>
    `
    )
    .join("");
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

initPlanner();