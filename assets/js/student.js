import { initTheme } from '../../context/theme.js';
import { storageService } from '../../services/storageService.js';
import { DEFAULT_STUDENT } from '../../constants/index.js';
import { showToast, escapeHTML } from './utils.js';
import { AntiCheatSystem } from './antiCheat.js';
import { seedMockData } from './mockData.js';

let currentAssessment = null;
let currentQuestionIndex = 0;
let userAnswers = {}; // qId -> optionId or array
let markedForReview = new Set();
let timerInterval = null;
let timeRemaining = 0;
let antiCheat = null;

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    seedMockData();
    storageService._set('ts_current_user', DEFAULT_STUDENT);
    
    renderDashboard();
    setupModals();
});

function renderDashboard() {
    const assessments = storageService.getAssessments();
    const attempts = storageService.getAttemptsByStudent(DEFAULT_STUDENT.id);
    
    // Stats
    const active = assessments.filter(a => a.status === 'active');
    document.getElementById('available-list').innerHTML = '';
    document.getElementById('completed-list').innerHTML = '';
    
    document.getElementById('active-count').textContent = active.length;
    document.getElementById('completed-count').textContent = attempts.length;
    
    // Render available
    active.forEach(a => {
        const hasAttempted = attempts.some(att => att.assessmentId === a.id);
        if (hasAttempted) return; // Skip if already done
        
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <h3>${escapeHTML(a.title)}</h3>
            <p style="color: var(--text-secondary); margin: 0.5rem 0;">${escapeHTML(a.description)}</p>
            <div style="display: flex; gap: 1rem; margin-bottom: 1rem; font-size: 0.875rem;">
                <span><i data-lucide="clock"></i> ${a.duration} mins</span>
                <span><i data-lucide="file-question"></i> ${a.questions?.length || 0} Qs</span>
            </div>
            <button class="btn btn-primary" onclick="window.startAssessment('${a.id}')">Start Assessment</button>
        `;
        document.getElementById('available-list').appendChild(card);
    });
    
    // Render completed
    attempts.forEach(att => {
        const a = storageService.getAssessmentById(att.assessmentId);
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <h3>${a ? escapeHTML(a.title) : 'Unknown'}</h3>
            <p style="color: var(--text-secondary); margin: 0.5rem 0;">Score: ${att.score} / ${att.totalMarks}</p>
            <p style="font-size: 0.875rem;">Submitted: ${new Date(att.submittedAt).toLocaleDateString()}</p>
        `;
        document.getElementById('completed-list').appendChild(card);
    });
    
    if (window.lucide) window.lucide.createIcons();
}

// --- Player Logic ---
window.startAssessment = (id) => {
    currentAssessment = storageService.getAssessmentById(id);
    if (!currentAssessment) return showToast('Assessment not found', 'error');
    
    document.getElementById('assessment-player').classList.remove('hidden');
    document.getElementById('player-assessment-title').textContent = currentAssessment.title;
    
    currentQuestionIndex = 0;
    userAnswers = {};
    markedForReview.clear();
    
    timeRemaining = (currentAssessment.duration || 60) * 60;
    startTimer();
    
    antiCheat = new AntiCheatSystem(
        currentAssessment.id, 
        DEFAULT_STUDENT.id, 
        currentAssessment.settings?.maxViolations || 3,
        autoSubmit
    );
    antiCheat.start();
    
    renderPalette();
    renderQuestion();
};

function startTimer() {
    const timerEl = document.getElementById('player-timer');
    timerInterval = setInterval(() => {
        timeRemaining--;
        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            autoSubmit();
        } else {
            const h = Math.floor(timeRemaining / 3600).toString().padStart(2, '0');
            const m = Math.floor((timeRemaining % 3600) / 60).toString().padStart(2, '0');
            const s = (timeRemaining % 60).toString().padStart(2, '0');
            timerEl.textContent = `${h}:${m}:${s}`;
        }
    }, 1000);
}

