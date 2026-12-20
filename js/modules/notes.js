// Módulo: Apuntes Rápidos & Conversor a Flashcards con un clic
import { getState, saveState, subscribe } from '../store.js';
import { uid, escapeHTML, showToast } from '../utils.js';

let activeNoteId = null;

function renderNotesList() {
    const st = getState();
    const list = document.getElementById('notes-list');
    if (!st.notes.length) {
        list.innerHTML = `<div class="text-xs text-slate-500 p-3 text-center">Sin notas todavía.</div>`;
        return;
    }
    list.innerHTML = st.notes.map(n => `
        <button data-note-id="${n.id}" class="w-full text-left p-3 rounded-xl border transition ${n.id === activeNoteId ? 'bg-sky-600/20 border-sky-500/50 text-white' : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'}">
            <div class="text-xs font-semibold truncate">${escapeHTML(n.title || 'Sin título')}</div>
            <div class="text-[10px] text-slate-500 truncate mt-0.5">${escapeHTML((n.content || '').slice(0, 60))}</div>
        </button>
    `).join('');

    list.querySelectorAll('[data-note-id]').forEach(btn => {
        btn.addEventListener('click', () => {
            activeNoteId = btn.dataset.noteId;
            loadActiveNote();
            renderNotesList();
        });
    });
}

function loadActiveNote() {
    const st = getState();
    const note = st.notes.find(n => n.id === activeNoteId) || st.notes[0];
    if (!note) {
        activeNoteId = null;
        document.getElementById('note-title').value = '';
        document.getElementById('note-content').value = '';
        return;
    }
    activeNoteId = note.id;
    document.getElementById('note-title').value = note.title || '';
    document.getElementById('note-content').value = note.content || '';
}

export function initNotes() {
    loadActiveNote();
    renderNotesList();
    subscribe(renderNotesList);

    document.getElementById('btn-note-new').addEventListener('click', () => {
        const st = getState();
        const note = { id: uid('note'), title: 'Nueva nota', content: '', updatedAt: Date.now() };
        st.notes.unshift(note);
        activeNoteId = note.id;
        saveState();
        loadActiveNote();
        document.getElementById('note-title').focus();
    });

    document.getElementById('btn-note-save').addEventListener('click', () => {
        const st = getState();
        const note = st.notes.find(n => n.id === activeNoteId);
        if (!note) return;
        note.title = document.getElementById('note-title').value.trim() || 'Sin título';
        note.content = document.getElementById('note-content').value;
        note.updatedAt = Date.now();
        saveState();
        showToast('Nota guardada.', 'success');
    });

    document.getElementById('btn-note-delete').addEventListener('click', () => {
        if (!activeNoteId) return;
        const st = getState();
        st.notes = st.notes.filter(n => n.id !== activeNoteId);
        activeNoteId = st.notes[0] ? st.notes[0].id : null;
        saveState();
        loadActiveNote();
        showToast('Nota eliminada.', 'info');
    });

    document.getElementById('btn-note-to-cards').addEventListener('click', () => {
        const text = document.getElementById('note-content').value.trim();
        if (!text) return showToast('La nota está vacía.', 'warn');
        const st = getState();
        const deckId = st.decks[0] ? st.decks[0].id : uid('deck');
        let created = 0;

        text.split(/\r?\n/).forEach(line => {
            const clean = line.replace(/^[-•*]\s*/, '').trim();
            if (clean.length < 12) return;
            const colon = clean.indexOf(':');
            if (colon > 2 && colon < 70) {
                st.cards.push({
                    id: uid('card'),
                    deckId,
                    type: 'basic',
                    front: `¿Qué es **${clean.slice(0, colon).trim()}**?`,
                    back: clean.slice(colon + 1).trim(),
                    tags: ['nota'],
                    reps: 0, interval: 0, ease: 2.5, lapses: 0, due: Date.now() - 1000,
                    createdAt: Date.now()
                });
                created++;
            }
        });

        if (created > 0) {
            saveState();
            showToast(`${created} flashcards creadas desde la nota.`, 'success');
        } else {
            showToast('Usa líneas con formato "Concepto: Definición".', 'warn');
        }
    });
}
