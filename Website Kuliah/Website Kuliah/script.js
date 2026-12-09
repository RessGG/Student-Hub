const GRADE_POINTS = {
  A: 4.0,
  AB: 3.5,
  B: 3.0,
  BC: 2.5,
  C: 2.0,
  D: 1.0,
  E: 0.0,
};

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const STORAGE_KEY = "student_hub_data_v2";
const LEGACY_STORAGE_KEY = "student_hub_data_v1";

const defaultState = {
  prevIpk: 3.45,
  prevSks: 60,
  courses: [
    { id: 1, name: "Algoritma & Pemrograman", sks: 3, grade: "A" },
    { id: 2, name: "Kalkulus II", sks: 4, grade: "AB" },
    { id: 3, name: "Basis Data", sks: 3, grade: "B" },
  ],
  schedules: [
    { id: 1, day: "Senin", time: "08:00 - 10:30", course: "Algoritma & Pemrograman", room: "Lab Kom 1 • Bu Rina" },
    { id: 2, day: "Selasa", time: "10:30 - 13:00", course: "Basis Data", room: "R.302 • Pak Budi" },
    { id: 3, day: "Rabu", time: "13:00 - 15:30", course: "Kalkulus II", room: "R.201 • Bu Sari" },
  ],
  tasks: [
    { id: 1, title: "Laporan Praktikum Basis Data", course: "Basis Data", priority: "Tinggi", done: false },
    { id: 2, title: "Latihan Soal Integral", course: "Kalkulus II", priority: "Sedang", done: true },
  ],
};

function loadState() {
  try {
    const savedV2 = localStorage.getItem(STORAGE_KEY);
    if (savedV2) {
      return { ...defaultState, ...JSON.parse(savedV2) };
    }
    const savedV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (savedV1) {
      return { ...defaultState, ...JSON.parse(savedV1) };
    }
    return structuredClone(defaultState);
  } catch {
    return structuredClone(defaultState);
  }
}

let state = loadState();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// --- NAVIGASI TAB ---
const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabButtons.forEach((b) => b.classList.remove("active"));
    tabPanels.forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

// --- KALKULATOR IP / IPK ---
const prevIpkInput = document.getElementById("prev-ipk");
const prevSksInput = document.getElementById("prev-sks");
const courseListEl = document.getElementById("course-list");
const addCourseBtn = document.getElementById("add-course-btn");
const ipSemesterEl = document.getElementById("ip-semester");
const ipkBaruEl = document.getElementById("ipk-baru");
const semSksEl = document.getElementById("sem-sks");
const predikatEl = document.getElementById("predikat");

function getPredikat(ipk) {
  if (ipk >= 3.51) return "Cum Laude / Dengan Pujian";
  if (ipk >= 3.01) return "Sangat Memuaskan";
  if (ipk >= 2.76) return "Memuaskan";
  return "Perlu Peningkatan";
}

function calculateGpa() {
  const prevIpk = Math.min(4, Math.max(0, parseFloat(prevIpkInput.value) || 0));
  const prevSks = Math.max(0, parseInt(prevSksInput.value, 10) || 0);
  state.prevIpk = prevIpk;
  state.prevSks = prevSks;

  let semMutu = 0;
  let semSks = 0;

  state.courses.forEach((c) => {
    const sks = Math.max(1, parseInt(c.sks, 10) || 1);
    const point = GRADE_POINTS[c.grade] ?? 0;
    semMutu += sks * point;
    semSks += sks;
  });

  const ipSemester = semSks > 0 ? semMutu / semSks : 0;
  const totalSks = prevSks + semSks;
  const totalMutu = prevIpk * prevSks + semMutu;
  const ipkBaru = totalSks > 0 ? totalMutu / totalSks : 0;

  ipSemesterEl.textContent = ipSemester.toFixed(2);
  ipkBaruEl.textContent = ipkBaru.toFixed(2);
  semSksEl.textContent = semSks;
  predikatEl.textContent = getPredikat(ipkBaru);
  saveState();
}

