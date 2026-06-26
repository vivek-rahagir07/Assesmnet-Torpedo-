import { initTheme } from '../../context/theme.js';
import { storageService } from '../../services/storageService.js';
import { DEFAULT_FACULTY } from '../../constants/index.js';
import { showToast, escapeHTML } from './utils.js';
import { seedMockData } from './mockData.js';

let chartInstance = null;

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    seedMockData();
    storageService._set('ts_current_user', DEFAULT_FACULTY);
    
    setupNavigation();
    renderView('dashboard');
});

function setupNavigation() {
    document.querySelectorAll('.sidebar-menu li').forEach(li => {
        li.addEventListener('click', (e) => {
            document.querySelectorAll('.sidebar-menu li').forEach(item => item.classList.remove('active'));
            const target = e.currentTarget;
            target.classList.add('active');
            renderView(target.dataset.view);
        });
    });
}

function renderView(viewId) {
    const main = document.getElementById('main-content');
    
    switch(viewId) {
        case 'dashboard':
            main.innerHTML = getDashboardHTML();
            renderDashboardCharts();
            break;
        case 'create':
            main.innerHTML = getCreateAssessmentHTML();
            setupCreateForm();
            break;
        case 'assessments':
            main.innerHTML = getAssessmentsHTML();
            break;
        case 'reports':
            main.innerHTML = getReportsHTML();
            break;
        case 'settings':
            main.innerHTML = `<div class="empty-state"><i data-lucide="settings"></i><p>Platform Settings (Coming Soon)</p></div>`;
            break;
    }
    if (window.lucide) window.lucide.createIcons();
}

// --- Views HTML ---

function getDashboardHTML() {
    const assessments = storageService.getAssessments();
    const attempts = storageService.getAttempts();
    
    return `
        <div class="page-header">
            <h1>Faculty Dashboard</h1>
            <p>Overview of your assessments and student performance.</p>
        </div>
        
        <section class="dashboard-grid">
            <div class="card stat-card">
                <div class="stat-icon"><i data-lucide="list"></i></div>
                <div class="stat-info">
                    <h3>Total Assessments</h3>
                    <p>${assessments.length}</p>
                </div>
            </div>
            <div class="card stat-card">
                <div class="stat-icon"><i data-lucide="users"></i></div>
                <div class="stat-info">
                    <h3>Total Attempts</h3>
                    <p>${attempts.length}</p>
                </div>
            </div>
            <div class="card stat-card">
                <div class="stat-icon"><i data-lucide="alert-triangle"></i></div>
                <div class="stat-info">
                    <h3>Avg. Violations</h3>
                    <p>0.5</p>
                </div>
            </div>
        </section>

        <section class="card" style="margin-bottom: 2rem;">
            <h3>Performance Overview</h3>
            <div class="chart-container" style="margin-top: 1rem;">
                <canvas id="performanceChart"></canvas>
            </div>
        </section>
    `;
}

function getCreateAssessmentHTML() {
    return `
        <div class="page-header">
            <h1>Create Assessment</h1>
            <p>Configure a new AI-proctored assessment.</p>
        </div>
        
        <div class="card">
            <form id="create-form">
                <div class="form-group">
                    <label>Assessment Title</label>
                    <input type="text" class="form-control" id="c-title" required>
                </div>
                <div class="form-group">
                    <label>Description</label>
                    <textarea class="form-control" id="c-desc" rows="3"></textarea>
                </div>
                <div class="dashboard-grid" style="grid-template-columns: 1fr 1fr;">
                    <div class="form-group">
                        <label>Duration (Minutes)</label>
                        <input type="number" class="form-control" id="c-duration" value="60" required>
                    </div>
                    <div class="form-group">
                        <label>Max Violations Allowed</label>
                        <input type="number" class="form-control" id="c-violations" value="3" required>
                    </div>
                </div>
                
                <h3 style="margin: 2rem 0 1rem; border-bottom: 1px solid var(--border-color); padding-bottom: 0.5rem;">Questions</h3>
                
                <div id="questions-list" style="margin-bottom: 1.5rem;">
                    <!-- Added questions will appear here -->
                </div>
                
                <div style="display: flex; gap: 1rem; margin-bottom: 2rem;">
                    <button type="button" class="btn btn-outline" id="add-mcq"><i data-lucide="plus"></i> Add MCQ</button>
                    <button type="button" class="btn btn-outline" id="add-coding"><i data-lucide="code"></i> Add Coding</button>
                </div>
                
                <div style="display: flex; justify-content: flex-end;">
                    <button type="submit" class="btn btn-primary">Save Assessment</button>
                </div>
            </form>
        </div>
    `;
}

function getAssessmentsHTML() {
    const assessments = storageService.getAssessments();
    if (assessments.length === 0) return `<div class="empty-state">No assessments found.</div>`;
    
    let html = `
        <div class="page-header">
            <h1>Manage Assessments</h1>
        </div>
        <div class="assessments-grid">
    `;
    
    assessments.forEach(a => {
        html += `
            <div class="card">
                <h3>${escapeHTML(a.title)}</h3>
                <p style="color: var(--text-secondary); margin: 0.5rem 0;">${a.questions?.length || 0} Questions | ${a.duration} mins</p>
                <div style="margin-top: 1rem; display: flex; gap: 0.5rem;">
                    <span style="background: rgba(16, 185, 129, 0.1); color: var(--success-color); padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.75rem;">${a.status}</span>
                </div>
            </div>
        `;
    });
    
    html += `</div>`;
    return html;
}

