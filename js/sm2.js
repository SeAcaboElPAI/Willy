// Algoritmo SM-2 de repetición espaciada con previsualización de intervalos
export function computeSM2(card, quality) {
    let reps = card.reps || 0;
    let interval = card.interval || 0;
    let ease = card.ease || 2.5;
    let lapses = card.lapses || 0;

    if (quality < 3) {
        reps = 0;
        interval = 1;
        lapses += 1;
    } else {
        if (reps === 0) interval = 1;
        else if (reps === 1) interval = 6;
        else interval = Math.round(interval * ease);

        if (quality === 3) interval = Math.max(1, Math.round(interval * 0.85));
        if (quality === 5) interval = Math.round(interval * 1.3);
        reps += 1;
    }

    ease = Math.max(1.3, +(ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2));
    const due = Date.now() + interval * 86400000;

    return { reps, interval, ease, lapses, due };
}

export function previewIntervals(card) {
    return {
        1: `${computeSM2(card, 1).interval}d`,
        3: `${computeSM2(card, 3).interval}d`,
        4: `${computeSM2(card, 4).interval}d`,
        5: `${computeSM2(card, 5).interval}d`
    };
}

export function getMaturity(card) {
    if ((card.reps || 0) === 0 && (card.lapses || 0) === 0) return 'new';
    if ((card.interval || 0) < 6) return 'learning';
    if ((card.interval || 0) < 21) return 'review';
    return 'mastered';
}
