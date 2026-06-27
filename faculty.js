function getStorage(key) { return JSON.parse(localStorage.getItem(key) || '[]'); }
function setStorage(key, data) { localStorage.setItem(key, JSON.stringify(data)); }
function showToast(msg) {
    const toast = document.createElement('div');
    toast.className = 'toast'; toast.innerHTML = `<i data-lucide="check-circle"></i> ${msg}`;
    document.getElementById('toast-container').appendChild(toast);
    lucide.createIcons();
    setTimeout(() => toast.remove(), 3000);
}

let currentType = 'mcq';
let questionsList = [];

// Initialize Dashboard Stats
function updateStats() {
    const assessments = getStorage('ts_assessments');
    const attempts = getStorage('ts_attempts');
    const activeCount = assessments.filter(a => a.status === 'active').length;
    const draftsCount = assessments.filter(a => a.status === 'draft').length;
    const totalCount = assessments.length;
    const attemptsCount = attempts.length;
    
    // Calculate average risk (mock logic: violations / attempts)
    const violations = getStorage('ts_violation_logs');
    let risk = 0;
    if (attemptsCount > 0) {
        risk = Math.min(Math.round((violations.length / attemptsCount) * 100), 100);
    }

    const statsRow = document.getElementById('dashboard-stats');
    if(statsRow) {
        statsRow.innerHTML = `
            <div class="stat-card stat-total">
                <h4>Total Exams</h4>
                <div class="val">${totalCount}</div>
                <div class="desc"><i data-lucide="database"></i> Repository</div>
            </div>
            <div class="stat-card stat-active">
                <h4>Active Now</h4>
                <div class="val">${activeCount}</div>
                <div class="desc"><i data-lucide="activity"></i> Real-time running</div>
            </div>
            <div class="stat-card stat-drafts">
                <h4>Drafts</h4>
                <div class="val">${draftsCount}</div>
                <div class="desc"><i data-lucide="edit-3"></i> Edit mode</div>
            </div>
            <div class="stat-card stat-attempts">
                <h4>Total Attempts</h4>
                <div class="val">${attemptsCount}</div>
                <div class="desc"><i data-lucide="users"></i> Finished papers</div>
            </div>
            <div class="stat-card stat-risk">
                <h4>Average Proctor Risk</h4>
                <div class="val">${risk}%</div>
                <div class="desc"><i data-lucide="alert-triangle"></i> Violation alerts</div>
            </div>
        `;
        lucide.createIcons();
    }
}

window.switchView = (view) => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`tab-${view}`).classList.add('active');
    
    const main = document.getElementById('main-content');
    
    if (view === 'assessments') {
        const assessments = getStorage('ts_assessments');
        
        let gridHtml = assessments.map(a => {
            const iconMap = { mcq: 'check-square', case: 'book-open', coding: 'terminal' };
            const typeMap = { mcq: 'MCQ', case: 'CASE', coding: 'CODE' };
            const tag = a.tag || 'GENERAL';
            const isActive = a.status === 'active';
            
            return `
            <div class="a-card">
                <div class="a-body">
                    <div class="a-header">
                        <span class="a-tag">${tag}</span>
                        <div class="a-status ${isActive ? 'active' : 'draft'}">
                            <div class="dot"></div> ${isActive ? 'Active' : 'Draft'}
                        </div>
                    </div>
                    <h3 class="a-title">${a.title}</h3>
                    <p class="a-desc">${a.description || 'No description provided.'}</p>
                    
                    <div class="a-meta-box">
                        <div class="a-type"><i data-lucide="${iconMap[a.type]}"></i> ${typeMap[a.type]}</div>
                        <div class="a-qcount">Questions: <strong>${a.questions?.length || 0}</strong></div>
                    </div>
                </div>
                <div class="a-footer">
                    <div class="a-time"><i data-lucide="clock"></i> ${a.duration} mins</div>
                    <div class="a-actions">
                        <button class="btn-icon"><i data-lucide="eye"></i></button>
                        <button class="btn-icon danger" onclick="deleteAssessment('${a.id}')"><i data-lucide="trash-2"></i></button>
                    </div>
                </div>
            </div>
            `;
        }).join('');

        if(assessments.length === 0) {
            gridHtml = `<div style="grid-column: 1 / -1; text-align:center; padding: 4rem; color: var(--text-secondary);">No assessments found. Create one to get started.</div>`;
        }

        main.innerHTML = `
            <div class="section-header">
                <h2>Active & Draft Evaluations</h2>
                <p>Showing automatic list from Storage Service</p>
            </div>
            <div class="assessments-grid">
                ${gridHtml}
            </div>
        `;
    } else if (view === 'reports') {
        main.innerHTML = `<div class="section-header"><h2>Reports & Grading</h2></div><p style="color:var(--text-secondary);">Student reports and detailed grading will appear here.</p>`;
    } else if (view === 'analytics') {
        main.innerHTML = `<div class="section-header"><h2>Interactive Analytics</h2></div><p style="color:var(--text-secondary);">Charts and insights will appear here.</p>`;
    }
    lucide.createIcons();
};

