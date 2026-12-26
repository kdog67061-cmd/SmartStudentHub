"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const STORAGE_KEYS = {
  theme: "smartstudent-theme",
  tasks: "smartstudent-tasks",
  expenses: "smartstudent-expenses"
};
let toastTimeout;

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("is-visible"), 3200);
}

function setResult(element, message, kind = "") {
  element.textContent = message;
  element.classList.remove("is-error", "is-success");
  if (kind) element.classList.add(`is-${kind}`);
}

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? fallback : JSON.parse(stored);
  } catch (error) {
    showToast(`Could not read saved data: ${error.message}`);
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    showToast(`Could not save your data: ${error.message}`);
    return false;
  }
}

function initTheme() {
  const isLight = readStorage(STORAGE_KEYS.theme, "dark") === "light";
  document.body.classList.toggle("light-mode", isLight);
  updateThemeButton(isLight);

  $("#theme-toggle").addEventListener("click", () => {
    const nextIsLight = !document.body.classList.contains("light-mode");
    document.body.classList.toggle("light-mode", nextIsLight);
    updateThemeButton(nextIsLight);
    writeStorage(STORAGE_KEYS.theme, nextIsLight ? "light" : "dark");
  });
}

function updateThemeButton(isLight) {
  $("#theme-toggle").setAttribute("aria-label", `Switch to ${isLight ? "dark" : "light"} mode`);
  $(".theme-label").textContent = `${isLight ? "Dark" : "Light"} mode`;
  $(".theme-icon").textContent = isLight ? "☾" : "☼";
}

function initNavigation() {
  const menuButton = $("#menu-toggle");
  const nav = $("#primary-nav");
  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Open navigation menu" : "Close navigation menu");
    nav.classList.toggle("is-open", !isOpen);
  });
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      nav.classList.remove("is-open");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Open navigation menu");
    }
  });
}

function initPercentageCalculator() {
  $("#percentage-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const rate = Number($("#percentage-rate").value);
    const number = Number($("#percentage-number").value);
    const result = $("#percentage-result");
    if (!Number.isFinite(rate) || !Number.isFinite(number) || rate < 0 || number < 0) {
      setResult(result, "Enter valid non-negative numbers.", "error");
      return;
    }
    const answer = rate / 100 * number;
    setResult(result, `${rate}% of ${number} is ${Number(answer.toFixed(8))}.`, "success");
  });
}

function initCgpaCalculator() {
  const subjectList = $("#subject-list");
  const result = $("#cgpa-result");

  $("#add-subject").addEventListener("click", () => {
    const row = document.createElement("div");
    row.className = "subject-row";
    const index = $$(".subject-row", subjectList).length + 1;
    row.innerHTML = `<label>Subject ${index} grade point<input class="subject-grade" type="number" min="0" max="10" step="any" placeholder="e.g. 8.5" required></label><label>Credits<input class="subject-credit" type="number" min="0.01" step="any" placeholder="e.g. 4" required></label>`;
    subjectList.append(row);
    $(".subject-grade", row).focus();
  });

  $("#cgpa-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const rows = $$(".subject-row", subjectList);
    let weightedTotal = 0;
    let creditTotal = 0;
    for (const row of rows) {
      const gradeInput = $(".subject-grade", row);
      const creditInput = $(".subject-credit", row);
      const grade = Number(gradeInput.value);
      const credits = Number(creditInput.value);
      if (!gradeInput.value || !creditInput.value || !Number.isFinite(grade) || grade < 0 || grade > 10 || !Number.isFinite(credits) || credits <= 0) {
        setResult(result, "Enter grade points from 0 to 10 and positive credit values for every subject.", "error");
        return;
      }
      weightedTotal += grade * credits;
      creditTotal += credits;
    }
    if (!creditTotal) {
      setResult(result, "Add at least one subject with valid credits.", "error");
      return;
    }
    setResult(result, `Your credit-weighted CGPA is ${(weightedTotal / creditTotal).toFixed(2)} / 10.`, "success");
  });
}

