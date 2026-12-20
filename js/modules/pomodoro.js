// Módulo: Temporizador Pomodoro Pro con ciclos, audio Web Audio API y registro diario
import { getState, saveState, recordPomodoro, subscribe } from '../store.js';
import { playChime, showToast } from '../utils.js';

let mode = 'focus'; // focus | short | long
let secondsLeft = 25 * 60;
let timerId = null;

function formatTime(sec) {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

function getDurationForMode(m) {
    const p = getState().pomodoro;
    if (m === 'short') return (p.shortMin || 5) * 60;
    if (m === 'long') return (p.longMin || 15) * 60;
    return (p.focusMin || 25) * 60;
}

function updateUI() {
    const total = getDurationForMode(mode);
    const pct = total > 0 ? Math.round(((total - secondsLeft) / total) * 100) : 0;
    document.getElementById('pomo-display').innerText = formatTime(secondsLeft);
    document.getElementById('pomo-bar').style.width = `${pct}%`;

    const labels = { focus: 'Sesión de Enfoque', short: 'Descanso Corto', long: 'Descanso Largo' };
    document.getElementById('pomo-mode-label').innerText = labels[mode];
    document.getElementById('pomo-today-count').innerText = getState().pomodoro.completedToday || 0;

    document.querySelectorAll('[data-pomo-mode]').forEach(btn => {
        const active = btn.dataset.pomoMode === mode;
        btn.classList.toggle('bg-sky-600', active);
        btn.classList.toggle('text-white', active);
        btn.classList.toggle('bg-slate-800', !active);
        btn.classList.toggle('text-slate-300', !active);
    });
}

function stopTimer() {
    if (timerId) {
        clearInterval(timerId);
        timerId = null;
    }
    document.getElementById('btn-pomo-toggle').innerHTML = '<i data-lucide="play" class="w-4 h-4"></i> Iniciar';
    if (window.lucide) window.lucide.createIcons();
}

function switchMode(newMode) {
    stopTimer();
    mode = newMode;
    secondsLeft = getDurationForMode(mode);
    updateUI();
}

function tick() {
    if (secondsLeft > 0) {
        secondsLeft -= 1;
        updateUI();
        return;
    }
    stopTimer();
    playChime();
    if (mode === 'focus') {
        const mins = getState().pomodoro.focusMin || 25;
        recordPomodoro(mins);
        showToast(`¡Pomodoro completado (+${mins} min, +25 XP)!`, 'success');
        const next = (getState().pomodoro.completedToday % 4 === 0) ? 'long' : 'short';
        switchMode(next);
    } else {
        showToast('Descanso terminado. ¡Vuelta al enfoque!', 'info');
        switchMode('focus');
    }
}

export function initPomodoro() {
    const p = getState().pomodoro;
    document.getElementById('pomo-focus-min').value = p.focusMin || 25;
    document.getElementById('pomo-short-min').value = p.shortMin || 5;
    document.getElementById('pomo-long-min').value = p.longMin || 15;
    secondsLeft = getDurationForMode('focus');
    updateUI();

    subscribe(updateUI);

    document.querySelectorAll('[data-pomo-mode]').forEach(btn => {
        btn.addEventListener('click', () => switchMode(btn.dataset.pomoMode));
    });

    document.getElementById('btn-pomo-toggle').addEventListener('click', () => {
        if (timerId) {
            stopTimer();
        } else {
            timerId = setInterval(tick, 1000);
            document.getElementById('btn-pomo-toggle').innerHTML = '<i data-lucide="pause" class="w-4 h-4"></i> Pausar';
            if (window.lucide) window.lucide.createIcons();
        }
    });

    document.getElementById('btn-pomo-reset').addEventListener('click', () => {
        stopTimer();
        secondsLeft = getDurationForMode(mode);
        updateUI();
    });

    document.getElementById('btn-pomo-save-cfg').addEventListener('click', () => {
        const st = getState();
        st.pomodoro.focusMin = Math.max(1, parseInt(document.getElementById('pomo-focus-min').value, 10) || 25);
        st.pomodoro.shortMin = Math.max(1, parseInt(document.getElementById('pomo-short-min').value, 10) || 5);
        st.pomodoro.longMin = Math.max(1, parseInt(document.getElementById('pomo-long-min').value, 10) || 15);
        saveState();
        stopTimer();
        secondsLeft = getDurationForMode(mode);
        updateUI();
        showToast('Configuración del Pomodoro guardada.', 'success');
    });
}
