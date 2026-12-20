// Módulo: Redactor Pro de Flashcards (Mazos, Cloze, Markdown-lite, Importación masiva, CSV)
import { getState, saveState, subscribe } from '../store.js';
import { uid, escapeHTML, renderRichText, renderClozeFront, renderClozeBack, downloadFile, showToast } from '../utils.js';

let editingCardId = null;

function populateDeckSelects() {
    const state = getState();
    const deckOpts = state.decks.map(d => `<option value="${d.id}">${escapeHTML(d.name)}</option>`).join('');

    const edDeck = document.getElementById('ed-deck');
    const filterDeck = document.getElementById('ed-filter-deck');
    const importDeck = document.getElementById('ed-import-deck');

    if (edDeck) {
        const prev = edDeck.value;
        edDeck.innerHTML = deckOpts;
        if (state.decks.some(d => d.id === prev)) edDeck.value = prev;
    }
    if (filterDeck) {
        const prev = filterDeck.value || 'all';
        filterDeck.innerHTML = `<option value="all">Todos los mazos</option>${deckOpts}`;
        filterDeck.value = prev;
    }
    if (importDeck) {
        const prev = importDeck.value;
        importDeck.innerHTML = deckOpts;
        if (state.decks.some(d => d.id === prev)) importDeck.value = prev;
    }
}

function updateLivePreview() {
    const type = document.getElementById('ed-type').value;
    const front = document.getElementById('ed-front').value;
    const back = document.getElementById('ed-back').value;
    const prevFront = document.getElementById('ed-preview-front');
    const prevBack = document.getElementById('ed-preview-back');

    if (type === 'cloze') {
        prevFront.innerHTML = renderClozeFront(front || 'Escribe texto con {{c1::huecos}}...');
        prevBack.innerHTML = renderClozeBack(front || '') + (back ? `<hr class="my-2 border-slate-700"><div class="text-xs text-slate-300">${renderRichText(back)}</div>` : '');
    } else {
        prevFront.innerHTML = renderRichText(front || 'Vista previa del anverso...');
        prevBack.innerHTML = renderRichText(back || 'Vista previa del reverso...');
    }
}

function clearForm() {
    editingCardId = null;
    document.getElementById('ed-front').value = '';
    document.getElementById('ed-back').value = '';
    document.getElementById('ed-tags').value = '';
    document.getElementById('btn-ed-save').innerHTML = '<i data-lucide="plus-circle" class="w-4 h-4"></i> Guardar Tarjeta';
    if (window.lucide) window.lucide.createIcons();
    updateLivePreview();
}