function renderCourses() {
  prevIpkInput.value = state.prevIpk;
  prevSksInput.value = state.prevSks;
  courseListEl.innerHTML = "";

  state.courses.forEach((course) => {
    const tr = document.createElement("tr");
    const gradeOptions = Object.keys(GRADE_POINTS)
      .map((g) => `<option value="${g}" ${course.grade === g ? "selected" : ""}>${g}</option>`)
      .join("");

    tr.innerHTML = `
      <td><input type="text" class="course-name" value="${course.name}" placeholder="Nama mata kuliah" /></td>
      <td><input type="number" class="course-sks" min="1" max="8" value="${course.sks}" style="width:75px" /></td>
      <td><select class="course-grade" style="width:90px">${gradeOptions}</select></td>
      <td>${(GRADE_POINTS[course.grade] ?? 0).toFixed(2)}</td>
      <td><button type="button" class="btn btn-danger delete-course-btn">Hapus</button></td>
    `;

    tr.querySelector(".course-name").addEventListener("input", (e) => {
      course.name = e.target.value;
      saveState();
    });

    tr.querySelector(".course-sks").addEventListener("input", (e) => {
      course.sks = parseInt(e.target.value, 10) || 1;
      calculateGpa();
    });

    tr.querySelector(".course-grade").addEventListener("change", (e) => {
      course.grade = e.target.value;
      renderCourses();
    });

    tr.querySelector(".delete-course-btn").addEventListener("click", () => {
      state.courses = state.courses.filter((item) => item.id !== course.id);
      renderCourses();
    });

    courseListEl.appendChild(tr);
  });

  calculateGpa();
}

addCourseBtn.addEventListener("click", () => {
  state.courses.push({
    id: Date.now(),
    name: "",
    sks: 3,
    grade: "A",
  });
  renderCourses();
});

prevIpkInput.addEventListener("input", calculateGpa);
prevSksInput.addEventListener("input", calculateGpa);

// --- JADWAL KULIAH ---
const scheduleForm = document.getElementById("schedule-form");
const schedDaySelect = document.getElementById("sched-day");
const schedTimeInput = document.getElementById("sched-time");
const schedCourseInput = document.getElementById("sched-course");
const schedRoomInput = document.getElementById("sched-room");
const scheduleBoardEl = document.getElementById("schedule-board");

function renderSchedules() {
  scheduleBoardEl.innerHTML = "";

  DAYS.forEach((day) => {
    const dayItems = state.schedules.filter((item) => item.day === day);
    const card = document.createElement("div");
    card.className = "day-card";

    const listHtml = dayItems.length
      ? dayItems
          .map(
            (item) => `
          <div class="sched-item">
            <div>
              <div class="sched-time">${item.time}</div>
              <div class="sched-course">${item.course}</div>
              <div class="sched-room">${item.room}</div>
            </div>
            <button type="button" class="btn btn-danger delete-sched-btn" data-id="${item.id}">Hapus</button>
          </div>
        `
          )
          .join("")
      : `<p class="sched-empty">Tidak ada jadwal kuliah</p>`;

    card.innerHTML = `<h3>${day}</h3>${listHtml}`;

    card.querySelectorAll(".delete-sched-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.id);
        state.schedules = state.schedules.filter((s) => s.id !== id);
        saveState();
        renderSchedules();
      });
    });

    scheduleBoardEl.appendChild(card);
  });
}

scheduleForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const time = schedTimeInput.value.trim();
  const course = schedCourseInput.value.trim();
  const room = schedRoomInput.value.trim();
  if (!time || !course || !room) return;

  state.schedules.push({
    id: Date.now(),
    day: schedDaySelect.value,
    time,
    course,
    room,
  });

  schedTimeInput.value = "";
  schedCourseInput.value = "";
  schedRoomInput.value = "";
  saveState();
  renderSchedules();
});

// --- DAFTAR TUGAS ---
const taskForm = document.getElementById("task-form");
const taskTitleInput = document.getElementById("task-title");
const taskCourseInput = document.getElementById("task-course");
const taskPrioritySelect = document.getElementById("task-priority");
const taskListEl = document.getElementById("task-list");
const taskProgressText = document.getElementById("task-progress-text");
const taskProgressBar = document.getElementById("task-progress-bar");

