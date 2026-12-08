export function showToast(msg, color = '#b8bb26') {
    const box = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'px-4 py-2 rounded-xl bg-[#282828]/95 border text-xs font-bold shadow-xl transition-all duration-300';
    el.style.borderColor = color;
    el.style.color = '#fbf1c7';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(8px)';
    }, 2200);
    setTimeout(() => el.remove(), 2600);
}
