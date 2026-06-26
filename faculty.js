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

// --- Core Views ---
window.setView = (view) => {
    document.querySelectorAll('.sidebar-menu li').forEach(li => li.classList.remove('active'));
    event.currentTarget?.classList?.add('active');
    const main = document.getElementById('main-content');
    
    if (view === 'dashboard') {
        const a = getStorage('ts_assessments').length;
        const att = getStorage('ts_attempts').length;
        main.innerHTML = `
            <h1 style="margin-bottom:1.5rem; font-weight:800; color:var(--primary-color);">Faculty Dashboard</h1>
            <div style="display:flex; gap:1.5rem;">
                <div class="card" style="flex:1">
                    <h3 style="color:var(--text-secondary); font-size:0.875rem; font-weight:600; text-transform:uppercase; letter-spacing:0.05em;">Total Assessments</h3>
                    <p style="font-size:2.5rem; font-weight:800; color:var(--primary-color); margin-top:0.5rem;">${a}</p>
                </div>
                <div class="card" style="flex:1">
                    <h3 style="color:var(--text-secondary); font-size:0.875rem; font-weight:600; text-transform:uppercase; letter-spacing:0.05em;">Total Attempts</h3>
                    <p style="font-size:2.5rem; font-weight:800; color:var(--primary-color); margin-top:0.5rem;">${att}</p>
                </div>
            </div>
        `;
    } else if (view === 'assessments') {
        const assessments = getStorage('ts_assessments');
        main.innerHTML = `<h1 style="margin-bottom:1.5rem; font-weight:800; color:var(--primary-color);">Manage Assessments</h1>` + 
            assessments.map(a => `<div class="card" style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <h3 style="font-weight:700;">${a.title}</h3>
                    <p style="color:var(--text-secondary); font-size:0.875rem; margin-top:0.25rem;">Type: <strong style="text-transform:uppercase;">${a.type}</strong> | ${a.duration} mins | ${a.questions?.length || 0} Questions</p>
                </div>
                <span style="background:#dcfce7; color:#166534; padding:0.25rem 0.75rem; border-radius:999px; font-size:0.75rem; font-weight:600;">Active</span>
            </div>`).join('');
    } else if (view === 'reports') {
        const attempts = getStorage('ts_attempts');
        const assessments = getStorage('ts_assessments');
        const violations = getStorage('ts_violation_logs');
        main.innerHTML = `<h1 style="margin-bottom:1.5rem; font-weight:800; color:var(--primary-color);">Student Reports</h1>` + 
            attempts.map(att => {
                const a = assessments.find(x => x.id === att.assessmentId);
                const vCount = violations.filter(v => v.assessmentId === att.assessmentId && v.studentId === att.studentId).length;
                return `<div class="card">
                    <h3 style="font-weight:700; margin-bottom:0.5rem;">Assessment: ${a ? a.title : 'Unknown'}</h3>
                    <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:1rem; font-size:0.875rem;">
                        <div><strong style="color:var(--text-secondary); display:block;">Student ID</strong>${att.studentId}</div>
                        <div><strong style="color:var(--text-secondary); display:block;">Score</strong><span style="color:var(--primary-color); font-weight:700;">${att.score}</span></div>
                        <div><strong style="color:var(--text-secondary); display:block;">Violations</strong><span style="color:${vCount > 0 ? 'var(--danger-color)' : 'var(--success-color)'}; font-weight:700;">${vCount}</span></div>
                    </div>
                </div>`;
            }).join('');
    }
    lucide.createIcons();
};

// --- Create Modal Logic ---
window.openCreateModal = () => {
    document.getElementById('create-modal-overlay').classList.add('active');
    setCreateType('mcq');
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
    if (currentType === 'coding') {
        // For coding, adding means adding a test case (simplified here)
        return;
    }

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
                    <label>Negative Mark penalty</label>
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
                        <select id="code-lang" class="form-control"><option>JavaScript</option><option>Python</option></select>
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
    const duration = parseInt(document.getElementById('cfg-duration').value) || 60;
    const violations = parseInt(document.getElementById('cfg-escapes').value) || 3;
    
    let finalQs = [];
    let title = `New ${currentType.toUpperCase()} Assessment`; // Mock title since screenshot didn't show one explicitly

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
        duration: duration,
        status: 'active',
        settings: { maxViolations: violations },
        questions: finalQs
    });
    setStorage('ts_assessments', assessments);
    
    showToast('Assessment published successfully!');
    closeCreateModal();
    setView('assessments');
    
    // Highlight Manage Assessment tab
    document.querySelectorAll('.sidebar-menu li').forEach(li => li.classList.remove('active'));
    document.querySelector('.sidebar-menu li:nth-child(3)').classList.add('active');
};

// Init
setView('dashboard');
document.querySelector('.sidebar-menu li').classList.add('active');