function initAttendanceCalculator() {
  $("#attendance-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const attended = Number($("#classes-attended").value);
    const held = Number($("#classes-held").value);
    const target = Number($("#attendance-target").value);
    const result = $("#attendance-result");
    if (!Number.isInteger(attended) || !Number.isInteger(held) || attended < 0 || held < 1 || attended > held || !Number.isFinite(target) || target <= 0 || target > 100) {
      setResult(result, "Enter whole class counts (attended cannot exceed held) and a target above 0% up to 100%.", "error");
      return;
    }
    const currentRate = attended / held * 100;
    if (currentRate >= target) {
      const missable = Math.max(0, Math.floor(attended / (target / 100) - held + 1e-10));
      const classText = missable === 1 ? "class" : "classes";
      setResult(result, `You're at ${currentRate.toFixed(1)}%. You can miss ${missable} more ${classText} and stay at or above ${target}%.`, "success");
      return;
    }
    if (target === 100) {
      setResult(result, `You're at ${currentRate.toFixed(1)}%. To reach 100%, attend every future class; missed classes cannot be made up in this calculation.`, "error");
      return;
    }
    const needed = Math.ceil((target / 100 * held - attended) / (1 - target / 100));
    setResult(result, `You're at ${currentRate.toFixed(1)}%. Attend the next ${needed} classes in a row to reach ${target}%.`, "success");
  });
}

function initAgeCalculator() {
  const birthInput = $("#birth-date");
  const today = new Date();
  birthInput.max = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  $("#age-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const result = $("#age-result");
    if (!birthInput.value) {
      setResult(result, "Choose your date of birth first.", "error");
      return;
    }
    const [year, month, day] = birthInput.value.split("-").map(Number);
    const birth = new Date(year, month - 1, day);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    if (Number.isNaN(birth.getTime()) || birth > now || birth.getFullYear() !== year || birth.getMonth() !== month - 1 || birth.getDate() !== day) {
      setResult(result, "Enter a real date that is not in the future.", "error");
      return;
    }

    let years = now.getFullYear() - year;
    let months = now.getMonth() - (month - 1);
    let days = now.getDate() - day;
    if (days < 0) {
      months -= 1;
      const previousMonthDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
      days += previousMonthDays;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    setResult(result, `You are ${years} years, ${months} months, and ${days} days old.`, "success");
  });
}

function initStudyTimer() {
  const focusInput = $("#focus-minutes");
  const breakInput = $("#break-minutes");
  const display = $("#timer-display");
  const status = $("#timer-status");
  const startButton = $("#timer-start");
  let intervalId = null;
  let endAt = 0;
  let remainingSeconds = Number(focusInput.value) * 60;
  let phase = "focus";
  let completedFocusSessions = 0;

  function getDuration(which) {
    const input = which === "focus" ? focusInput : breakInput;
    const max = which === "focus" ? 180 : 60;
    const value = Number(input.value);
    if (!Number.isInteger(value) || value < 1 || value > max) {
      input.setCustomValidity(`Enter a whole number from 1 to ${max}.`);
      input.reportValidity();
      input.setCustomValidity("");
      return null;
    }
    return value * 60;
  }

  function renderTimer() {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;
    display.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    document.title = intervalId ? `${display.textContent} · SmartStudent Hub` : "SmartStudent Hub — tools for your next big thing";
  }

  function stopTimer() {
    window.clearInterval(intervalId);
    intervalId = null;
    startButton.textContent = remainingSeconds === 0 ? "Start next" : "Resume";
    renderTimer();
  }

  function tick() {
    remainingSeconds = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    if (remainingSeconds === 0) {
      if (phase === "focus") {
        completedFocusSessions += 1;
        phase = "break";
        remainingSeconds = getDuration("break") || 5 * 60;
        status.textContent = "Focus session complete. Take a short break.";
        showToast("Focus session complete — time for a break.");
      } else {
        phase = "focus";
        remainingSeconds = getDuration("focus") || 25 * 60;
        status.textContent = `Break complete. Focus session ${completedFocusSessions + 1} is ready.`;
        showToast("Break complete — you're ready to focus again.");
      }
      endAt = Date.now() + remainingSeconds * 1000;
    }
    renderTimer();
  }

  startButton.addEventListener("click", () => {
    if (intervalId) {
      window.clearInterval(intervalId);
      intervalId = null;
      remainingSeconds = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      status.textContent = "Paused. Pick up when you're ready.";
      startButton.textContent = "Resume";
      renderTimer();
      return;
    }
    if (remainingSeconds === 0) {
      const duration = getDuration(phase);
      if (duration === null) return;
      remainingSeconds = duration;
    }
    endAt = Date.now() + remainingSeconds * 1000;
    status.textContent = phase === "focus" ? "Focus time. You can do this." : "Take a breath. Your break is underway.";
    startButton.textContent = "Pause";
    intervalId = window.setInterval(tick, 250);
    renderTimer();
  });

  $("#timer-reset").addEventListener("click", () => {
    window.clearInterval(intervalId);
    intervalId = null;
    phase = "focus";
    completedFocusSessions = 0;
    const duration = getDuration("focus");
    remainingSeconds = duration === null ? 25 * 60 : duration;
    startButton.textContent = "Start focus";
    status.textContent = "Ready for a focus session?";
    renderTimer();
  });

  [focusInput, breakInput].forEach((input) => {
    input.addEventListener("change", () => {
      if (!intervalId && phase === "focus") {
        const duration = getDuration("focus");
        if (duration !== null) {
          remainingSeconds = duration;
          renderTimer();
        }
      }
    });
  });
  renderTimer();
}

