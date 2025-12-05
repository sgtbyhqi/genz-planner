// --- Global State Management (LocalStorage Keys) ---

const STORAGE_KEY_TASKS = 'productiveFlow_tasks';
const STORAGE_KEY_ROUTINE_CHECKS = 'productiveFlow_routineChecks';
const STORAGE_KEY_ROUTINE_LAST_RESET = 'productiveFlow_routineLastReset';
const STORAGE_KEY_MOOD = 'productiveFlow_dailyMood';
const STORAGE_KEY_FOCUS_HOURS = 'productiveFlow_focusHours';


// --- Data Fetching/Saving Helpers ---

function getTasks() {
    const tasksJson = localStorage.getItem(STORAGE_KEY_TASKS);
    return tasksJson ? JSON.parse(tasksJson) : [];
}

function saveTasks(tasks) {
    localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
}

function getRoutineChecks() {
    const checksJson = localStorage.getItem(STORAGE_KEY_ROUTINE_CHECKS);
    return checksJson ? JSON.parse(checksJson) : {};
}

function saveRoutineChecks(checks) {
    localStorage.setItem(STORAGE_KEY_ROUTINE_CHECKS, JSON.stringify(checks));
}

// --- Navigasi Halaman Disesuaikan untuk Sidebar ---

function showSection(sectionId) {
    // 1. Mengganti Konten Utama
    document.querySelectorAll('.page').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');

    // 2. Mengganti Status Navigasi Sidebar
    document.querySelectorAll('.nav-item').forEach(button => {
        button.classList.remove('active');
    });
    // Menemukan tombol yang sesuai dengan sectionId dan memberinya class 'active'
    const activeBtn = document.querySelector(`.nav-item[onclick*="${sectionId}"]`);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }
    
    // 3. Refresh data saat pindah
    if (sectionId === 'dashboard') updateDashboard();
    if (sectionId === 'routine') renderRoutine();
    if (sectionId === 'tasks') renderTasks();
    // Tambahkan render logic untuk section lain di sini jika sudah diimplementasi
}

// --- Initial Load ---

document.addEventListener('DOMContentLoaded', () => {
    // Pastikan dashboard adalah halaman awal yang aktif
    document.getElementById('dashboard').classList.add('active');
    
    // Check dan reset rutinitas jika hari sudah berganti
    checkAndAutoResetRoutine();
    
    // Load initial data
    renderRoutine();
    renderTasks();
    updateDashboard();
    loadMood(); 
    updateTimerDisplay(); // Load timer awal (25:00)
});

// --- A. Dashboard Update & Mood Tracking ---

function updateDashboard() {
    const tasks = getTasks();
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.completed).length;
    
    // To-Do Progress
    document.getElementById('todo-progress').textContent = `${completedTasks}/${totalTasks}`;
    
    // Update Top 3 Priorities
    const topPriorities = tasks.filter(t => !t.completed).sort((a, b) => a.priority - b.priority).slice(0, 3);
    const topPrioritiesListEl = document.getElementById('top-priorities-list');
    
    topPrioritiesListEl.innerHTML = topPriorities.length > 0
        ? topPriorities.map(t => `<li><i class="fas fa-chevron-right"></i> ${t.title} (${getPriorityLabel(t.priority)})</li>`).join('')
        : '<li>Semua prioritas selesai! Nikmati hari Anda!</li>';

    // Update Productive Hours
    document.getElementById('productive-hours').textContent = (localStorage.getItem(STORAGE_KEY_FOCUS_HOURS) || '0') + ' Jam'; 
    
    // Update Routine Preview (Ambil 5 langkah pertama yang belum selesai)
    const checks = getRoutineChecks();
    const routinePreviewEl = document.getElementById('routine-preview');
    const incompleteSteps = DAILY_ROUTINE_STEPS.filter((step, index) => !checks[index]).slice(0, 5);
    
    if (incompleteSteps.length > 0) {
        routinePreviewEl.innerHTML = '<ul>' + incompleteSteps.map(step => `
            <li><i class="far fa-circle"></i> ${step.time} - ${step.name}</li>
        `).join('') + '</ul>';
    } else {
         routinePreviewEl.innerHTML = '<p style="text-align: center; color: var(--color-success); font-weight: 600;">Semua rutinitas pagi selesai! ✨</p>';
    }

    // Update badge di sidebar (contoh)
    document.getElementById('dashboard-badge').textContent = completedTasks + (getRoutineChecks().length || 0);
}

