export function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icon = type === 'success' ? 'check-circle' : 'alert-circle';
    
    toast.innerHTML = `
        <i data-lucide="${icon}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    if (window.lucide) {
        window.lucide.createIcons({ root: toast });
    }

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

export function escapeHTML(str) {
    const div = document.createElement('div');
    div.innerText = str;
    return div.innerHTML;
}

export function generateId() {
    return Math.random().toString(36).substr(2, 9);
}