function normalizeTasks(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((task) => task && typeof task.id === "string" && typeof task.text === "string" && typeof task.done === "boolean");
}

function initTodoList() {
  let tasks = normalizeTasks(readStorage(STORAGE_KEYS.tasks, []));
  const list = $("#todo-list");
  const count = $("#todo-count");
  const message = $("#todo-message");

  function saveAndRender() {
    writeStorage(STORAGE_KEYS.tasks, tasks);
    render();
  }

  function render() {
    list.replaceChildren();
    const remaining = tasks.filter((task) => !task.done).length;
    count.textContent = tasks.length ? `${remaining} ${remaining === 1 ? "task" : "tasks"} left` : "No tasks yet";
    if (!tasks.length) {
      const empty = document.createElement("li");
      empty.className = "empty-list";
      empty.textContent = "Your list is clear. Add a task to get started.";
      list.append(empty);
      return;
    }

    tasks.forEach((task) => {
      const item = document.createElement("li");
      item.className = `todo-item${task.done ? " is-complete" : ""}`;
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = task.done;
      checkbox.setAttribute("aria-label", `Mark "${task.text}" ${task.done ? "not done" : "done"}`);
      checkbox.addEventListener("change", () => {
        task.done = checkbox.checked;
        saveAndRender();
      });
      const text = document.createElement("span");
      text.textContent = task.text;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove-button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Delete task: ${task.text}`);
      remove.addEventListener("click", () => {
        tasks = tasks.filter((entry) => entry.id !== task.id);
        saveAndRender();
      });
      item.append(checkbox, text, remove);
      list.append(item);
    });
  }

  $("#todo-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#todo-input");
    const text = input.value.trim();
    if (!text) {
      setResult(message, "Type a task before adding it.", "error");
      input.focus();
      return;
    }
    tasks.unshift({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, text, done: false });
    saveAndRender();
    input.value = "";
    setResult(message, "Task added.", "success");
    input.focus();
  });

  $("#clear-completed").addEventListener("click", () => {
    const oldLength = tasks.length;
    tasks = tasks.filter((task) => !task.done);
    if (tasks.length === oldLength) {
      setResult(message, "There are no completed tasks to clear.");
      return;
    }
    saveAndRender();
    setResult(message, "Completed tasks cleared.", "success");
  });
  render();
}

function normalizeExpenses(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((expense) => expense && typeof expense.id === "string" && typeof expense.description === "string" && Number.isFinite(expense.amount) && expense.amount > 0 && ["INR", "USD", "EUR", "GBP"].includes(expense.currency) && /^\d{4}-\d{2}-\d{2}$/.test(expense.date));
}

function initExpenseTracker() {
  let expenses = normalizeExpenses(readStorage(STORAGE_KEYS.expenses, []));
  const list = $("#expense-list");
  const total = $("#expense-total");
  const message = $("#expense-message");
  const dateInput = $("#expense-date");
  const today = new Date();
  dateInput.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  function formatMoney(amount, currency) {
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
    } catch (error) {
      showToast(`Could not format the selected currency: ${error.message}`);
      return `${currency} ${amount.toFixed(2)}`;
    }
  }

  function saveAndRender() {
    writeStorage(STORAGE_KEYS.expenses, expenses);
    render();
  }

  function render() {
    list.replaceChildren();
    const currency = $("#expense-currency").value;
    const sum = expenses.filter((expense) => expense.currency === currency).reduce((amount, expense) => amount + expense.amount, 0);
    $(".expense-summary > span").textContent = `Total in ${currency}`;
    total.textContent = formatMoney(sum, currency);
    if (!expenses.length) {
      const empty = document.createElement("li");
      empty.className = "empty-list";
      empty.textContent = "No expenses saved yet.";
      list.append(empty);
      return;
    }

    expenses.slice().sort((a, b) => b.date.localeCompare(a.date)).forEach((expense) => {
      const item = document.createElement("li");
      item.className = "expense-item";
      const info = document.createElement("div");
      info.className = "expense-info";
      const description = document.createElement("strong");
      description.textContent = expense.description;
      const date = document.createElement("small");
      date.textContent = new Date(`${expense.date}T00:00:00`).toLocaleDateString();
      info.append(description, date);
      const right = document.createElement("div");
      right.className = "expense-right";
      const amount = document.createElement("span");
      amount.className = "expense-amount";
      amount.textContent = formatMoney(expense.amount, expense.currency);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove-button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Delete expense: ${expense.description}`);
      remove.addEventListener("click", () => {
        expenses = expenses.filter((entry) => entry.id !== expense.id);
        saveAndRender();
      });
      right.append(amount, remove);
      item.append(info, right);
      list.append(item);
    });
  }

  $("#expense-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const description = $("#expense-description").value.trim();
    const amount = Number($("#expense-amount").value);
    const currency = $("#expense-currency").value;
    const date = dateInput.value;
    if (!description || !Number.isFinite(amount) || amount <= 0 || !date || Number.isNaN(new Date(`${date}T00:00:00`).getTime())) {
      setResult(message, "Enter a description, a positive amount, and a valid date.", "error");
      return;
    }
    expenses.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, description, amount, currency, date });
    saveAndRender();
    $("#expense-description").value = "";
    $("#expense-amount").value = "";
    setResult(message, "Expense saved on this device.", "success");
  });

  $("#expense-currency").addEventListener("change", render);
  render();
}

function initPageDetails() {
  $("#current-year").textContent = new Date().getFullYear();
}

function initBackendStatus() {
  const status = $(".live-dot");
  status.setAttribute("aria-label", "Checking backend");
  status.title = "Checking backend";

  fetch("/api/health")
    .then((response) => {
      if (!response.ok) throw new Error(`Backend returned HTTP ${response.status}`);
      return response.json();
    })
    .then((health) => {
      if (health.status !== "ok" || health.database !== "connected") {
        throw new Error("Backend health check did not succeed.");
      }
      status.setAttribute("aria-label", "Backend connected");
      status.title = "Backend connected";
    })
    .catch(() => {
      status.setAttribute("aria-label", "Backend unavailable");
      status.title = "Backend unavailable. Start the local server to connect.";
    });
}

initTheme();
initNavigation();
initPercentageCalculator();
initCgpaCalculator();
initAttendanceCalculator();
initAgeCalculator();
initStudyTimer();
initTodoList();
initExpenseTracker();
initPageDetails();
initBackendStatus();