function saveMood() {
    const mood = document.getElementById('mood-tracker').value.trim();
    localStorage.setItem(STORAGE_KEY_MOOD, mood);
}

function loadMood() {
    const savedMood = localStorage.getItem(STORAGE_KEY_MOOD);
    if (savedMood) {
        document.getElementById('mood-tracker').value = savedMood;
    }
}


// --- B. Daily Routine Implementation ---

const DAILY_ROUTINE_STEPS = [
    { time: "05:00", name: "Bangun tidur & merapikan tempat tidur", category: "🌅 PAGI (05:00 – 09:00)" },
    { time: "05:15", name: "Minum air putih", category: "🌅 PAGI (05:00 – 09:00)" },
    { time: "05:20", name: "Sholat Subuh / Stretching 5 menit", category: "🌅 PAGI (05:00 – 09:00)" },
    { time: "05:40", name: "Journaling singkat (3 syukur, 3 target)", category: "🌅 PAGI (05:00 – 09:00)" },
    { time: "06:00", name: "Sarapan sehat & Beres-beres", category: "🌅 PAGI (05:00 – 09:00)" },
    { time: "07:00", name: "Baca buku 10–20 menit", category: "🌅 PAGI (05:00 – 09:00)" },
    { time: "08:00", name: "Cek to-do + Mulai tugas penting (deep work)", category: "🌅 PAGI (05:00 – 09:00)" },
    
    { time: "09:00", name: "Kuliah/Tugas utama", category: "🧠 SIANG (09:00 – 13:00)" },
    { time: "11:00", name: "Ngerjain project penting (skripsi/konten/kerja)", category: "🧠 SIANG (09:00 – 13:00)" },
    { time: "12:00", name: "Sholat Dzuhur & Makan siang", category: "🧠 SIANG (09:00 – 13:00)" },
    
    { time: "13:00", name: "Lanjut tugas/kuliah/kerja", category: "🌤️ SORE (13:00 – 17:00)" },
    { time: "15:00", name: "Membuat/mengedit konten & Sholat Ashar", category: "🌤️ SORE (13:00 – 17:00)" },
    { time: "16:00", name: "Olahraga 15–30 menit", category: "🌤️ SORE (13:00 – 17:00)" },
    { time: "17:00", name: "Review email/chat penting", category: "🌤️ SORE (13:00 – 17:00)" },
    
    { time: "18:00", name: "Mandi sore & Sholat Maghrib", category: "🌇 PETANG (17:00 – 19:00)" },
    { time: "18:30", name: "Makan malam & Quality time keluarga", category: "🌇 PETANG (17:00 – 19:00)" },
    
    { time: "19:00", name: "Sholat Isya & Belajar materi kuliah/riset", category: "🌙 MALAM (19:00 – 22:00)" },
    { time: "20:00", name: "Editing konten + menjadwalkan posting", category: "🌙 MALAM (19:00 – 22:00)" },
    { time: "21:30", name: "Cek to-do list, update progress & Persiapan besok", category: "🌙 MALAM (19:00 – 22:00)" },

    { time: "22:00", name: "Journaling malam & Meditasi", category: "🌑 MENJELANG TIDUR (22:00 – 23:00)" },
    { time: "22:30", name: "Tidur sebelum jam 23.00", category: "🌑 MENJELANG TIDUR (22:00 – 23:00)" },
];

function checkAndAutoResetRoutine() {
    const lastReset = localStorage.getItem(STORAGE_KEY_ROUTINE_LAST_RESET);
    const today = new Date().toDateString();

    if (lastReset !== today) {
        localStorage.removeItem(STORAGE_KEY_ROUTINE_CHECKS); 
        localStorage.removeItem(STORAGE_KEY_MOOD); // Reset mood harian
        localStorage.removeItem(STORAGE_KEY_FOCUS_HOURS); // Reset fokus jam harian
        localStorage.setItem(STORAGE_KEY_ROUTINE_LAST_RESET, today);
    }
}

