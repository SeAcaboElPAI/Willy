// Módulo: Panel de Estadísticas, Madurez, Heatmap 28 días, Racha y XP
import { getState, computeStreak, subscribe } from '../store.js';
import { getMaturity } from '../sm2.js';

let chartMaturity = null;
let chartRatings = null;

function renderHeatmap(history) {
    const grid = document.getElementById('analytics-heatmap');
    const cells = [];
    for (let i = 27; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const offset = d.getTimezoneOffset() * 60000;
        const iso = new Date(d.getTime() - offset).toISOString().slice(0, 10);
        const entry = history[iso] || { reviews: 0, pomodoros: 0 };
        const score = (entry.reviews || 0) + (entry.pomodoros || 0) * 5;
        let bg = 'bg-slate-800/80';
        if (score >= 25) bg = 'bg-emerald-400';
        else if (score >= 12) bg = 'bg-emerald-500/80';
        else if (score >= 5) bg = 'bg-emerald-600/60';
        else if (score > 0) bg = 'bg-emerald-800/60';
        cells.push(`<div class="heatmap-cell ${bg}" title="${iso}: ${entry.reviews || 0} repasos, ${entry.pomodoros || 0} pomodoros"></div>`);
    }
    grid.innerHTML = cells.join('');
}

export function renderAnalytics() {
    const st = getState();
    const totalCards = st.cards.length;
    const dueNow = st.cards.filter(c => (c.due || 0) <= Date.now()).length;
    const streak = computeStreak();
    const xp = st.xp || 0;
    const level = Math.floor(xp / 150) + 1;

    document.getElementById('an-total-cards').innerText = totalCards;
    document.getElementById('an-due-cards').innerText = dueNow;
    document.getElementById('an-streak').innerText = `${streak} d`;
    document.getElementById('an-xp').innerText = `Nv. ${level} (${xp} XP)`;

    const maturity = { new: 0, learning: 0, review: 0, mastered: 0 };
    st.cards.forEach(c => { maturity[getMaturity(c)] += 1; });

    const matData = [maturity.new, maturity.learning, maturity.review, maturity.mastered];
    if (chartMaturity) {
        chartMaturity.data.datasets[0].data = matData;
        chartMaturity.update();
    } else if (window.Chart) {
        const ctx = document.getElementById('chart-maturity').getContext('2d');
        chartMaturity = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Nuevas', 'Aprendiendo', 'Repaso', 'Dominadas'],
                datasets: [{ data: matData, backgroundColor: ['#64748b', '#f59e0b', '#38bdf8', '#10b981'], borderWidth: 0 }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom', labels: { color: '#cbd5e1', font: { size: 11 } } } }
            }
        });
    }

    const r = st.ratings || { 1: 0, 3: 0, 4: 0, 5: 0 };
    const ratData = [r[1] || 0, r[3] || 0, r[4] || 0, r[5] || 0];
    if (chartRatings) {
        chartRatings.data.datasets[0].data = ratData;
        chartRatings.update();
    } else if (window.Chart) {
        const ctx = document.getElementById('chart-ratings').getContext('2d');
        chartRatings = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Otra vez', 'Difícil', 'Bien', 'Fácil'],
                datasets: [{ label: 'Calificaciones', data: ratData, backgroundColor: ['#f43f5e', '#f59e0b', '#10b981', '#38bdf8'], borderRadius: 6 }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
                    y: { ticks: { color: '#94a3b8', precision: 0 }, grid: { color: '#1e293b' } }
                }
            }
        });
    }

    renderHeatmap(st.history || {});
}

export function initAnalytics() {
    renderAnalytics();
    subscribe(renderAnalytics);
}
