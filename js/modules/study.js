// Módulo: Sesión de Estudio SM-2 con atajos de teclado, modo inverso y repaso libre
import { getState, saveState, recordReview, subscribe } from '../store.js';
import { computeSM2, previewIntervals } from '../sm2.js';
import { renderRichText, renderClozeFront, renderClozeBack, escapeHTML, showToast } from '../utils.js';

let queue = [];
let idx = 0;
let isFlipped = false;
let sessionDone = 0;

function populateStudyDecks() {
    const st = getState();
    const sel = document.getElementById('st-deck');
    const prev = sel.value || 'all';
    sel.innerHTML = `<option value="all">Todos los mazos</option>` +
        st.decks.map(d => `<option value="${d.id}">${escapeHTML(d.name)}</option>`).join('');
    sel.value = [...sel.options].some(o => o.value === prev) ? prev : 'all';
}

function buildQueue() {
    const st = getState();
    const deckId = document.getElementById('st-deck').value;
    const dueOnly = document.getElementById('st-due-only').checked;
    const shuffle = document.getElementById('st-shuffle').checked;
    const now = Date.now();

    queue = st.cards.filter(c => {
        if (deckId !== 'all' && c.deckId !== deckId) return false;
        if (dueOnly && (c.due || 0) > now) return false;
        return true;
    }).map(c => c.id);

    if (shuffle) {
        for (let i = queue.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [queue[i], queue[j]] = [queue[j], queue[i]];
        }
    }
    idx = 0;
    sessionDone = 0;
    isFlipped = false;
    renderCurrentCard();
}

export function flipStudyCard() {
    if (!queue.length || idx >= queue.length) return;
    isFlipped = !isFlipped;
    document.getElementById('st-card-inner').classList.toggle('rotate-y-180', isFlipped);
}

export function rateStudyCard(quality) {
    if (!queue.length || idx >= queue.length) return;
    const st = getState();
    const card = st.cards.find(c => c.id === queue[idx]);
    if (!card) return;

    const updated = computeSM2(card, quality);
    Object.assign(card, updated);
    recordReview(quality);
    sessionDone += 1;

    if (quality === 1) {
        queue.push(card.id); // Reencolar al final si falló
        showToast('Reprogramada para este repaso.', 'warn');
    }

    idx += 1;
    isFlipped = false;
    renderCurrentCard();
}

function renderCurrentCard() {
    const st = getState();
    const inner = document.getElementById('st-card-inner');
    inner.classList.remove('rotate-y-180');

    const total = queue.length;
    const pct = total > 0 ? Math.min(100, Math.round((idx / total) * 100)) : 0;
    document.getElementById('st-progress-bar').style.width = `${pct}%`;
    document.getElementById('st-counter').innerText = total > 0
        ? `Progreso: ${Math.min(idx + 1, total)} / ${total} (Repasadas: ${sessionDone})`
        : '0 tarjetas en cola';

    const frontEl = document.getElementById('st-front');
    const backEl = document.getElementById('st-back');
    const metaEl = document.getElementById('st-meta');
    const rateWrap = document.getElementById('st-rate-buttons');

    if (!total || idx >= total) {
        metaEl.innerText = 'Sesión completada';
        frontEl.innerHTML = total === 0
            ? '🎉 ¡No hay tarjetas pendientes con este filtro!<br><span class="text-xs text-slate-400">Desactiva "Solo pendientes" para hacer repaso libre.</span>'
            : '🏆 ¡Sesión completada!<br><span class="text-xs text-slate-400">Pulsa "Iniciar / Reiniciar" para volver a repasar.</span>';
        backEl.innerHTML = '—';
        rateWrap.classList.add('opacity-40', 'pointer-events-none');
        return;
    }

    const card = st.cards.find(c => c.id === queue[idx]);
    if (!card) return;

    const reverse = document.getElementById('st-reverse').checked;
    const deckName = (st.decks.find(d => d.id === card.deckId) || {}).name || 'General';
    metaEl.innerText = `${deckName} • EF ${card.ease || 2.5} • Int. ${card.interval || 0}d`;

    if (card.type === 'cloze') {
        frontEl.innerHTML = renderClozeFront(card.front);
        backEl.innerHTML = renderClozeBack(card.front) + (card.back ? `<hr class="my-3 border-slate-700"><div class="text-sm text-slate-300">${renderRichText(card.back)}</div>` : '');
    } else if (reverse) {
        frontEl.innerHTML = renderRichText(card.back);
        backEl.innerHTML = renderRichText(card.front);
    } else {
        frontEl.innerHTML = renderRichText(card.front);
        backEl.innerHTML = renderRichText(card.back);
    }

    const previews = previewIntervals(card);
    [1, 3, 4, 5].forEach(q => {
        const el = document.getElementById(`st-int-${q}`);
        if (el) el.innerText = previews[q];
    });
    rateWrap.classList.remove('opacity-40', 'pointer-events-none');
}

export function initStudy() {
    populateStudyDecks();
    subscribe(populateStudyDecks);

    document.getElementById('btn-st-start').addEventListener('click', buildQueue);
    document.getElementById('st-deck').addEventListener('change', buildQueue);
    document.getElementById('st-due-only').addEventListener('change', buildQueue);
    document.getElementById('st-reverse').addEventListener('change', renderCurrentCard);
    document.getElementById('st-card-scene').addEventListener('click', flipStudyCard);

    document.querySelectorAll('[data-study-rate]').forEach(btn => {
        btn.addEventListener('click', () => rateStudyCard(parseInt(btn.dataset.studyRate, 10)));
    });

    buildQueue();
}
