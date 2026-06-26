import { STORAGE_KEYS } from '../constants/index.js';

class StorageService {
    _get(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.error(`Error reading ${key} from localStorage`, error);
            return defaultValue;
        }
    }

    _set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            console.error(`Error writing ${key} to localStorage`, error);
        }
    }

    // --- Assessments ---
    getAssessments() {
        return this._get(STORAGE_KEYS.ASSESSMENTS, []);
    }

    saveAssessment(assessment) {
        const assessments = this.getAssessments();
        assessment.id = assessment.id || 'a_' + Date.now();
        assessment.createdAt = assessment.createdAt || new Date().toISOString();
        assessments.push(assessment);
        this._set(STORAGE_KEYS.ASSESSMENTS, assessments);
        return assessment;
    }

    updateAssessment(updatedAssessment) {
        let assessments = this.getAssessments();
        assessments = assessments.map(a => a.id === updatedAssessment.id ? updatedAssessment : a);
        this._set(STORAGE_KEYS.ASSESSMENTS, assessments);
    }

    getAssessmentById(id) {
        return this.getAssessments().find(a => a.id === id);
    }

    // --- Attempts (Student Results) ---
    getAttempts() {
        return this._get(STORAGE_KEYS.ATTEMPTS, []);
    }

    saveAttempt(attempt) {
        const attempts = this.getAttempts();
        attempt.id = attempt.id || 'att_' + Date.now();
        attempt.submittedAt = attempt.submittedAt || new Date().toISOString();
        attempts.push(attempt);
        this._set(STORAGE_KEYS.ATTEMPTS, attempts);
        return attempt;
    }

    getAttemptsByStudent(studentId) {
        return this.getAttempts().filter(a => a.studentId === studentId);
    }

    getAttemptsByAssessment(assessmentId) {
        return this.getAttempts().filter(a => a.assessmentId === assessmentId);
    }

    // --- Violations ---
    logViolation(assessmentId, studentId, type, details) {
        const logs = this._get(STORAGE_KEYS.VIOLATION_LOGS, []);
        logs.push({
            id: 'v_' + Date.now(),
            assessmentId,
            studentId,
            type,
            details,
            timestamp: new Date().toISOString()
        });
        this._set(STORAGE_KEYS.VIOLATION_LOGS, logs);
    }

    getViolations(assessmentId, studentId) {
        return this._get(STORAGE_KEYS.VIOLATION_LOGS, []).filter(v => 
            v.assessmentId === assessmentId && v.studentId === studentId
        );
    }

    // --- Theme ---
    getTheme() {
        return this._get(STORAGE_KEYS.THEME, 'light-theme');
    }

    setTheme(themeName) {
        this._set(STORAGE_KEYS.THEME, themeName);
    }
}

export const storageService = new StorageService();