function renderPalette() {
    const grid = document.getElementById('palette-grid');
    grid.innerHTML = '';
    
    currentAssessment.questions.forEach((q, idx) => {
        const btn = document.createElement('button');
        btn.className = 'palette-btn';
        btn.textContent = idx + 1;
        
        if (idx === currentQuestionIndex) btn.classList.add('active');
        if (userAnswers[q.id]) btn.classList.add('answered');
        if (markedForReview.has(q.id)) btn.classList.add('marked');
        
        btn.onclick = () => {
            currentQuestionIndex = idx;
            renderPalette();
            renderQuestion();
        };
        grid.appendChild(btn);
    });
}

function renderQuestion() {
    const q = currentAssessment.questions[currentQuestionIndex];
    const container = document.getElementById('question-content');
    
    let optionsHtml = '';
    if (q.type === 'mcq_single') {
        optionsHtml = q.options.map(o => `
            <label class="option-item">
                <input type="radio" name="q_${q.id}" value="${o.id}" 
                    ${userAnswers[q.id] === o.id ? 'checked' : ''}
                    onchange="window.saveAnswer('${q.id}', '${o.id}')">
                <span>${escapeHTML(o.text)}</span>
            </label>
        `).join('');
    }
    
    container.innerHTML = `
        <div class="question-text">
            <strong>Q${currentQuestionIndex + 1}.</strong> ${escapeHTML(q.text)}
            <span style="float: right; font-size: 0.875rem; color: var(--text-secondary)">[${q.marks} Marks]</span>
        </div>
        <div class="options-list">
            ${optionsHtml}
        </div>
    `;
    
    document.getElementById('btn-prev').disabled = currentQuestionIndex === 0;
    document.getElementById('btn-next').disabled = currentQuestionIndex === currentAssessment.questions.length - 1;
    document.getElementById('btn-mark').textContent = markedForReview.has(q.id) ? 'Unmark Review' : 'Mark for Review';
}

window.saveAnswer = (qId, optionId) => {
    userAnswers[qId] = optionId;
    renderPalette();
};

document.getElementById('btn-prev').onclick = () => {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        renderPalette();
        renderQuestion();
    }
};

document.getElementById('btn-next').onclick = () => {
    if (currentQuestionIndex < currentAssessment.questions.length - 1) {
        currentQuestionIndex++;
        renderPalette();
        renderQuestion();
    }
};

document.getElementById('btn-mark').onclick = () => {
    const qId = currentAssessment.questions[currentQuestionIndex].id;
    if (markedForReview.has(qId)) {
        markedForReview.delete(qId);
    } else {
        markedForReview.add(qId);
    }
    renderPalette();
    renderQuestion();
};

document.getElementById('btn-submit-assessment').onclick = () => {
    if (confirm('Are you sure you want to submit?')) {
        submitAssessment();
    }
};

function autoSubmit() {
    showToast('Assessment auto-submitted due to time limit or violations.', 'warning');
    submitAssessment();
}

function submitAssessment() {
    clearInterval(timerInterval);
    if (antiCheat) antiCheat.stop();
    
    // Calculate score
    let score = 0;
    let totalMarks = 0;
    
    currentAssessment.questions.forEach(q => {
        totalMarks += q.marks;
        if (q.type === 'mcq_single') {
            const correctOpt = q.options.find(o => o.isCorrect);
            if (userAnswers[q.id] === correctOpt.id) {
                score += q.marks;
            }
        }
    });
    
    const attempt = {
        assessmentId: currentAssessment.id,
        studentId: DEFAULT_STUDENT.id,
        answers: userAnswers,
        score,
        totalMarks,
        timeSpent: (currentAssessment.duration * 60) - timeRemaining
    };
    
    storageService.saveAttempt(attempt);
    document.getElementById('assessment-player').classList.add('hidden');
    showToast('Assessment submitted successfully!');
    renderDashboard();
}

function setupModals() {
    // Tab switching
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.tab-button').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            e.target.classList.add('active');
            document.getElementById(e.target.dataset.target).classList.add('active');
        });
    });
    
    document.getElementById('btn-dismiss-violation').onclick = () => {
        document.getElementById('violation-modal').classList.add('hidden');
    };
}
