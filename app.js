(function () {
  const storageKey = "dayfit-planner-state-v1";
  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);

  const defaultState = {
    date: todayKey,
    settings: {
      wakeTime: "06:30",
      workStart: "09:00",
      energy: 4
    },
    routine: [
      { id: uid(), name: "Hydrate", minutes: 5, done: false },
      { id: uid(), name: "Mobility", minutes: 12, done: false },
      { id: uid(), name: "Journal priorities", minutes: 8, done: false },
      { id: uid(), name: "Breakfast", minutes: 20, done: false }
    ],
    workout: [
      { id: uid(), name: "Warm-up walk", sets: 1, reps: 1, minutes: 10, done: false },
      { id: uid(), name: "Push-ups", sets: 3, reps: 12, minutes: 10, done: false },
      { id: uid(), name: "Squats", sets: 3, reps: 15, minutes: 12, done: false }
    ],
    tasks: [
      { id: uid(), name: "Deep work block", minutes: 90, priority: "high", done: false },
      { id: uid(), name: "Admin and messages", minutes: 30, priority: "medium", done: false },
      { id: uid(), name: "Plan tomorrow", minutes: 20, priority: "low", done: false }
    ]
  };

  let state = loadState();
  let installPrompt = null;

  const els = {
    todayLabel: document.getElementById("todayLabel"),
    dailyFocus: document.getElementById("dailyFocus"),
    wakeTime: document.getElementById("wakeTime"),
    workStart: document.getElementById("workStart"),
    energy: document.getElementById("energy"),
    energyText: document.getElementById("energyText"),
    routineScore: document.getElementById("routineScore"),
    workoutMinutes: document.getElementById("workoutMinutes"),
    plannedMinutes: document.getElementById("plannedMinutes"),
    routineRing: document.getElementById("routineRing"),
    workoutRing: document.getElementById("workoutRing"),
    routineRingText: document.getElementById("routineRingText"),
    workoutRingText: document.getElementById("workoutRingText"),
    coachNote: document.getElementById("coachNote"),
    nextBlocks: document.getElementById("nextBlocks"),
    priorityQueue: document.getElementById("priorityQueue"),
    routineList: document.getElementById("routineList"),
    workoutList: document.getElementById("workoutList"),
    taskList: document.getElementById("taskList"),
    scheduleTimeline: document.getElementById("scheduleTimeline"),
    installApp: document.getElementById("installApp")
  };

  init();

  function init() {
    els.todayLabel.textContent = today.toLocaleDateString(undefined, {
      weekday: "long",
      month: "short",
      day: "numeric"
    });

    document.querySelectorAll(".nav-tab").forEach((button) => {
      button.addEventListener("click", () => switchView(button.dataset.view));
    });

    els.wakeTime.addEventListener("change", updateSettings);
    els.workStart.addEventListener("change", updateSettings);
    els.energy.addEventListener("input", updateSettings);

    document.getElementById("routineForm").addEventListener("submit", addRoutine);
    document.getElementById("workoutForm").addEventListener("submit", addWorkout);
    document.getElementById("taskForm").addEventListener("submit", addTask);
    document.getElementById("resetDay").addEventListener("click", resetToday);
    document.getElementById("clearTasks").addEventListener("click", clearCompletedTasks);
    document.getElementById("quickPlan").addEventListener("click", () => switchView("planner"));
    document.getElementById("buildSchedule").addEventListener("click", render);
    document.getElementById("addRoutineItem").addEventListener("click", () => {
      document.getElementById("routineName").focus();
    });
    document.getElementById("loadWorkoutTemplate").addEventListener("click", loadWorkoutTemplate);
    if (els.installApp) {
      els.installApp.addEventListener("click", installApp);
    }

    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      installPrompt = event;
      if (els.installApp) els.installApp.hidden = false;
    });

    registerServiceWorker();

    render();
  }

  function loadState() {
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      return clone(defaultState);
    }

    try {
      const saved = JSON.parse(raw);
      if (saved.date !== todayKey) {
        return {
          ...saved,
          date: todayKey,
          routine: saved.routine.map((item) => ({ ...item, done: false })),
          workout: saved.workout.map((item) => ({ ...item, done: false })),
          tasks: saved.tasks.map((item) => ({ ...item, done: false }))
        };
      }
      return saved;
    } catch {
      return clone(defaultState);
    }
  }

  function saveState() {
    localStorage.setItem(storageKey, JSON.stringify(state));
  }

  function switchView(viewName) {
    document.querySelectorAll(".nav-tab").forEach((button) => {
      button.classList.toggle("active", button.dataset.view === viewName);
    });
    document.querySelectorAll(".view").forEach((view) => {
      view.classList.toggle("active", view.id === `${viewName}View`);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function installApp() {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    if (els.installApp) els.installApp.hidden = true;
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    if (window.location.protocol === "file:") return;

    navigator.serviceWorker.register("./sw.js").catch(() => {
      // The app still works as a normal local page if service worker setup is unavailable.
    });
  }

  function updateSettings() {
    state.settings.wakeTime = els.wakeTime.value;
    state.settings.workStart = els.workStart.value;
    state.settings.energy = Number(els.energy.value);
    saveState();
    render();
  }

  function addRoutine(event) {
    event.preventDefault();
    const name = document.getElementById("routineName").value.trim();
    const minutes = Number(document.getElementById("routineDuration").value);
    if (!name || !minutes) return;

    state.routine.push({ id: uid(), name, minutes, done: false });
    event.target.reset();
    document.getElementById("routineDuration").value = 10;
    saveState();
    render();
  }

  function addWorkout(event) {
    event.preventDefault();
    const name = document.getElementById("exerciseName").value.trim();
    const sets = Number(document.getElementById("exerciseSets").value);
    const reps = Number(document.getElementById("exerciseReps").value);
    const minutes = Number(document.getElementById("exerciseMinutes").value);
    if (!name || !sets || !reps || !minutes) return;

    state.workout.push({ id: uid(), name, sets, reps, minutes, done: false });
    event.target.reset();
    document.getElementById("exerciseSets").value = 3;
    document.getElementById("exerciseReps").value = 10;
    document.getElementById("exerciseMinutes").value = 12;
    saveState();
    render();
  }

  function addTask(event) {
    event.preventDefault();
    const name = document.getElementById("taskName").value.trim();
    const minutes = Number(document.getElementById("taskMinutes").value);
    const priority = document.getElementById("taskPriority").value;
    if (!name || !minutes) return;

    state.tasks.push({ id: uid(), name, minutes, priority, done: false });
    event.target.reset();
    document.getElementById("taskMinutes").value = 45;
    document.getElementById("taskPriority").value = "high";
    saveState();
    render();
  }

  function resetToday() {
    state.routine = state.routine.map((item) => ({ ...item, done: false }));
    state.workout = state.workout.map((item) => ({ ...item, done: false }));
    state.tasks = state.tasks.map((item) => ({ ...item, done: false }));
    saveState();
    render();
  }

  function clearCompletedTasks() {
    state.tasks = state.tasks.filter((task) => !task.done);
    saveState();
    render();
  }

  function loadWorkoutTemplate() {
    state.workout = [
      { id: uid(), name: "Brisk walk", sets: 1, reps: 1, minutes: 12, done: false },
      { id: uid(), name: "Bodyweight squats", sets: 3, reps: 15, minutes: 10, done: false },
      { id: uid(), name: "Incline push-ups", sets: 3, reps: 10, minutes: 10, done: false },
      { id: uid(), name: "Plank", sets: 3, reps: 1, minutes: 6, done: false },
      { id: uid(), name: "Stretch", sets: 1, reps: 1, minutes: 8, done: false }
    ];
    saveState();
    render();
  }

  function render() {
    els.wakeTime.value = state.settings.wakeTime;
    els.workStart.value = state.settings.workStart;
    els.energy.value = state.settings.energy;
    els.energyText.value = energyLabel(state.settings.energy);

    const routinePct = percentDone(state.routine);
    const workoutPct = percentDone(state.workout);
    const workoutMinutes = sumMinutes(state.workout.filter((item) => item.done));
    const plannedMinutes = sumMinutes(state.tasks.filter((task) => !task.done));

    els.routineScore.textContent = `${routinePct}%`;
    els.workoutMinutes.textContent = workoutMinutes;
    els.plannedMinutes.textContent = plannedMinutes;
    els.routineRing.style.setProperty("--value", routinePct);
    els.workoutRing.style.setProperty("--value", workoutPct);
    els.routineRingText.textContent = `${routinePct}%`;
    els.workoutRingText.textContent = `${workoutPct}%`;
    els.dailyFocus.textContent = dailyFocusText();
    els.coachNote.textContent = coachNote(routinePct, workoutPct, plannedMinutes);

    renderRoutine();
    renderWorkout();
    renderTasks();
    renderSchedule();
    saveState();
  }

  function renderRoutine() {
    els.routineList.innerHTML = "";
    if (!state.routine.length) return renderEmpty(els.routineList);

    state.routine.forEach((item) => {
      els.routineList.append(createChecklistItem(item, "routine"));
    });
  }

  function renderWorkout() {
    els.workoutList.innerHTML = "";
    if (!state.workout.length) return renderEmpty(els.workoutList);

    state.workout.forEach((item) => {
      const row = document.createElement("article");
      row.className = "workout-item";
      row.innerHTML = `
        <input type="checkbox" aria-label="Complete ${escapeHtml(item.name)}" ${item.done ? "checked" : ""}>
        <div>
          <div class="item-title">${escapeHtml(item.name)}</div>
          <div class="item-meta">${item.sets} sets x ${item.reps} reps | ${item.minutes} min</div>
        </div>
        <button class="delete-button" type="button" aria-label="Delete ${escapeHtml(item.name)}">x</button>
      `;
      row.querySelector("input").addEventListener("change", (event) => {
        item.done = event.target.checked;
        saveState();
        render();
      });
      row.querySelector("button").addEventListener("click", () => removeById("workout", item.id));
      els.workoutList.append(row);
    });
  }

  function renderTasks() {
    const sorted = sortedTasks();
    els.taskList.innerHTML = "";
    els.priorityQueue.innerHTML = "";

    if (!sorted.length) {
      renderEmpty(els.taskList);
      renderEmpty(els.priorityQueue);
      return;
    }

    sorted.forEach((task) => {
      const item = createTaskItem(task);
      els.taskList.append(item);
    });

    sorted
      .filter((task) => !task.done)
      .slice(0, 5)
      .forEach((task) => {
        const item = createTaskItem(task, true);
        els.priorityQueue.append(item);
      });

    if (!els.priorityQueue.children.length) renderEmpty(els.priorityQueue);
  }

  function renderSchedule() {
    const blocks = buildSchedule();
    els.scheduleTimeline.innerHTML = "";
    els.nextBlocks.innerHTML = "";

    if (!blocks.length) {
      renderEmpty(els.scheduleTimeline);
      renderEmpty(els.nextBlocks);
      return;
    }

    blocks.forEach((block) => {
      const node = createTimeBlock(block);
      els.scheduleTimeline.append(node);
    });

    blocks.slice(0, 6).forEach((block) => {
      els.nextBlocks.append(createTimeBlock(block));
    });
  }

  function createChecklistItem(item, collection) {
    const row = document.createElement("article");
    row.className = "check-item";
    row.innerHTML = `
      <input type="checkbox" aria-label="Complete ${escapeHtml(item.name)}" ${item.done ? "checked" : ""}>
      <div>
        <div class="item-title">${escapeHtml(item.name)}</div>
        <div class="item-meta">${item.minutes} min</div>
      </div>
      <button class="delete-button" type="button" aria-label="Delete ${escapeHtml(item.name)}">x</button>
    `;
    row.querySelector("input").addEventListener("change", (event) => {
      item.done = event.target.checked;
      saveState();
      render();
    });
    row.querySelector("button").addEventListener("click", () => removeById(collection, item.id));
    return row;
  }

  function createTaskItem(task, compact) {
    const row = document.createElement("article");
    row.className = "task-item";
    row.innerHTML = `
      <input type="checkbox" aria-label="Complete ${escapeHtml(task.name)}" ${task.done ? "checked" : ""}>
      <div>
        <div class="item-title">${escapeHtml(task.name)}</div>
        <div class="item-meta">${task.minutes} min</div>
        <span class="priority-pill priority-${task.priority}">${task.priority}</span>
      </div>
      ${compact ? "" : `<button class="delete-button" type="button" aria-label="Delete ${escapeHtml(task.name)}">x</button>`}
    `;
    row.querySelector("input").addEventListener("change", (event) => {
      task.done = event.target.checked;
      saveState();
      render();
    });
    const deleteButton = row.querySelector("button");
    if (deleteButton) deleteButton.addEventListener("click", () => removeById("tasks", task.id));
    return row;
  }

  function createTimeBlock(block) {
    const node = document.createElement("article");
    node.className = "time-block";
    node.innerHTML = `
      <div class="time">${block.start}<br>${block.end}</div>
      <div>
        <strong>${escapeHtml(block.title)}</strong>
        <span class="item-meta">${escapeHtml(block.type)}</span>
      </div>
    `;
    return node;
  }

  function buildSchedule() {
    const blocks = [];
    let cursor = toMinutes(state.settings.wakeTime);
    const workStart = toMinutes(state.settings.workStart);
    const energy = Number(state.settings.energy);
    const buffer = energy <= 2 ? 15 : 10;

    state.routine
      .filter((item) => !item.done)
      .forEach((item) => {
        blocks.push(timeBlock(cursor, item.minutes, item.name, "morning routine"));
        cursor += item.minutes;
      });

    if (state.workout.some((item) => !item.done)) {
      const workoutMinutes = Math.max(20, sumMinutes(state.workout.filter((item) => !item.done)));
      blocks.push(timeBlock(cursor, workoutMinutes, "Workout", "training"));
      cursor += workoutMinutes;
    }

    if (cursor + buffer < workStart) {
      blocks.push(timeBlock(cursor, workStart - cursor, "Prep and transition", "buffer"));
      cursor = workStart;
    } else {
      cursor += buffer;
    }

    const openTasks = sortedTasks().filter((task) => !task.done);

    openTasks.forEach((task, index) => {
      const splitThreshold = energy <= 2 ? 50 : 95;
      const title = task.priority === "high" ? `${task.name}` : task.name;
      if (task.minutes > splitThreshold) {
        const firstBlock = Math.ceil(task.minutes / 2 / 5) * 5;
        blocks.push(timeBlock(cursor, firstBlock, `${title} part 1`, task.priority));
        cursor += firstBlock;
        blocks.push(timeBlock(cursor, 10, "Reset", "break"));
        cursor += 10;
        blocks.push(timeBlock(cursor, task.minutes - firstBlock, `${title} part 2`, task.priority));
        cursor += task.minutes - firstBlock;
      } else {
        blocks.push(timeBlock(cursor, task.minutes, title, task.priority));
        cursor += task.minutes;
      }

      if (index < openTasks.length - 1) {
        blocks.push(timeBlock(cursor, buffer, "Buffer", "break"));
        cursor += buffer;
      }
    });

    return blocks;
  }

  function timeBlock(start, minutes, title, type) {
    return {
      start: fromMinutes(start),
      end: fromMinutes(start + minutes),
      title,
      type
    };
  }

  function removeById(collection, id) {
    state[collection] = state[collection].filter((item) => item.id !== id);
    saveState();
    render();
  }

  function sortedTasks() {
    const weight = { high: 0, medium: 1, low: 2 };
    return [...state.tasks].sort((a, b) => {
      if (a.done !== b.done) return Number(a.done) - Number(b.done);
      return weight[a.priority] - weight[b.priority];
    });
  }

  function percentDone(items) {
    if (!items.length) return 0;
    return Math.round((items.filter((item) => item.done).length / items.length) * 100);
  }

  function sumMinutes(items) {
    return items.reduce((total, item) => total + Number(item.minutes || 0), 0);
  }

  function toMinutes(time) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  }

  function fromMinutes(total) {
    const minutesInDay = 24 * 60;
    const normalized = ((total % minutesInDay) + minutesInDay) % minutesInDay;
    const hours = Math.floor(normalized / 60);
    const minutes = normalized % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }

  function energyLabel(value) {
    return ["Low", "Light", "Steady", "Strong", "Peak"][Number(value) - 1];
  }

  function dailyFocusText() {
    const nextHigh = sortedTasks().find((task) => !task.done && task.priority === "high");
    if (nextHigh) return nextHigh.name;
    const nextTask = sortedTasks().find((task) => !task.done);
    if (nextTask) return nextTask.name;
    return "Protect recovery and close the day cleanly";
  }

  function coachNote(routinePct, workoutPct, plannedMinutes) {
    if (routinePct < 50) return "Start with the smallest routine step. Momentum beats a perfect morning.";
    if (workoutPct < 50) return "Your morning is moving. Keep the workout short and honest if the day is tight.";
    if (plannedMinutes > 240) return "You have a full board. The planner added buffers so the day can breathe.";
    return "Good shape for the day. Keep the first priority protected.";
  }

  function renderEmpty(parent) {
    const template = document.getElementById("emptyStateTemplate");
    parent.append(template.content.cloneNode(true));
  }

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function clone(value) {
    if (typeof structuredClone === "function") {
      return structuredClone(value);
    }
    return JSON.parse(JSON.stringify(value));
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
})();