function getReportsHTML() {
    const attempts = storageService.getAttempts();
    if (attempts.length === 0) return `<div class="empty-state">No attempts recorded yet.</div>`;
    
    let html = `
        <div class="page-header">
            <h1>Reports & Analytics</h1>
        </div>
        <div class="card" style="overflow-x: auto;">
            <table style="width: 100%; text-align: left; border-collapse: collapse;">
                <thead>
                    <tr style="border-bottom: 1px solid var(--border-color);">
                        <th style="padding: 1rem;">Student</th>
                        <th style="padding: 1rem;">Assessment</th>
                        <th style="padding: 1rem;">Score</th>
                        <th style="padding: 1rem;">Date</th>
                        <th style="padding: 1rem;">Violations</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    attempts.forEach(att => {
        const a = storageService.getAssessmentById(att.assessmentId);
        const violations = storageService.getViolations(att.assessmentId, att.studentId);
        html += `
            <tr style="border-bottom: 1px solid var(--border-color);">
                <td style="padding: 1rem;">${att.studentId}</td>
                <td style="padding: 1rem;">${a ? escapeHTML(a.title) : 'Unknown'}</td>
                <td style="padding: 1rem;">${att.score} / ${att.totalMarks}</td>
                <td style="padding: 1rem;">${new Date(att.submittedAt).toLocaleDateString()}</td>
                <td style="padding: 1rem;"><span class="${violations.length > 0 ? 'text-danger' : 'text-success'}">${violations.length}</span></td>
            </tr>
        `;
    });
    
    html += `</tbody></table></div>`;
    return html;
}

// --- Logic ---

function renderDashboardCharts() {
    const ctx = document.getElementById('performanceChart');
    if (!ctx) return;
    
    if (chartInstance) chartInstance.destroy();
    
    const isDark = document.body.classList.contains('dark-theme');
    const textColor = isDark ? '#f8fafc' : '#0f172a';
    const gridColor = isDark ? '#334155' : '#e2e8f0';

    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Assessment 1', 'Assessment 2', 'Assessment 3'],
            datasets: [{
                label: 'Average Score (%)',
                data: [75, 82, 68],
                backgroundColor: '#3b82f6',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: textColor } }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: gridColor },
                    ticks: { color: textColor }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: textColor }
                }
            }
        }
    });
}

function setupCreateForm() {
    let questions = [];
    const list = document.getElementById('questions-list');
    
    document.getElementById('add-mcq').onclick = () => {
        const qId = 'q_' + Date.now();
        questions.push({ id: qId, type: 'mcq_single', text: '', options: [], marks: 1 });
        renderCreateQuestions(questions, list);
    };
    
    document.getElementById('create-form').onsubmit = (e) => {
        e.preventDefault();
        
        const title = document.getElementById('c-title').value;
        const desc = document.getElementById('c-desc').value;
        const duration = parseInt(document.getElementById('c-duration').value);
        const maxViolations = parseInt(document.getElementById('c-violations').value);
        
        if (questions.length === 0) return showToast('Please add at least one question', 'error');
        
        // Retrieve inputs (simplified logic for mock)
        questions.forEach(q => {
            q.text = document.getElementById(`text_${q.id}`)?.value || 'Untitled Question';
            if (q.type === 'mcq_single') {
                q.options = [
                    { id: 'o1', text: document.getElementById(`opt1_${q.id}`)?.value || 'Opt 1', isCorrect: true },
                    { id: 'o2', text: document.getElementById(`opt2_${q.id}`)?.value || 'Opt 2', isCorrect: false },
                ];
            }
        });
        
        storageService.saveAssessment({
            title, description, duration, 
            settings: { maxViolations, autoSubmit: true },
            status: 'active',
            questions
        });
        
        showToast('Assessment created successfully!');
        document.querySelector('.sidebar-menu li[data-view="assessments"]').click();
    };
}

function renderCreateQuestions(questions, list) {
    list.innerHTML = '';
    questions.forEach((q, index) => {
        list.innerHTML += `
            <div style="border: 1px solid var(--border-color); padding: 1rem; margin-bottom: 1rem; border-radius: 6px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                    <strong>Question ${index + 1} (${q.type})</strong>
                </div>
                <input type="text" class="form-control" id="text_${q.id}" placeholder="Question Text" value="${q.text}" style="margin-bottom: 0.5rem;" required>
                ${q.type === 'mcq_single' ? `
                    <div style="display: flex; gap: 1rem;">
                        <input type="text" class="form-control" id="opt1_${q.id}" placeholder="Correct Option">
                        <input type="text" class="form-control" id="opt2_${q.id}" placeholder="Wrong Option">
                    </div>
                ` : '<textarea class="form-control" placeholder="Coding Problem Description"></textarea>'}
            </div>
        `;
    });
}
