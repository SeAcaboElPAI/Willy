// Estado centralizado con persistencia en localStorage
import { uid, todayISO } from './utils.js';

const STORAGE_KEY = 'studyforge_pro_state_v1';

function createDefaultState() {
    const deck1 = uid('deck');
    const deck2 = uid('deck');
    return {
        decks: [
            { id: deck1, name: 'General', color: '#38bdf8' },
            { id: deck2, name: 'Técnicas de Estudio', color: '#a78bfa' }
        ],
        cards: [
            {
                id: uid('card'),
                deckId: deck1,
                type: 'basic',
                front: '¿Qué es la **repetición espaciada**?',
                back: 'Una técnica de aprendizaje basada en repasar información justo antes de olvidarla, aumentando los intervalos con algoritmos como **SM-2**.',
                tags: ['memoria', 'base'],
                reps: 0, interval: 0, ease: 2.5, lapses: 0, due: Date.now() - 1000,
                createdAt: Date.now()
            },
            {
                id: uid('card'),
                deckId: deck2,
                type: 'cloze',
                front: 'El algoritmo {{c1::SM-2}} ajusta el factor de facilidad (`EF`) con un mínimo de {{c2::1.3}}.',
                back: 'Creado por Piotr Woźniak para SuperMemo.',
                tags: ['sm2', 'cloze'],
                reps: 0, interval: 0, ease: 2.5, lapses: 0, due: Date.now() - 1000,
                createdAt: Date.now()
            }
        ],
        history: {}, // { 'YYYY-MM-DD': { reviews: n, pomodoros: n, minutes: n } }
        ratings: { 1: 0, 3: 0, 4: 0, 5: 0 },
        xp: 0,
        notes: [
            {
                id: uid('note'),
                title: 'Apuntes de ejemplo',
                content: 'Active recall: Técnica que consiste en recuperar información de la memoria sin mirar los apuntes.\nEfecto espaciado: Estudiar en sesiones distribuidas en el tiempo mejora la retención a largo plazo.',
                updatedAt: Date.now()
            }
        ],
        pomodoro: {
            focusMin: 25,
            shortMin: 5,
            longMin: 15,
            completedToday: 0,
            lastDate: todayISO()
        }
    };
}

let state = loadState();
const listeners = new Set();

function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return createDefaultState();
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.decks) || !Array.isArray(parsed.cards)) {
            return createDefaultState();
        }
        return parsed;
    } catch {
        return createDefaultState();
    }
}

export function getState() {
    return state;
}

export function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

export function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    listeners.forEach(fn => fn(state));
}

export function recordReview(quality) {
    const day = todayISO();
    if (!state.history[day]) state.history[day] = { reviews: 0, pomodoros: 0, minutes: 0 };
    state.history[day].reviews += 1;
    state.ratings[quality] = (state.ratings[quality] || 0) + 1;
    const xpMap = { 1: 2, 3: 6, 4: 10, 5: 14 };
    state.xp = (state.xp || 0) + (xpMap[quality] || 5);
    saveState();
}

export function recordPomodoro(minutes) {
    const day = todayISO();
    if (!state.history[day]) state.history[day] = { reviews: 0, pomodoros: 0, minutes: 0 };
    state.history[day].pomodoros += 1;
    state.history[day].minutes += minutes;
    if (state.pomodoro.lastDate !== day) {
        state.pomodoro.completedToday = 0;
        state.pomodoro.lastDate = day;
    }
    state.pomodoro.completedToday += 1;
    state.xp = (state.xp || 0) + 25;
    saveState();
}

export function computeStreak() {
    let streak = 0;
    const d = new Date();
    while (true) {
        const offset = d.getTimezoneOffset() * 60000;
        const iso = new Date(d.getTime() - offset).toISOString().slice(0, 10);
        const h = state.history[iso];
        if (h && (h.reviews > 0 || h.pomodoros > 0)) {
            streak += 1;
            d.setDate(d.getDate() - 1);
        } else if (streak === 0 && iso === todayISO()) {
            d.setDate(d.getDate() - 1);
        } else {
            break;
        }
    }
    return streak;
}

export function importStateJSON(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || !Array.isArray(parsed.decks) || !Array.isArray(parsed.cards)) {
        throw new Error('Formato de backup inválido.');
    }
    state = parsed;
    saveState();
}
