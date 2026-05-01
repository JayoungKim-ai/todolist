/**
 * TodayFlow — 오늘 할 일을 정리하는 미니멀 Todo 앱
 * 전역 상태: todos 배열, currentFilter
 */

const STORAGE_KEY = "todayflow_todos";

/**
 * 할 일 하나의 형태입니다 (category·priority는 빈 문자열이면 목록에 '없음' 표시).
 * dueDate는 YYYY-MM-DD 또는 null.
 * @typedef {{ id: number, title: string, category: string, priority: string, isToday: boolean, completed: boolean, createdAt: string, completedAt: string | null, dueDate: string | null }} TodoItem
 */

/** @type {TodoItem[]} */
let todos = [];

/** @type {'today'|'all'|'completed'} */
let currentFilter = "today";

// --- DOM 참조 (초기화 시 한 번만 할당) ---
let elTodayDate;
let elSummaryTotal;
let elSummaryDone;
let elSummaryPercent;
let elProgressFill;
let elProgressTrack;
let elTodoInput;
let elCategorySelect;
let elPrioritySelect;
let elIsTodayCheckbox;
let elDueDateInput;
let elAddBtn;
let elTodoList;
let elEmptyMessage;
let elTabButtons;
/** @type {HTMLElement | null} */
let elEditModal;
let elEditTitle;
let elEditDue;
let elEditCategory;
let elEditPriority;
/** 현재 수정 중인 할 일 id, 모달이 닫히면 null */
let editingTodoId = null;

/**
 * localStorage에서 할 일 목록을 불러와 전역 todos에 반영합니다.
 */
function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      todos = [];
      return;
    }
    const parsed = JSON.parse(raw);
    const arr = Array.isArray(parsed) ? parsed : [];
    todos = arr
      .filter((entry) => entry && typeof entry === "object")
      .map(normalizeStoredTodo);
  } catch {
    todos = [];
  }
}

/** YYYY-MM-DD 형태인지 검사합니다. */
function isIsoDateOnly(s) {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

/**
 * 저장소에서 불러온 객체를 현재 TodoItem 형태로 맞춥니다(기존 데이터에 마감기한이 없을 수 있음).
 * @param {object} raw
 * @returns {TodoItem}
 */
function normalizeStoredTodo(raw) {
  const due = isIsoDateOnly(raw.dueDate) ? raw.dueDate : null;
  const category = typeof raw.category === "string" ? raw.category : "";
  const priority = typeof raw.priority === "string" ? raw.priority : "";
  return /** @type {TodoItem} */ ({
    ...raw,
    dueDate: due,
    category,
    priority,
  });
}

/** 오늘 날짜를 로컬 기준 YYYY-MM-DD로 반환합니다. */
function getTodayLocalISO() {
  const n = new Date();
  const y = n.getFullYear();
  const m = String(n.getMonth() + 1).padStart(2, "0");
  const d = String(n.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + d;
}

/**
 * 마감기한 문자열을 한국어 날짜로 보기 좋게 표시합니다.
 * @param {string} yyyyMmDd YYYY-MM-DD
 */
function formatDueDateKo(yyyyMmDd) {
  const parts = yyyyMmDd.split("-").map(Number);
  if (parts.length !== 3) return yyyyMmDd;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  /* dateStyle과 weekday는 같은 포맷터에서 함께 쓸 수 없어 필드를 개별 지정합니다. */
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
    weekday: "short",
  }).format(dt);
}

/**
 * 미완료이고 로컬 기준 마감일이 오늘 이전인지 여부입니다.
 * @param {TodoItem} todo
 */
function isTodoOverdue(todo) {
  if (!todo.completed && todo.dueDate && todo.dueDate < getTodayLocalISO()) return true;
  return false;
}

/**
 * 전역 todos를 localStorage에 JSON으로 저장합니다.
 */
function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

/**
 * 입력 폼 값으로 새 할 일을 추가합니다. 빈 제목은 추가하지 않습니다.
 */
