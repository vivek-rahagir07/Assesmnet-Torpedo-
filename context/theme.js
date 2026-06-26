import { storageService } from '../services/storageService.js';

export function initTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    const currentTheme = storageService.getTheme();
    
    document.body.className = currentTheme;

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const isDark = document.body.classList.contains('dark-theme');
            const newTheme = isDark ? 'light-theme' : 'dark-theme';
            
            document.body.className = newTheme;
            storageService.setTheme(newTheme);
            
            // Re-render lucide icon if needed, though moon works for both as a toggle
            // Optional: toggle icon between moon and sun
            const icon = themeToggle.querySelector('i');
            if (icon) {
                icon.setAttribute('data-lucide', isDark ? 'moon' : 'sun');
                if (window.lucide) {
                    window.lucide.createIcons({
                        icons: {
                            Moon: window.lucide.icons.Moon,
                            Sun: window.lucide.icons.Sun
                        },
                        nameAttr: 'data-lucide',
                        attrs: {
                            class: 'lucide'
                        }
                    });
                }
            }
        });
    }
}
