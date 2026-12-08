// Main page logic: categories, tasks, filters.
// All data is read from and written to Supabase through api() from api.js.

let categories = [];
let editingTaskId = null; // null = creating a new task, number = editing

const $ = (id) => document.getElementById(id);

function showError(err) {
  console.error(err);
  $("error").textContent = err.message;
  $("error").hidden = false;
}

// ---------- Categories ----------

async function loadCategories() {
  // GET /categories?select=*
  categories = await api("GET", "categories?select=*&order=id");
  renderCategories();
}

function renderCategories() {
  $("categoryList").innerHTML = "";
  categories.forEach((c) => {
    const li = document.createElement("li");
    li.textContent = c.name;
    $("categoryList").appendChild(li);
  });

  // Fill the two <select> elements, keeping the current choice
  const formValue = $("taskCategory").value;
  const filterValue = $("filterCategory").value;
  $("taskCategory").innerHTML = "";
  $("filterCategory").innerHTML = '<option value="">All</option>';
  categories.forEach((c) => {
    $("taskCategory").add(new Option(c.name, c.id));
    $("filterCategory").add(new Option(c.name, c.id));
  });
  if (formValue) $("taskCategory").value = formValue;
  $("filterCategory").value = filterValue;
}

$("categoryForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("categoryName").value.trim();
  if (!name) return;
  try {
    // POST /categories
    await api("POST", "categories", { name });
    $("categoryName").value = "";
    await loadCategories();
  } catch (err) { showError(err); }
});

// ---------- Tasks ----------

function buildTaskQuery() {
  // GET /tasks?select=*,categories(name)  (+ optional filters)
  let query = "tasks?select=*,categories(name)&order=id";
  const categoryId = $("filterCategory").value;
  const completed = $("filterStatus").value;
  if (categoryId) query += `&category_id=eq.${categoryId}`; // e.g. /tasks?category_id=eq.1
  if (completed) query += `&completed=eq.${completed}`;    // e.g. /tasks?completed=eq.false
  return query;
}

async function loadTasks() {
  const tasks = await api("GET", buildTaskQuery());
  renderTasks(tasks);
}

function renderTasks(tasks) {
  const list = $("taskList");
  list.innerHTML = "";
  $("emptyMessage").hidden = tasks.length > 0;

  tasks.forEach((task) => {
    const li = document.createElement("li");
    if (task.completed) li.classList.add("done");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.title = "Mark as completed / incomplete";
    checkbox.addEventListener("change", () => updateTask(task.id, { completed: checkbox.checked }));

    const text = document.createElement("div");
    text.className = "text";
    const title = document.createElement("strong");
    title.textContent = task.title;
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = task.categories ? task.categories.name : "No category";
    const desc = document.createElement("small");
    desc.textContent = task.description || "";
    text.append(title, badge, desc);

    // Quick category change directly in the list
    const categorySelect = document.createElement("select");
    categorySelect.title = "Change category";
    categories.forEach((c) => categorySelect.add(new Option(c.name, c.id)));
    categorySelect.value = task.category_id ?? "";
    categorySelect.addEventListener("change", () =>
      updateTask(task.id, { category_id: Number(categorySelect.value) }));

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.className = "secondary";
    editBtn.addEventListener("click", () => startEdit(task));

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.className = "danger";
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    li.append(checkbox, text, categorySelect, editBtn, deleteBtn);
    list.appendChild(li);
  });
}

async function updateTask(id, changes) {
  try {
    // PATCH /tasks?id=eq.<id>
    await api("PATCH", `tasks?id=eq.${id}`, changes);
    await loadTasks();
  } catch (err) { showError(err); }
}

async function deleteTask(id) {
  if (!confirm("Delete this task?")) return;
  try {
    // DELETE /tasks?id=eq.<id>
    await api("DELETE", `tasks?id=eq.${id}`);
    await loadTasks();
  } catch (err) { showError(err); }
}

function startEdit(task) {
  editingTaskId = task.id;
  $("taskTitle").value = task.title;
  $("taskDescription").value = task.description || "";
  $("taskCategory").value = task.category_id;
  $("taskFormTitle").textContent = `Edit task #${task.id}`;
  $("taskSubmit").textContent = "Save changes";
  $("cancelEdit").hidden = false;
  $("taskTitle").focus();
}

function resetForm() {
  editingTaskId = null;
  $("taskForm").reset();
  $("taskFormTitle").textContent = "New task";
  $("taskSubmit").textContent = "Add task";
  $("cancelEdit").hidden = true;
}

$("cancelEdit").addEventListener("click", resetForm);

$("taskForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = {
    title: $("taskTitle").value.trim(),
    description: $("taskDescription").value.trim() || null,
    category_id: Number($("taskCategory").value),
  };
  if (!data.title) return;
  try {
    if (editingTaskId === null) {
      await api("POST", "tasks", data);                         // create
    } else {
      await api("PATCH", `tasks?id=eq.${editingTaskId}`, data); // edit, including category
    }
    resetForm();
    await loadTasks();
  } catch (err) { showError(err); }
});

$("filterCategory").addEventListener("change", () => loadTasks().catch(showError));
$("filterStatus").addEventListener("change", () => loadTasks().catch(showError));

// ---------- REST request log ----------

document.addEventListener("api-log", () => {
  $("requestLog").innerHTML = apiLog.map((l) => `<li><code>${l}</code></li>`).join("");
});

// ---------- Start ----------

(async () => {
  try {
    await loadCategories();
    await loadTasks();
  } catch (err) { showError(err); }
})();
