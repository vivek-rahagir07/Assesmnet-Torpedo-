import { storageService } from '../../services/storageService.js';
import { showToast } from './utils.js';

export class AntiCheatSystem {
    constructor(assessmentId, studentId, maxViolations = 3, onAutoSubmit) {
        this.assessmentId = assessmentId;
        this.studentId = studentId;
        this.maxViolations = maxViolations;
        this.violations = 0;
        this.onAutoSubmit = onAutoSubmit;
        this.isActive = false;

        this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
        this.handleBlur = this.handleBlur.bind(this);
        this.handleFullscreenChange = this.handleFullscreenChange.bind(this);
        this.preventContextMenu = this.preventContextMenu.bind(this);
        this.preventCopyPaste = this.preventCopyPaste.bind(this);
        this.preventDevTools = this.preventDevTools.bind(this);
    }

    start() {
        this.isActive = true;
        this.violations = 0;
        
        // Setup listeners
        document.addEventListener('visibilitychange', this.handleVisibilityChange);
        window.addEventListener('blur', this.handleBlur);
        document.addEventListener('fullscreenchange', this.handleFullscreenChange);
        document.addEventListener('contextmenu', this.preventContextMenu);
        document.addEventListener('copy', this.preventCopyPaste);
        document.addEventListener('cut', this.preventCopyPaste);
        document.addEventListener('paste', this.preventCopyPaste);
        document.addEventListener('keydown', this.preventDevTools);
        
        // Disable text selection via CSS
        document.body.style.userSelect = 'none';

        this.requestFullscreen();
    }

    stop() {
        this.isActive = false;
        
        document.removeEventListener('visibilitychange', this.handleVisibilityChange);
        window.removeEventListener('blur', this.handleBlur);
        document.removeEventListener('fullscreenchange', this.handleFullscreenChange);
        document.removeEventListener('contextmenu', this.preventContextMenu);
        document.removeEventListener('copy', this.preventCopyPaste);
        document.removeEventListener('cut', this.preventCopyPaste);
        document.removeEventListener('paste', this.preventCopyPaste);
        document.removeEventListener('keydown', this.preventDevTools);
        
        document.body.style.userSelect = '';
        this.exitFullscreen();
    }

    logViolation(type, details) {
        if (!this.isActive) return;
        
        this.violations++;
        storageService.logViolation(this.assessmentId, this.studentId, type, details);
        
        const modal = document.getElementById('violation-modal');
        const msg = document.getElementById('violation-msg');
        
        if (this.violations >= this.maxViolations) {
            msg.textContent = `You have exceeded the maximum number of violations (${this.maxViolations}). The assessment will now be auto-submitted.`;
            modal.classList.remove('hidden');
            setTimeout(() => {
                modal.classList.add('hidden');
                this.onAutoSubmit();
            }, 3000);
        } else {
            msg.textContent = `Warning ${this.violations}/${this.maxViolations}: ${details}. Please do not switch tabs or exit fullscreen.`;
            modal.classList.remove('hidden');
        }
    }

    handleVisibilityChange() {
        if (document.hidden) {
            this.logViolation('tab_switch', 'Switched to another tab or minimized browser');
        }
    }

    handleBlur() {
        this.logViolation('window_blur', 'Clicked outside the assessment window');
    }

    handleFullscreenChange() {
        if (!document.fullscreenElement && this.isActive) {
            this.logViolation('fullscreen_exit', 'Exited fullscreen mode');
            // Try to re-enter
            setTimeout(() => this.requestFullscreen(), 1000);
        }
    }

    preventContextMenu(e) {
        e.preventDefault();
        showToast('Right-click is disabled during assessment', 'error');
    }

    preventCopyPaste(e) {
        e.preventDefault();
        showToast('Copy/Paste is disabled', 'error');
    }

    preventDevTools(e) {
        // Disable F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U
        if (
            e.key === 'F12' ||
            (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J')) ||
            (e.ctrlKey && e.key === 'U') ||
            (e.metaKey && e.altKey && e.key === 'i')
        ) {
            e.preventDefault();
            this.logViolation('devtools', 'Attempted to open Developer Tools');
        }
    }

    requestFullscreen() {
        const doc = document.documentElement;
        if (doc.requestFullscreen) doc.requestFullscreen();
        else if (doc.webkitRequestFullscreen) doc.webkitRequestFullscreen();
        else if (doc.msRequestFullscreen) doc.msRequestFullscreen();
    }

    exitFullscreen() {
        if (document.fullscreenElement) {
            if (document.exitFullscreen) document.exitFullscreen();
            else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
            else if (document.msExitFullscreen) document.msExitFullscreen();
        }
    }
}