function addTodo() {
  const title = elTodoInput.value.trim();
  if (!title) return;

  const newTodo = {
    id: Date.now(),
    title,
    category: elCategorySelect.value,
    priority: elPrioritySelect.value,
    isToday: elIsTodayCheckbox.checked,
    completed: false,
    createdAt: new Date().toISOString(),
    completedAt: null,
    dueDate:
      elDueDateInput.value && isIsoDateOnly(elDueDateInput.value)
        ? elDueDateInput.value
        : null,
  };

  todos.push(newTodo);
  elTodoInput.value = "";
  elCategorySelect.selectedIndex = 0;
  elPrioritySelect.value = "보통";
  elIsTodayCheckbox.checked = true;
  elDueDateInput.value = "";

  saveTodos();
  renderTodos();
  updateSummary();
}

/**
 * 완료 여부를 토글하고 completedAt을 갱신합니다.
 * @param {number} id
 */
function toggleTodo(id) {
  const item = todos.find((t) => t.id === id);
  if (!item) return;

  item.completed = !item.completed;
  item.completedAt = item.completed ? new Date().toISOString() : null;

  saveTodos();
  renderTodos();
  updateSummary();
}

/**
 * id에 해당하는 할 일을 목록에서 삭제합니다.
 * @param {number} id
 */
function deleteTodo(id) {
  todos = todos.filter((t) => t.id !== id);
  saveTodos();
  renderTodos();
  updateSummary();
}

/**
 * 수정 모달을 열고 해당 할 일 값을 채웁니다.
 * @param {number} id
 */
function openEditModal(id) {
  const item = todos.find((t) => t.id === id);
  if (!item || !elEditModal) return;

  editingTodoId = id;
  elEditTitle.value = item.title;
  elEditDue.value = item.dueDate != null ? item.dueDate : "";
  elEditCategory.value = item.category || "";
  elEditPriority.value = item.priority || "";

  elEditModal.hidden = false;
  elEditTitle.focus();
}

/**
 * 수정 모달을 닫습니다(저장하지 않음).
 */
function closeEditModal() {
  if (elEditModal) elEditModal.hidden = true;
  editingTodoId = null;
}

/**
 * 모달에서 입력한 값으로 할 일을 갱신합니다. 제목은 비울 수 없습니다.
 */
function saveEditModal() {
  if (editingTodoId === null || !elEditTitle) return;

  const item = todos.find((t) => t.id === editingTodoId);
  if (!item) {
    closeEditModal();
    return;
  }

  const title = elEditTitle.value.trim();
  if (!title) {
    window.alert(
      "할 일 내용은 비울 수 없습니다. 항목을 없애려면 목록의 삭제 버튼을 사용하세요."
    );
    return;
  }

  const dueVal = elEditDue.value.trim();
  if (dueVal === "") {
    item.dueDate = null;
  } else if (!isIsoDateOnly(dueVal)) {
    window.alert("마감기한이 올바르지 않습니다. 날짜를 비우거나 달력에서 다시 선택하세요.");
    return;
  } else {
    item.dueDate = dueVal;
  }

  item.title = title;
  item.category = elEditCategory.value;
  item.priority = elEditPriority.value;

  saveTodos();
  renderTodos();
  closeEditModal();
}

/**
 * 수정 버튼에서 호출: 모달을 엽니다.
 * @param {number} id
 */
function editTodo(id) {
  openEditModal(id);
}

/**
 * 현재 필터에 맞는 할 일 배열을 반환합니다.
 * @returns {typeof todos}
 */
function getFilteredTodos() {
  if (currentFilter === "today") {
    return todos.filter((t) => t.isToday);
  }
  if (currentFilter === "completed") {
    return todos.filter((t) => t.completed);
  }
  return todos;
}

/**
 * 필터 탭을 변경하고 목록을 다시 그립니다.
 * @param {'today'|'all'|'completed'} filter
 */
function setFilter(filter) {
  currentFilter = filter;

  elTabButtons.forEach((btn) => {
    const isActive = btn.dataset.filter === filter;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
  });

  renderTodos();
}

/**
 * 중요도 값에 맞는 배지 CSS 클래스 접미사를 반환합니다.
 * @param {string} priority
 */
function priorityClassSuffix(priority) {
  if (priority === "높음") return "high";
  if (priority === "낮음") return "low";
  if (priority === "보통") return "mid";
  return "mid";
}

/**
 * 필터된 목록을 DOM에 렌더링합니다. 빈 목록이면 안내 문구를 표시합니다.
 */
