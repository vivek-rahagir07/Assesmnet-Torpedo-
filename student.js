// --- Core Utilities ---
const DEFAULT_STUDENT = { id: 's1', name: 'Demo Student' };

function getStorage(key) { return JSON.parse(localStorage.getItem(key) || '[]'); }
function setStorage(key, data) { localStorage.setItem(key, JSON.stringify(data)); }
function showToast(msg) {
    const toast = document.createElement('div');
    toast.className = 'toast'; toast.innerHTML = `<i data-lucide="check-circle"></i> ${msg}`;
    document.getElementById('toast-container').appendChild(toast);
    lucide.createIcons();
    setTimeout(() => toast.remove(), 3000);
}

// --- Theme ---
const currentTheme = localStorage.getItem('ts_theme') || 'light-theme';
document.body.className = currentTheme;
document.getElementById('theme-toggle').onclick = () => {
    const newTheme = document.body.className === 'light-theme' ? 'dark-theme' : 'light-theme';
    document.body.className = newTheme;
    localStorage.setItem('ts_theme', newTheme);
};

// --- App State ---
let currentAssessment = null;
let currentQIndex = 0;
let userAnswers = {};
let marked = new Set();
let timeRemaining = 0;
let timerInterval = null;
let violations = 0;
let isAntiCheatActive = false;

// --- Init ---
function init() {
    // Seed mock if empty
    if (getStorage('ts_assessments').length === 0) {
        setStorage('ts_assessments', [{
            id: 'a1', title: 'Sample MCQ', description: 'A test assessment.', duration: 5,
            settings: { maxViolations: 3 }, status: 'active',
            questions: [{ id: 'q1', type: 'mcq', text: '1+1=?', marks: 1, options: [{id:'o1', text:'2', isCorrect:true}, {id:'o2', text:'3', isCorrect:false}] }]
        }]);
    }
    renderDashboard();
    lucide.createIcons();
}

function switchTab(tabId) {
    document.querySelectorAll('.tab-button').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    event.target.classList.add('active');
    document.getElementById(tabId).classList.add('active');
}

function renderDashboard() {
    const assessments = getStorage('ts_assessments');
    const attempts = getStorage('ts_attempts').filter(a => a.studentId === DEFAULT_STUDENT.id);
    
    const active = assessments.filter(a => a.status === 'active');
    document.getElementById('active-count').textContent = active.length;
    document.getElementById('completed-count').textContent = attempts.length;

    document.getElementById('available-list').innerHTML = active.filter(a => !attempts.some(at => at.assessmentId === a.id)).map(a => `
        <div class="card">
            <h3>${a.title}</h3>
            <p style="color: var(--text-secondary); margin: 0.5rem 0;">${a.description}</p>
            <button class="btn btn-primary" onclick="startAssessment('${a.id}')">Start</button>
        </div>
    `).join('');

    document.getElementById('completed-list').innerHTML = attempts.map(att => {
        const a = assessments.find(x => x.id === att.assessmentId);
        return `<div class="card"><h3>${a ? a.title : 'Unknown'}</h3><p>Score: ${att.score}</p></div>`;
    }).join('');
}

// --- Player ---
window.startAssessment = (id) => {
    currentAssessment = getStorage('ts_assessments').find(a => a.id === id);
    document.getElementById('assessment-player').classList.remove('hidden');
    document.getElementById('player-title').textContent = currentAssessment.title;
    
    userAnswers = {};
    marked.clear();
    currentQIndex = 0;
    violations = 0;
    timeRemaining = currentAssessment.duration * 60;
    
    startTimer();
    startAntiCheat();
    renderPalette();
    renderQuestion();
};

function startTimer() {
    timerInterval = setInterval(() => {
        timeRemaining--;
        if (timeRemaining <= 0) { clearInterval(timerInterval); submitAssessment(); }
        else {
            const m = Math.floor(timeRemaining / 60).toString().padStart(2, '0');
            const s = (timeRemaining % 60).toString().padStart(2, '0');
            document.getElementById('player-timer').textContent = `${m}:${s}`;
        }
    }, 1000);
}