function renderTasks() {
  taskListEl.innerHTML = "";
  const total = state.tasks.length;
  const completed = state.tasks.filter((t) => t.done).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  taskProgressText.textContent = `${completed}/${total} selesai (${percent}%)`;
  taskProgressBar.style.width = `${percent}%`;

  state.tasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = `task-item ${task.done ? "task-done" : ""}`;

    li.innerHTML = `
      <div class="task-left">
        <input type="checkbox" ${task.done ? "checked" : ""} />
        <div>
          <div class="task-title">${task.title}</div>
          <div class="task-meta">${task.course} • Prioritas: ${task.priority}</div>
        </div>
      </div>
      <button type="button" class="btn btn-danger">Hapus</button>
    `;

    li.querySelector('input[type="checkbox"]').addEventListener("change", (e) => {
      task.done = e.target.checked;
      saveState();
      renderTasks();
    });

    li.querySelector(".btn-danger").addEventListener("click", () => {
      state.tasks = state.tasks.filter((t) => t.id !== task.id);
      saveState();
      renderTasks();
    });

    taskListEl.appendChild(li);
  });
}

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = taskTitleInput.value.trim();
  const course = taskCourseInput.value.trim();
  if (!title || !course) return;

  state.tasks.unshift({
    id: Date.now(),
    title,
    course,
    priority: taskPrioritySelect.value,
    done: false,
  });

  taskTitleInput.value = "";
  taskCourseInput.value = "";
  saveState();
  renderTasks();
});

// --- POMODORO TIMER ---
const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

let currentMode = "focus";
let remainingSeconds = FOCUS_SECONDS;
let timerInterval = null;

const timerDisplay = document.getElementById("timer-display");
const timerStatus = document.getElementById("timer-status");
const startPauseBtn = document.getElementById("start-pause-btn");
const resetBtn = document.getElementById("reset-btn");
const modeFocusBtn = document.getElementById("mode-focus");
const modeBreakBtn = document.getElementById("mode-break");

function updateTimerDisplay() {
  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const secs = String(remainingSeconds % 60).padStart(2, "0");
  timerDisplay.textContent = `${mins}:${secs}`;
}

function setTimerMode(mode) {
  clearInterval(timerInterval);
  timerInterval = null;
  currentMode = mode;
  remainingSeconds = mode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
  modeFocusBtn.classList.toggle("active", mode === "focus");
  modeBreakBtn.classList.toggle("active", mode === "break");
  startPauseBtn.textContent = "Mulai";
  timerStatus.textContent = mode === "focus" ? "Siap mulai sesi belajar" : "Siap mulai waktu istirahat";
  updateTimerDisplay();
}

startPauseBtn.addEventListener("click", () => {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    startPauseBtn.textContent = "Lanjutkan";
    timerStatus.textContent = "Timer dijeda";
    return;
  }

  startPauseBtn.textContent = "Jeda";
  timerStatus.textContent = currentMode === "focus" ? "Sedang fokus belajar..." : "Sedang istirahat...";

  timerInterval = setInterval(() => {
    if (remainingSeconds > 0) {
      remainingSeconds -= 1;
      updateTimerDisplay();
    } else {
      clearInterval(timerInterval);
      timerInterval = null;
      startPauseBtn.textContent = "Mulai";
      timerStatus.textContent = currentMode === "focus"
        ? "Sesi fokus selesai! Waktunya istirahat."
        : "Waktu istirahat selesai! Ayo lanjut belajar.";
    }
  }, 1000);
});

resetBtn.addEventListener("click", () => setTimerMode(currentMode));
modeFocusBtn.addEventListener("click", () => setTimerMode("focus"));
modeBreakBtn.addEventListener("click", () => setTimerMode("break"));

// Inisialisasi tampilan awal
renderCourses();
renderSchedules();
renderTasks();
updateTimerDisplay();