function renderCardList() {
    const state = getState();
    const deckFilter = document.getElementById('ed-filter-deck').value;
    const query = (document.getElementById('ed-search').value || '').toLowerCase().trim();

    const deckMap = Object.fromEntries(state.decks.map(d => [d.id, d.name]));

    const filtered = state.cards.filter(c => {
        if (deckFilter !== 'all' && c.deckId !== deckFilter) return false;
        if (query) {
            const hay = `${c.front} ${c.back} ${(c.tags || []).join(' ')}`.toLowerCase();
            if (!hay.includes(query)) return false;
        }
        return true;
    }).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    document.getElementById('ed-count').innerText = `${filtered.length} tarjetas`;

    const container = document.getElementById('ed-cards-list');
    if (!filtered.length) {
        container.innerHTML = `<div class="text-center text-slate-500 text-xs py-10">No hay tarjetas que coincidan con el filtro.</div>`;
        return;
    }

    container.innerHTML = filtered.map(c => `
        <div class="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-xl p-4 space-y-2 transition">
            <div class="flex items-start justify-between gap-3">
                <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-1.5 mb-1.5">
                        <span class="px-2 py-0.5 text-[10px] rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">${escapeHTML(deckMap[c.deckId] || 'Mazo')}</span>
                        <span class="px-2 py-0.5 text-[10px] rounded-full bg-slate-800 text-slate-300 uppercase">${c.type === 'cloze' ? 'Cloze' : 'Básica'}</span>
                        ${(c.tags || []).map(t => `<span class="px-1.5 py-0.5 text-[10px] rounded bg-slate-800/80 text-amber-300">#${escapeHTML(t)}</span>`).join('')}
                    </div>
                    <p class="text-sm text-white font-medium break-words">${c.type === 'cloze' ? renderClozeFront(c.front) : renderRichText(c.front)}</p>
                    <p class="text-xs text-slate-400 mt-1 break-words">${renderRichText(c.back || '—')}</p>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                    <button data-edit-id="${c.id}" class="p-1.5 rounded-lg bg-slate-800 hover:bg-sky-600/30 text-slate-300 hover:text-sky-300 transition" title="Editar">
                        <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                    </button>
                    <button data-del-id="${c.id}" class="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-slate-300 hover:text-rose-300 transition" title="Eliminar">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');

    if (window.lucide) window.lucide.createIcons();

    container.querySelectorAll('[data-edit-id]').forEach(btn => {
        btn.addEventListener('click', () => {
            const card = getState().cards.find(x => x.id === btn.dataset.editId);
            if (!card) return;
            editingCardId = card.id;
            document.getElementById('ed-deck').value = card.deckId;
            document.getElementById('ed-type').value = card.type || 'basic';
            document.getElementById('ed-front').value = card.front;
            document.getElementById('ed-back').value = card.back;
            document.getElementById('ed-tags').value = (card.tags || []).join(', ');
            document.getElementById('btn-ed-save').innerHTML = '<i data-lucide="check" class="w-4 h-4"></i> Actualizar Tarjeta';
            if (window.lucide) window.lucide.createIcons();
            updateLivePreview();
            document.getElementById('ed-front').focus();
        });
    });

    container.querySelectorAll('[data-del-id]').forEach(btn => {
        btn.addEventListener('click', () => {
            const st = getState();
            st.cards = st.cards.filter(x => x.id !== btn.dataset.delId);
            saveState();
            showToast('Tarjeta eliminada.', 'info');
        });
    });
}

function insertCloze() {
    const ta = document.getElementById('ed-front');
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const text = ta.value;
    const selected = text.slice(start, end) || 'respuesta';
    const matches = text.match(/\{\{c(\d+)::/g) || [];
    const nextNum = matches.length + 1;
    const snippet = `{{c${nextNum}::${selected}}}`;
    ta.value = text.slice(0, start) + snippet + text.slice(end);
    ta.focus();
    ta.setSelectionRange(start + snippet.length, start + snippet.length);
    document.getElementById('ed-type').value = 'cloze';
    updateLivePreview();
}

export function initEditor() {
    populateDeckSelects();
    renderCardList();
    updateLivePreview();

    subscribe(() => {
        populateDeckSelects();
        renderCardList();
    });

    ['ed-type', 'ed-front', 'ed-back'].forEach(id => {
        document.getElementById(id).addEventListener('input', updateLivePreview);
    });

    document.getElementById('btn-ed-cloze').addEventListener('click', insertCloze);
    document.getElementById('btn-ed-clear').addEventListener('click', clearForm);
    document.getElementById('ed-filter-deck').addEventListener('change', renderCardList);
    document.getElementById('ed-search').addEventListener('input', renderCardList);

    document.getElementById('btn-ed-save').addEventListener('click', () => {
        const deckId = document.getElementById('ed-deck').value;
        const type = document.getElementById('ed-type').value;
        const front = document.getElementById('ed-front').value.trim();
        const back = document.getElementById('ed-back').value.trim();
        const tags = document.getElementById('ed-tags').value
            .split(',')
            .map(t => t.trim())
            .filter(Boolean);

        if (!front) return showToast('El anverso no puede estar vacío.', 'warn');
        if (type === 'basic' && !back) return showToast('El reverso es obligatorio en tarjetas básicas.', 'warn');

        const st = getState();
        if (editingCardId) {
            const card = st.cards.find(c => c.id === editingCardId);
            if (card) {
                card.deckId = deckId;
                card.type = type;
                card.front = front;
                card.back = back;
                card.tags = tags;
                showToast('Tarjeta actualizada.', 'success');
            }
        } else {
            st.cards.push({
                id: uid('card'),
                deckId,
                type,
                front,
                back,
                tags,
                reps: 0, interval: 0, ease: 2.5, lapses: 0, due: Date.now() - 1000,
                createdAt: Date.now()
            });
            showToast('Tarjeta guardada en el mazo.', 'success');
        }
        saveState();
        clearForm();
    });

    document.getElementById('btn-deck-create').addEventListener('click', () => {
        const input = document.getElementById('new-deck-name');
        const name = input.value.trim();
        if (!name) return showToast('Escribe un nombre para el mazo.', 'warn');
        const st = getState();
        const palette = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#fb7185', '#f472b6'];
        st.decks.push({ id: uid('deck'), name, color: palette[st.decks.length % palette.length] });
        input.value = '';
        saveState();
        showToast(`Mazo "${name}" creado.`, 'success');
    });

    document.getElementById('btn-ed-bulk-import').addEventListener('click', () => {
        const raw = document.getElementById('ed-bulk-text').value.trim();
        const deckId = document.getElementById('ed-import-deck').value;
        const sep = document.getElementById('ed-import-sep').value;
        if (!raw) return showToast('Pega líneas para importar.', 'warn');

        const delimiter = sep === 'tab' ? '\t' : sep;
        const st = getState();
        let added = 0;

        raw.split(/\r?\n/).forEach(line => {
            const trimmed = line.trim();
            if (!trimmed) return;
            const idx = trimmed.indexOf(delimiter);
            if (idx === -1) return;
            const front = trimmed.slice(0, idx).trim();
            const back = trimmed.slice(idx + delimiter.length).trim();
            if (front && back) {
                st.cards.push({
                    id: uid('card'),
                    deckId,
                    type: front.includes('{{c') ? 'cloze' : 'basic',
                    front,
                    back,
                    tags: ['importado'],
                    reps: 0, interval: 0, ease: 2.5, lapses: 0, due: Date.now() - 1000,
                    createdAt: Date.now()
                });
                added++;
            }
        });

        if (added > 0) {
            document.getElementById('ed-bulk-text').value = '';
            saveState();
            showToast(`${added} tarjetas importadas correctamente.`, 'success');
        } else {
            showToast('No se encontró el separador en las líneas.', 'warn');
        }
    });

    document.getElementById('btn-ed-export-csv').addEventListener('click', () => {
        const st = getState();
        if (!st.cards.length) return showToast('No hay tarjetas para exportar.', 'warn');
        const rows = st.cards.map(c =>
            `"${c.front.replace(/"/g, '""')}","${c.back.replace(/"/g, '""')}","${(c.tags || []).join(' ')}"`
        );
        downloadFile(rows.join('\n'), 'studyforge_anki_export.csv', 'text/csv;charset=utf-8');
        showToast('CSV exportado para Anki.', 'success');
    });
}