function renderPalette() {
    document.getElementById('palette-grid').innerHTML = currentAssessment.questions.map((q, i) => {
        let cls = 'palette-btn';
        if (i === currentQIndex) cls += ' active';
        if (userAnswers[q.id]) cls += ' answered';
        if (marked.has(q.id)) cls += ' marked';
        return `<button class="${cls}" onclick="gotoQ(${i})">${i+1}</button>`;
    }).join('');
}

window.gotoQ = (i) => { currentQIndex = i; renderPalette(); renderQuestion(); };
window.prevQuestion = () => { if (currentQIndex > 0) gotoQ(currentQIndex - 1); };
window.nextQuestion = () => { if (currentQIndex < currentAssessment.questions.length - 1) gotoQ(currentQIndex + 1); };
window.toggleMark = () => {
    const qId = currentAssessment.questions[currentQIndex].id;
    marked.has(qId) ? marked.delete(qId) : marked.add(qId);
    renderPalette(); renderQuestion();
};

function renderQuestion() {
    const q = currentAssessment.questions[currentQIndex];
    let html = `<h3>Q${currentQIndex+1}. ${q.text}</h3><div class="options-list">`;
    if (q.type === 'mcq') {
        html += q.options.map(o => `
            <label class="option-item">
                <input type="radio" name="q" onchange="userAnswers['${q.id}'] = '${o.id}'; renderPalette();" 
                ${userAnswers[q.id] === o.id ? 'checked' : ''}> ${o.text}
            </label>
        `).join('');
    }
    html += '</div>';
    document.getElementById('question-content').innerHTML = html;
    document.getElementById('btn-prev').disabled = currentQIndex === 0;
    document.getElementById('btn-next').disabled = currentQIndex === currentAssessment.questions.length - 1;
    document.getElementById('btn-mark').textContent = marked.has(q.id) ? 'Unmark Review' : 'Mark for Review';
}

window.submitAssessment = () => {
    clearInterval(timerInterval);
    stopAntiCheat();
    let score = 0;
    currentAssessment.questions.forEach(q => {
        if (q.type === 'mcq' && userAnswers[q.id] === q.options.find(o => o.isCorrect)?.id) score += q.marks;
    });
    const attempts = getStorage('ts_attempts');
    attempts.push({ id: Date.now(), assessmentId: currentAssessment.id, studentId: DEFAULT_STUDENT.id, score });
    setStorage('ts_attempts', attempts);
    
    document.getElementById('assessment-player').classList.add('hidden');
    showToast('Submitted successfully');
    renderDashboard();
};

// --- Anti Cheat ---
function startAntiCheat() {
    isAntiCheatActive = true;
    document.body.style.userSelect = 'none';
    document.addEventListener('visibilitychange', handleVis);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('contextmenu', blockEvent);
    if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>{});
}

function stopAntiCheat() {
    isAntiCheatActive = false;
    document.body.style.userSelect = '';
    document.removeEventListener('visibilitychange', handleVis);
    window.removeEventListener('blur', handleBlur);
    document.removeEventListener('contextmenu', blockEvent);
    if (document.fullscreenElement) document.exitFullscreen();
}

function blockEvent(e) { e.preventDefault(); }
function handleVis() { if (document.hidden && isAntiCheatActive) logViolation('Tab Switch'); }
function handleBlur() { if (isAntiCheatActive) logViolation('Window Blur'); }

function logViolation(type) {
    violations++;
    const max = currentAssessment.settings.maxViolations || 3;
    const logs = getStorage('ts_violation_logs');
    logs.push({ assessmentId: currentAssessment.id, studentId: DEFAULT_STUDENT.id, type, time: new Date().toISOString() });
    setStorage('ts_violation_logs', logs);

    if (violations >= max) {
        document.getElementById('violation-msg').textContent = 'Maximum violations reached. Auto-submitting...';
        document.getElementById('violation-modal').classList.remove('hidden');
        setTimeout(() => { document.getElementById('violation-modal').classList.add('hidden'); submitAssessment(); }, 3000);
    } else {
        document.getElementById('violation-msg').textContent = `Warning ${violations}/${max}: ${type}. Do not switch tabs.`;
        document.getElementById('violation-modal').classList.remove('hidden');
    }
}

init();