window.deleteAssessment = (id) => {
    if(confirm('Are you sure you want to delete this assessment?')) {
        let assessments = getStorage('ts_assessments');
        assessments = assessments.filter(a => a.id !== id);
        setStorage('ts_assessments', assessments);
        updateStats();
        switchView('assessments');
        showToast('Assessment deleted');
    }
};

// --- Create Modal Logic ---
window.openCreateModal = () => {
    document.getElementById('create-modal-overlay').classList.add('active');
    setCreateType('mcq');
    document.getElementById('cfg-title').value = '';
    document.getElementById('cfg-desc').value = '';
    document.getElementById('cfg-tag').value = '';
};

window.closeCreateModal = () => {
    document.getElementById('create-modal-overlay').classList.remove('active');
};

window.setCreateType = (type) => {
    currentType = type;
    document.querySelectorAll('.type-card').forEach(c => c.classList.remove('active'));
    document.getElementById('type-' + type).classList.add('active');
    
    questionsList = [];
    renderBuilder();
};

window.toggleCheckboxBg = (el) => {
    const parent = el.closest('.checkbox-card');
    if (el.checked) parent.classList.add('checked');
    else parent.classList.remove('checked');
};

function renderBuilder() {
    const container = document.getElementById('builder-container');
    
    let headerTitle = '';
    let addBtn = '';
    
    if (currentType === 'mcq') {
        headerTitle = 'MCQ Question Bank Generator';
        addBtn = `<button class="btn btn-dark" onclick="addQuestionUI()"><i data-lucide="plus"></i> Add Question</button>`;
    } else if (currentType === 'case') {
        headerTitle = 'Case Study Content & Questions';
        addBtn = `<button class="btn btn-dark" onclick="addQuestionUI()"><i data-lucide="plus"></i> Add Case Question</button>`;
    } else if (currentType === 'coding') {
        headerTitle = 'Coding Problem Configurator';
        addBtn = `<button class="btn btn-dark" onclick="addQuestionUI()"><i data-lucide="plus"></i> Add Test Case</button>`;
    }

    container.innerHTML = `
        <div class="builder-header">
            <h4>${headerTitle}</h4>
            ${addBtn}
        </div>
        ${currentType === 'case' ? `
            <div class="form-group">
                <label>Case Study Scenario *</label>
                <textarea id="case-scenario" class="form-control" rows="4" placeholder="Enter the rich text case study scenario..."></textarea>
            </div>
        ` : ''}
        <div id="questions-wrapper"></div>
    `;
    
    if (currentType === 'mcq' || currentType === 'case') {
        addQuestionUI(); // Add initial question
    } else if (currentType === 'coding') {
        renderCodingUI();
    }
    lucide.createIcons();
}

window.addQuestionUI = () => {
    if (currentType === 'coding') return; // Handled separately

    const id = 'q_' + Date.now();
    questionsList.push(id);
    
    const wrapper = document.getElementById('questions-wrapper');
    const box = document.createElement('div');
    box.className = 'q-box';
    box.id = 'box_' + id;
    box.innerHTML = `
        <button class="q-delete" onclick="removeQuestion('${id}')"><i data-lucide="trash-2"></i></button>
        <div class="form-row">
            <div class="form-col">
                <div class="form-group">
                    <label>Question Text *</label>
                    <input type="text" id="text_${id}" class="form-control" placeholder="Question prompt">
                </div>
            </div>
            <div class="form-col-small">
                <div class="form-group">
                    <label>Marks weightage</label>
                    <input type="number" id="marks_${id}" class="form-control" value="2.0" step="0.5">
                </div>
            </div>
            <div class="form-col-small">
                <div class="form-group">
                    <label>Negative penalty</label>
                    <input type="number" id="neg_${id}" class="form-control" value="0.5" step="0.1">
                </div>
            </div>
        </div>
        <div class="form-row">
            <div class="form-col"><div class="form-group"><label>Option A *</label><input type="text" id="optA_${id}" class="form-control" placeholder="Option A"></div></div>
            <div class="form-col"><div class="form-group"><label>Option B *</label><input type="text" id="optB_${id}" class="form-control" placeholder="Option B"></div></div>
            <div class="form-col"><div class="form-group"><label>Option C</label><input type="text" id="optC_${id}" class="form-control" placeholder="Option C"></div></div>
            <div class="form-col"><div class="form-group"><label>Option D</label><input type="text" id="optD_${id}" class="form-control" placeholder="Option D"></div></div>
        </div>
        <div class="form-group" style="margin-bottom:0;">
            <label>Correct Answer Key (Matches option text precisely) *</label>
            <input type="text" id="ans_${id}" class="form-control" placeholder="Type the correct option value">
        </div>
    `;
    wrapper.appendChild(box);
    lucide.createIcons();
};