function renderTodos() {
  const list = getFilteredTodos();
  elTodoList.innerHTML = "";

  if (list.length === 0) {
    elEmptyMessage.hidden = false;
    if (currentFilter === "today") {
      elEmptyMessage.textContent =
        "오늘 할 일이 아직 없어요. 아래에서 추가하거나 '오늘 할 일로 표시'를 켜보세요.";
    } else if (currentFilter === "all") {
      elEmptyMessage.textContent = "등록된 할 일이 없습니다. 새 할 일을 추가해보세요.";
    } else {
      elEmptyMessage.textContent = "완료한 일이 아직 없어요.";
    }
    return;
  }

  elEmptyMessage.hidden = true;

  list.forEach((todo) => {
    const li = document.createElement("li");
    let itemClass = "todo-item";
    if (todo.completed) itemClass += " is-done";
    if (isTodoOverdue(todo)) itemClass += " is-overdue";
    if (todo.priority === "높음") itemClass += " is-priority-high";
    li.className = itemClass;
    li.dataset.id = String(todo.id);
    if (todo.priority === "높음") li.setAttribute("data-prio-high", "true");
    else li.removeAttribute("data-prio-high");

    const check = document.createElement("input");
    check.type = "checkbox";
    check.className = "todo-check";
    check.checked = todo.completed;
    check.dataset.action = "toggle";
    check.setAttribute("aria-label", "완료 표시");

    const body = document.createElement("div");
    body.className = "todo-body";

    const titleEl = document.createElement("p");
    titleEl.className = "todo-title";
    titleEl.textContent = todo.title;

    const badges = document.createElement("div");
    badges.className = "todo-badges";

    const catBadge = document.createElement("span");
    catBadge.className =
      "badge " + (todo.category ? "badge-category" : "badge-optional-empty");
    catBadge.textContent = todo.category || "없음";

    const priBadge = document.createElement("span");
    if (todo.priority) {
      priBadge.className =
        "badge badge-priority-" + priorityClassSuffix(todo.priority);
      priBadge.textContent = todo.priority;
    } else {
      priBadge.className = "badge badge-optional-empty";
      priBadge.textContent = "없음";
    }

    badges.append(catBadge, priBadge);

    if (todo.dueDate) {
      const dueEl = document.createElement("p");
      dueEl.className = "todo-due";
      const label = document.createElement("span");
      label.className = "todo-due-label";
      label.textContent = "마감 ";
      const dateText = document.createElement("time");
      dateText.className = "todo-due-date";
      dateText.setAttribute("datetime", todo.dueDate);
      dateText.textContent = formatDueDateKo(todo.dueDate);
      dueEl.append(label, dateText);
      body.append(titleEl, dueEl, badges);
    } else {
      body.append(titleEl, badges);
    }

    const actions = document.createElement("div");
    actions.className = "todo-actions";

    const btnEdit = document.createElement("button");
    btnEdit.type = "button";
    btnEdit.className = "btn-icon";
    btnEdit.dataset.action = "edit";
    btnEdit.textContent = "수정";

    const btnDel = document.createElement("button");
    btnDel.type = "button";
    btnDel.className = "btn-icon btn-delete";
    btnDel.dataset.action = "delete";
    btnDel.textContent = "삭제";

    actions.append(btnEdit, btnDel);
    li.append(check, body, actions);
    elTodoList.appendChild(li);
  });
}

/**
 * 오늘 할 일(isToday) 기준으로 요약 숫자와 진행률 바를 갱신합니다.
 */
function updateSummary() {
  const todayTodos = todos.filter((t) => t.isToday);
  const total = todayTodos.length;
  const done = todayTodos.filter((t) => t.completed).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  elSummaryTotal.textContent = String(total);
  elSummaryDone.textContent = String(done);
  elSummaryPercent.textContent = percent + "%";
  elProgressFill.style.width = percent + "%";

  if (elProgressTrack) {
    elProgressTrack.setAttribute("aria-valuenow", String(percent));
  }
}

/**
 * 헤더에 오늘 날짜를 한국어 형식으로 표시합니다.
 */
function setTodayDate() {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "full",
  });
  elTodayDate.textContent = formatter.format(now);
  try {
    elTodayDate.dateTime = now.toISOString().slice(0, 10);
  } catch {
    /* time 요소 미지원 환경 무시 */
  }
}

/**
 * 목록 영역 클릭/체크 이벤트 위임 처리
 * @param {Event} e
 */
