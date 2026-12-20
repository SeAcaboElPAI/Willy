// Utilidades compartidas: IDs, escape HTML, Markdown ligero, descargas y toasts
export function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function todayISO() {
    const d = new Date();
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 10);
}

export function escapeHTML(str = '') {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function renderRichText(raw = '') {
    let html = escapeHTML(raw);
    html = html.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-mono text-[0.9em]">$1</code>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong class="text-white font-bold">$1</strong>');
    html = html.replace(/\*([^*]+)\*/g, '<em class="italic text-slate-200">$1</em>');
    html = html.replace(/\n/g, '<br>');
    return html;
}

export function renderClozeFront(raw = '') {
    const escaped = renderRichText(raw);
    return escaped.replace(/\{\{c\d+::(.*?)\}\}/gi, '<span class="cloze-blank">[...]</span>');
}

export function renderClozeBack(raw = '') {
    const escaped = renderRichText(raw);
    return escaped.replace(/\{\{c\d+::(.*?)\}\}/gi, '<span class="cloze-revealed">$1</span>');
}

export function downloadFile(content, filename, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

export function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'fixed bottom-5 right-5 z-[120] flex flex-col gap-2 max-w-sm';
        document.body.appendChild(container);
    }
    const styles = {
        info: 'bg-slate-800/95 border-slate-600 text-slate-100',
        success: 'bg-emerald-950/95 border-emerald-500/70 text-emerald-100',
        warn: 'bg-amber-950/95 border-amber-500/70 text-amber-100',
        error: 'bg-rose-950/95 border-rose-500/70 text-rose-100'
    };
    const el = document.createElement('div');
    el.className = `px-4 py-2.5 rounded-xl border shadow-2xl text-xs font-medium backdrop-blur-md animate-fade-in ${styles[type] || styles.info}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s ease';
        setTimeout(() => el.remove(), 260);
    }, 3000);
}

export function playChime() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        [523.25, 659.25, 783.99].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.14);
            gain.gain.setValueAtTime(0.001, now + i * 0.14);
            gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.14 + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.5);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + i * 0.14);
            osc.stop(now + i * 0.14 + 0.55);
        });
    } catch {
        // Silencioso si el navegador bloquea audio sin interacción
    }
}