function renderRoutine() {
    const routineListEl = document.getElementById('routine-list');
    routineListEl.innerHTML = '';
    const checks = getRoutineChecks();
    let currentCategory = '';

    DAILY_ROUTINE_STEPS.forEach((step, index) => {
        if (step.category !== currentCategory) {
            routineListEl.innerHTML += `<h3>${step.category}</h3>`;
            currentCategory = step.category;
        }

        const isChecked = checks[index] || false;
        const routineItem = document.createElement('div');
        routineItem.className = 'routine-item';
        routineItem.innerHTML = `
            <label>
                <input type="checkbox" data-index="${index}" ${isChecked ? 'checked' : ''} onchange="toggleRoutine(this)">
                <span>${step.time}</span> - ${step.name}
                <i class="fas ${isChecked ? 'fa-check-circle' : 'fa-circle'}" style="margin-left: 10px; color: ${isChecked ? 'var(--color-success)' : 'var(--color-border)'}"></i>
            </label>
        `;
        routineListEl.appendChild(routineItem);
    });
}

function toggleRoutine(checkbox) {
    const index = checkbox.dataset.index;
    const checks = getRoutineChecks();
    checks[index] = checkbox.checked;
    saveRoutineChecks(checks);
    renderRoutine(); // Render ulang untuk update icon check
    updateDashboard(); 
}

function resetRoutineChecks() {
    if (confirm("Apakah Anda yakin ingin me-reset semua checklist rutinitas hari ini?")) {
        localStorage.removeItem(STORAGE_KEY_ROUTINE_CHECKS);
        localStorage.setItem(STORAGE_KEY_ROUTINE_LAST_RESET, new Date().toDateString());
        renderRoutine();
        updateDashboard();
    }
}


// --- C. Task Manager Implementation ---

function addTask() {
    const titleEl = document.getElementById('task-title');
    const title = titleEl.value.trim();
    const category = document.getElementById('task-category').value;
    const priority = parseInt(document.getElementById('task-priority').value);
    const deadline = document.getElementById('task-deadline').value;

    if (title === "") {
        alert("Nama tugas tidak boleh kosong!");
        return;
    }

    const tasks = getTasks();
    const newTask = {
        id: Date.now(), 
        title,
        category,
        priority,
        deadline,
        completed: false,
        subtasks: [] 
    };

    tasks.push(newTask);
    saveTasks(tasks);

    // Reset form
    titleEl.value = '';
    document.getElementById('task-deadline').value = '';

    renderTasks();
}

function renderTasks() {
    const taskListEl = document.getElementById('task-list');
    taskListEl.innerHTML = '';
    let tasks = getTasks();

    // Urutkan (Selesai di bawah, Prioritas tinggi di atas)
    tasks.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1; 
        if (a.priority !== b.priority) return a.priority - b.priority; 
        return new Date(a.deadline) - new Date(b.deadline); 
    });

    tasks.forEach(task => {
        const priorityLabel = getPriorityLabel(task.priority);
        const priorityClass = getPriorityClass(task.priority);

        const taskItem = document.createElement('div');
        taskItem.className = `task-item ${task.completed ? 'completed' : ''}`;
        taskItem.setAttribute('data-id', task.id);
        
        taskItem.innerHTML = `
            <div style="flex-grow: 1; display: flex; align-items: center; gap: 15px;">
                <label class="task-title-display">
                    <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTaskCompletion(${task.id})">
                    <div>
                        <strong>${task.title}</strong>
                        <span style="display: block; font-size: 0.8em; color: var(--color-text-sub);">
                            (${task.category} | Deadline: ${task.deadline || 'Belum diatur'})
                        </span>
                    </div>
                </label>
            </div>
            <div class="${priorityClass}">
                ${priorityLabel}
            </div>
            <button onclick="deleteTask(${task.id})" title="Hapus Tugas">
                <i class="fas fa-trash-alt"></i>
            </button>
        `;
        taskListEl.appendChild(taskItem);
    });
    updateDashboard(); 
}

function toggleTaskCompletion(taskId) {
    let tasks = getTasks();
    const taskIndex = tasks.findIndex(t => t.id === taskId);

    if (taskIndex > -1) {
        tasks[taskIndex].completed = !tasks[taskIndex].completed;
        saveTasks(tasks);
        renderTasks(); 
    }
}