window.removeQuestion = (id) => {
    questionsList = questionsList.filter(q => q !== id);
    document.getElementById('box_' + id).remove();
};

function renderCodingUI() {
    const wrapper = document.getElementById('questions-wrapper');
    const id = 'q_coding_1';
    questionsList = [id];
    
    wrapper.innerHTML = `
        <div class="q-box" id="box_${id}">
            <div class="form-group">
                <label>Problem Statement *</label>
                <textarea id="code-prob" class="form-control" rows="3" placeholder="Define the problem..."></textarea>
            </div>
            <div class="form-row">
                <div class="form-col">
                    <div class="form-group">
                        <label>Allowed Language</label>
                        <select id="code-lang" class="form-control"><option>Python</option><option>JavaScript</option><option>Java</option></select>
                    </div>
                </div>
                <div class="form-col">
                    <div class="form-group"><label>Marks weightage</label><input type="number" id="code-marks" class="form-control" value="10"></div>
                </div>
            </div>
        </div>
    `;
}

window.publishAssessment = () => {
    const title = document.getElementById('cfg-title').value || `New ${currentType.toUpperCase()} Assessment`;
    const tag = document.getElementById('cfg-tag').value || 'GENERAL';
    const desc = document.getElementById('cfg-desc').value || '';
    const duration = parseInt(document.getElementById('cfg-duration').value) || 60;
    const violations = parseInt(document.getElementById('cfg-escapes').value) || 3;
    const isActive = document.getElementById('cfg-active').checked;
    
    let finalQs = [];

    if (currentType === 'mcq' || currentType === 'case') {
        finalQs = questionsList.map(id => {
            const text = document.getElementById(`text_${id}`).value;
            const ans = document.getElementById(`ans_${id}`).value;
            const marks = parseFloat(document.getElementById(`marks_${id}`).value) || 2;
            return {
                id, type: 'mcq', marks, text,
                options: [
                    { id: 'oA', text: document.getElementById(`optA_${id}`).value, isCorrect: document.getElementById(`optA_${id}`).value === ans },
                    { id: 'oB', text: document.getElementById(`optB_${id}`).value, isCorrect: document.getElementById(`optB_${id}`).value === ans },
                    { id: 'oC', text: document.getElementById(`optC_${id}`).value, isCorrect: document.getElementById(`optC_${id}`).value === ans },
                    { id: 'oD', text: document.getElementById(`optD_${id}`).value, isCorrect: document.getElementById(`optD_${id}`).value === ans }
                ]
            };
        });
    } else if (currentType === 'coding') {
        finalQs = [{
            id: 'q_coding_1', type: 'coding',
            marks: parseInt(document.getElementById('code-marks')?.value) || 10,
            text: document.getElementById('code-prob')?.value || ''
        }];
    }

    const assessments = getStorage('ts_assessments');
    assessments.push({
        id: 'a_' + Date.now(),
        type: currentType,
        title: title,
        tag: tag,
        description: desc,
        duration: duration,
        status: isActive ? 'active' : 'draft',
        settings: { maxViolations: violations },
        questions: finalQs
    });
    setStorage('ts_assessments', assessments);
    
    showToast('Assessment saved successfully!');
    closeCreateModal();
    updateStats();
    switchView('assessments');
};

// Seed mock data if empty for demo
if (getStorage('ts_assessments').length === 0) {
    setStorage('ts_assessments', [
        {
            id: 'a_demo1', type: 'mcq', title: 'Mid-Term Python and Logic Test', tag: 'COMPUTER SCIENCE',
            description: 'Proctored mid-term examining base list loops, syntax constraints, and algorithm structure.',
            duration: 30, status: 'active', questions: [{}, {}, {}]
        },
        {
            id: 'a_demo2', type: 'case', title: 'Systems Architecture Case Study', tag: 'SOFTWARE ENGINEERING',
            description: 'A comprehensive design problem of a financial tech backend supporting high concurrency transactions.',
            duration: 45, status: 'active', questions: [{}, {}]
        },
        {
            id: 'a_demo3', type: 'coding', title: 'Advanced Algorithm Optimization', tag: 'ALGORITHMS',
            description: 'Write code to optimize arrays structure and compute fast targets under 1 second constraints.',
            duration: 60, status: 'active', questions: [{}]
        }
    ]);
}

// Init
updateStats();
switchView('assessments');
