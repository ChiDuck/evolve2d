export function openModal(title, bodyHtml, actions = []) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    const actEl = document.getElementById('modal-actions');
    actEl.innerHTML = '';
    actions.forEach(a => {
        const btn = document.createElement('button');
        btn.className = `${a.cls || 'game-btn'} px-4 py-2 rounded-xl text-xs font-bold`;
        btn.textContent = a.label;
        btn.onclick = a.onClick;
        actEl.appendChild(btn);
    });
    document.getElementById('modal-overlay').classList.remove('hidden');
}

export function closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
}