function deleteTask(taskId) {
    if (confirm("Yakin ingin menghapus tugas ini?")) {
        let tasks = getTasks();
        tasks = tasks.filter(t => t.id !== taskId);
        saveTasks(tasks);
        renderTasks();
    }
}

function getPriorityLabel(priority) {
    switch (priority) {
        case 1: return 'Penting - Mendesak';
        case 2: return 'Penting';
        case 3: return 'Mendesak';
        case 4: default: return 'Non-mendesak';
    }
}

function getPriorityClass(priority) {
    switch (priority) {
        case 1: return 'task-priority-high';
        case 2: return 'task-priority-medium';
        case 3: return 'task-priority-medium';
        case 4: default: return 'task-priority-low';
    }
}


// --- F. Focus Mode (Pomodoro Timer) Logic ---

let timerInterval;
let isFocusing = true; // true = focus (25 min), false = break (5 min)
let time = 25 * 60; // 25 menit dalam detik
let totalFocusSecondsToday = parseInt(localStorage.getItem('productiveFlow_focusSecondsToday')) || 0;

const timerEl = document.getElementById('pomodoro-timer');
const startButton = document.getElementById('start-focus');

startButton.addEventListener('click', () => {
    if (startButton.textContent.includes('Mulai')) {
        startTimer();
    } else {
        stopTimer(true);
    }
});

function startTimer() {
    startButton.innerHTML = '<i class="fas fa-pause"></i> Stop Fokus';
    startButton.classList.remove('btn-primary');
    startButton.classList.add('btn-danger'); // Tambahkan class danger untuk warna merah/stop

    timerInterval = setInterval(() => {
        time--;
        if (time < 0) {
            clearInterval(timerInterval);
            
            // Simpan sesi fokus jika mode selesai adalah fokus (25 menit)
            if (isFocusing) { 
                totalFocusSecondsToday += 25 * 60; // Tambahkan 25 menit
                updateProductiveHours();
            }
            
            // Ganti mode dan waktu
            isFocusing = !isFocusing; 
            time = isFocusing ? 25 * 60 : 5 * 60; 
            
            alert(isFocusing ? "Waktunya ISTIRAHAT 5 menit!" : "Waktunya FOKUS 25 menit!");
            
            startTimer(); // Mulai timer mode baru
            return;
        }
        updateTimerDisplay();
    }, 1000);
}

function stopTimer(manualStop = false) {
    clearInterval(timerInterval);
    startButton.innerHTML = '<i class="fas fa-play"></i> Mulai Fokus';
    startButton.classList.remove('btn-danger');
    startButton.classList.add('btn-primary');

    // Jika dihentikan manual saat mode fokus, tambahkan waktu yang telah berjalan
    if (manualStop && isFocusing) {
        const elapsedSeconds = (25 * 60) - time;
        totalFocusSecondsToday += elapsedSeconds;
        updateProductiveHours();
    }

    // Reset mode ke Fokus 25 menit
    isFocusing = true;
    time = 25 * 60;
    updateTimerDisplay();
}

function updateTimerDisplay() {
    const minutes = Math.floor(time / 60).toString().padStart(2, '0');
    const seconds = (time % 60).toString().padStart(2, '0');
    timerEl.textContent = `${minutes}:${seconds}`;
}

function updateProductiveHours() {
    localStorage.setItem('productiveFlow_focusSecondsToday', totalFocusSecondsToday);
    const totalHours = Math.floor(totalFocusSecondsToday / 3600); // Konversi ke jam
    localStorage.setItem(STORAGE_KEY_FOCUS_HOURS, totalHours);
    updateDashboard();
}

// --- G. Reflection Page Logic ---
function saveReflection() {
    const reflectionData = {
        date: new Date().toDateString(),
        achievements: document.getElementById('achievements').value,
        challenges: document.getElementById('challenges').value,
        improvements: document.getElementById('improvements').value,
        mood: document.getElementById('mood-tracker').value 
    };
    
    // Logika untuk menyimpan refleksi harian (bisa di LocalStorage historis)
    // Untuk demo, kita hanya simpan di console.
    console.log("Refleksi tersimpan:", reflectionData);
    alert("Refleksi harian berhasil disimpan! (Data saat ini hanya tersimpan di console)");

    // Reset input (opsional)
    document.getElementById('achievements').value = '';
    document.getElementById('challenges').value = '';
    document.getElementById('improvements').value = '';
}