// Orquestador principal de StudyForge Pro
import { getState, importStateJSON } from './store.js';
import { initEditor } from './modules/editor.js';
import { initStudy, flipStudyCard, rateStudyCard } from './modules/study.js';
import { initPomodoro } from './modules/pomodoro.js';
import { initNotes } from './modules/notes.js';
import { initAnalytics } from './modules/analytics.js';
import { downloadFile, showToast } from './utils.js';

let currentTab = 'editor';

function switchTab(tabId) {
    currentTab = tabId;
    const tabs = ['editor', 'study', 'pomodoro', 'notes', 'analytics'];
    tabs.forEach(t => {
        const sec = document.getElementById(`section-${t}`);
        if (sec) sec.classList.toggle('hidden', t !== tabId);

        const navBtn = document.getElementById(`nav-${t}`);
        if (navBtn) {
            navBtn.classList.toggle('bg-sky-600', t === tabId);
            navBtn.classList.toggle('text-white', t === tabId);
            navBtn.classList.toggle('text-slate-400', t !== tabId);
        }
    });

    document.querySelectorAll('.mob-tab').forEach(b => {
        const active = b.dataset.tab === tabId;
        b.classList.toggle('bg-sky-600', active);
        b.classList.toggle('text-white', active);
        b.classList.toggle('bg-slate-800', !active);
        b.classList.toggle('text-slate-300', !active);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    if (window.lucide) window.lucide.createIcons();

    document.querySelectorAll('[data-tab]').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Atajos de teclado en modo Estudio
    document.addEventListener('keydown', (e) => {
        if (currentTab !== 'study') return;
        const tag = (e.target.tagName || '').toLowerCase();
        if (['input', 'textarea', 'select'].includes(tag)) return;

        if (e.code === 'Space') {
            e.preventDefault();
            flipStudyCard();
        } else if (e.key === '1') rateStudyCard(1);
        else if (e.key === '2') rateStudyCard(3);
        else if (e.key === '3') rateStudyCard(4);
        else if (e.key === '4') rateStudyCard(5);
    });

    // Exportar / Importar Backup JSON
    document.getElementById('btn-global-export').addEventListener('click', () => {
        downloadFile(JSON.stringify(getState(), null, 2), 'studyforge_backup.json', 'application/json');
        showToast('Backup JSON descargado.', 'success');
    });

    document.getElementById('global-import-input').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            const text = await file.text();
            importStateJSON(text);
            showToast('Backup restaurado correctamente.', 'success');
        } catch (err) {
            showToast('Error: archivo JSON inválido.', 'error');
            console.error(err);
        }
        e.target.value = '';
    });

    initEditor();
    initStudy();
    initPomodoro();
    initNotes();
    initAnalytics();
});
