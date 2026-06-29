const BASEURL = "http://localhost:3000";

let task = [];

const addBtn = document.getElementById("add-btn");
const titleInput = document.getElementById("title");
const desInput = document.getElementById("des");
const dueDateInput = document.getElementById("duedate");
const dateLabel = document.getElementById("date-label");
const dateField = dueDateInput.closest(".date-field");
const taskContainer = document.getElementById("task-container");
const emptyTemplate = document.getElementById("empty-state-template");
const appHeader = document.querySelector(".app-header");

const clockIconSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`;
const trashIconSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></svg>`;

/* ---------------- Date formatting ---------------- */
function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function formatSectionDate(dateStr) {
  const date = startOfDay(dateStr);
  const today = startOfDay(new Date());
  const diff = Math.round((date - today) / 86400000);

  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff < 0) return date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

  const sameYear = date.getFullYear() === today.getFullYear();
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

function formatTime(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d)) return null;
  const hasTime = d.getHours() !== 0 || d.getMinutes() !== 0;
  if (!hasTime) return null;
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function isOverdue(iso) {
  if (!iso) return false;
  const d = new Date(iso);
  return !isNaN(d) && d.getTime() < Date.now();
}

/* ---------------- Render ---------------- */
function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function renderTaskItem(item) {
  const time = formatTime(item.dueDate);
  const overdue = !item.completed && isOverdue(item.dueDate);

  const note = item.description
    ? `<div class="task-note">${escapeHTML(item.description)}</div>`
    : "";

  const meta = time
    ? `<div class="task-meta ${overdue ? "overdue" : ""}">${clockIconSVG}<span>${time}${overdue ? " · overdue" : ""}</span></div>`
    : "";

  return `
    <div class="task-item ${item.completed ? "done" : ""}" data-id="${item.id}">
      <input type="checkbox" class="checkbox" ${item.completed ? "checked" : ""} aria-label="Mark complete" />
      <div class="task-body">
        <div class="task-text">${escapeHTML(item.title)}</div>
        ${note}
        ${meta}
      </div>
      <button class="delete-btn" aria-label="Delete task">${trashIconSVG}</button>
    </div>
  `;
}

function renderSection(day) {
  const count = day.tasks.length;
  const items = day.tasks.map(renderTaskItem).join("");
  return `
    <section class="task-section">
      <h2 class="section-title">${escapeHTML(formatSectionDate(day.date))}<span class="section-count">${count}</span></h2>
      <div class="task-list">${items}</div>
    </section>
  `;
}

function renderEmpty() {
  taskContainer.innerHTML = "";
  taskContainer.appendChild(emptyTemplate.content.cloneNode(true));
}

function render() {
  const hasTasks = task.some((d) => d.tasks && d.tasks.length);
  if (!hasTasks) {
    renderEmpty();
    return;
  }
  taskContainer.innerHTML = task
    .filter((d) => d.tasks && d.tasks.length)
    .map(renderSection)
    .join("");
}

/* ---------------- State helpers ---------------- */
function findTask(id) {
  for (const day of task) {
    const found = day.tasks.find((t) => String(t.id) === String(id));
    if (found) return { day, item: found };
  }
  return null;
}

function removeTaskLocal(id) {
  for (const day of task) {
    day.tasks = day.tasks.filter((t) => String(t.id) !== String(id));
  }
}

/* ---------------- Network ---------------- */
async function fetchTodo() {
  try {
    const res = await fetch(`${BASEURL}/getTodoByDate`);
    const data = await res.json();
    task = Array.isArray(data) ? data : [];
  } catch (err) {
    task = [];
  }
  render();
}

async function tryUpdate(id, patch) {
  try {
    await fetch(`${BASEURL}/updateTodo/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
  } catch (_) {}
}

async function tryDelete(id) {
  try {
    await fetch(`${BASEURL}/deleteTodo/${id}`, { method: "DELETE" });
  } catch (_) {}
}

/* ---------------- Interactions ---------------- */
taskContainer.addEventListener("change", (e) => {
  if (!e.target.classList.contains("checkbox")) return;
  const item = e.target.closest(".task-item");
  if (!item) return;
  const id = item.dataset.id;
  const completed = e.target.checked;

  item.classList.toggle("done", completed);
  const found = findTask(id);
  if (found) found.item.completed = completed;

  tryUpdate(id, { completed });
});

taskContainer.addEventListener("click", (e) => {
  const btn = e.target.closest(".delete-btn");
  if (!btn) return;
  const item = btn.closest(".task-item");
  if (!item) return;
  const id = item.dataset.id;

  item.classList.add("removing");
  item.addEventListener(
    "animationend",
    () => {
      removeTaskLocal(id);
      render();
    },
    { once: true }
  );

  tryDelete(id);
});

/* Date field label */
function updateDateLabel() {
  const v = dueDateInput.value;
  if (!v) {
    dateLabel.textContent = "Set due date";
    dateField.classList.remove("has-value");
    return;
  }
  const d = new Date(v);
  const today = startOfDay(new Date());
  const diff = Math.round((startOfDay(d) - today) / 86400000);

  let datePart;
  if (diff === 0) datePart = "Today";
  else if (diff === 1) datePart = "Tomorrow";
  else datePart = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

  const time = formatTime(d.toISOString());
  dateLabel.textContent = time ? `${datePart}, ${time}` : datePart;
  dateField.classList.add("has-value");
}

dueDateInput.addEventListener("change", updateDateLabel);
dueDateInput.addEventListener("input", updateDateLabel);

/* Add task */
function resetForm() {
  titleInput.value = "";
  desInput.value = "";
  dueDateInput.value = "";
  updateDateLabel();
  titleInput.focus();
}

function updateAddBtnState() {
  addBtn.disabled = !titleInput.value.trim();
}
titleInput.addEventListener("input", updateAddBtnState);

async function handleAdd() {
  const title = titleInput.value.trim();
  if (!title) return;

  const description = desInput.value.trim();
  const dueDateRaw = dueDateInput.value;
  const dueDate = dueDateRaw ? new Date(dueDateRaw).toISOString() : null;

  addBtn.disabled = true;

  try {
    await fetch(`${BASEURL}/addTodo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, category: "education", dueDate }),
    });
  } catch (_) {}

  resetForm();
  fetchTodo();
}

addBtn.addEventListener("click", handleAdd);

titleInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    handleAdd();
  }
});

/* Header scroll shadow */
window.addEventListener("scroll", () => {
  appHeader.classList.toggle("scrolled", window.scrollY > 4);
}, { passive: true });

/* Init */
updateAddBtnState();
updateDateLabel();
fetchTodo();