function onListInteraction(e) {
  const target = /** @type {HTMLElement} */ (e.target);
  const item = target.closest(".todo-item");
  if (!item) return;

  const id = Number(item.dataset.id);
  if (Number.isNaN(id)) return;

  if (target.dataset.action === "delete") {
    deleteTodo(id);
    return;
  }
  if (target.dataset.action === "edit") {
    editTodo(id);
    return;
  }
}

/**
 * 체크박스 변경 시 화면의 체크 상태와 completed를 맞춥니다.
 * @param {Event} e
 */
function onListChange(e) {
  const target = /** @type {HTMLInputElement} */ (e.target);
  if (!target.classList.contains("todo-check")) return;

  const item = target.closest(".todo-item");
  if (!item) return;

  const id = Number(item.dataset.id);
  if (Number.isNaN(id)) return;

  const todo = todos.find((t) => t.id === id);
  if (!todo) return;

  /* 체크박스에 이미 반영된 상태와 데이터가 다를 때만 토글해 동기화합니다. */
  if (todo.completed !== target.checked) {
    toggleTodo(id);
  }
}

/**
 * 탭 클릭 시 필터 변경
 * @param {Event} e
 */
function onTabClick(e) {
  const btn = /** @type {HTMLElement} */ (e.target).closest(".tab-btn");
  if (!btn || !btn.dataset.filter) return;
  setFilter(/** @type {'today'|'all'|'completed'} */ (btn.dataset.filter));
}

/** Esc 키로 수정 모달 닫기 */
function onDocumentKeydown(e) {
  if (e.key !== "Escape" || !elEditModal || elEditModal.hidden) return;
  closeEditModal();
}

/**
 * DOM이 준비되면 참조를 잡고 초기 렌더를 수행합니다.
 */
function init() {
  elTodayDate = document.getElementById("today-date");
  elSummaryTotal = document.getElementById("summary-today-total");
  elSummaryDone = document.getElementById("summary-today-done");
  elSummaryPercent = document.getElementById("summary-percent");
  elProgressFill = document.getElementById("progress-fill");
  elProgressTrack = document.querySelector(".progress-track");
  elTodoInput = document.getElementById("todo-input");
  elCategorySelect = document.getElementById("category-select");
  elPrioritySelect = document.getElementById("priority-select");
  elIsTodayCheckbox = document.getElementById("is-today-checkbox");
  elDueDateInput = document.getElementById("due-date-input");
  elAddBtn = document.getElementById("add-btn");
  elTodoList = document.getElementById("todo-list");
  elEmptyMessage = document.getElementById("empty-message");
  elTabButtons = document.querySelectorAll(".tab-btn");

  elEditModal = document.getElementById("edit-modal");
  elEditTitle = document.getElementById("edit-title");
  elEditDue = document.getElementById("edit-due");
  elEditCategory = document.getElementById("edit-category");
  elEditPriority = document.getElementById("edit-priority");
  const elEditBackdrop = document.querySelector("#edit-modal .modal-backdrop");
  const elEditCancel = document.getElementById("edit-cancel-btn");
  const elEditSave = document.getElementById("edit-save-btn");
  const elEditClearDue = document.getElementById("edit-clear-due");

  loadTodos();
  setTodayDate();

  currentFilter = "today";
  elTabButtons.forEach((btn) => {
    const isActive = btn.dataset.filter === "today";
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
  });

  renderTodos();
  updateSummary();

  elAddBtn.addEventListener("click", addTodo);

  elTodoInput.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    e.preventDefault();
    addTodo();
  });

  document.querySelector(".filter-tabs").addEventListener("click", onTabClick);

  elTodoList.addEventListener("click", onListInteraction);
  elTodoList.addEventListener("change", onListChange);

  if (elEditBackdrop) {
    elEditBackdrop.addEventListener("click", closeEditModal);
  }
  if (elEditCancel) elEditCancel.addEventListener("click", closeEditModal);
  if (elEditSave) elEditSave.addEventListener("click", saveEditModal);
  if (elEditClearDue) {
    elEditClearDue.addEventListener("click", () => {
      if (elEditDue) elEditDue.value = "";
    });
  }
  document.addEventListener("keydown", onDocumentKeydown);
}

document.addEventListener("DOMContentLoaded", init);
