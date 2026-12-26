"""Finds where the clauses of a sentence start when the sentence was spoken in one go.

A second voice speaks the same clauses one by one, so their borders are known there. Both recordings are
compared frame by frame (dynamic time warping), which carries the borders over to the natural recording.
"""
import numpy as np

HOP = .01   # seconds per frame


def features(x, sr, bands=24):
    """Loudness per frequency band, without the constant colour of the voice."""
    n, hop = 1024, int(HOP * sr)
    x = np.pad(x, (n // 2, n))
    frames = np.stack([x[i:i + n] for i in range(0, len(x) - n, hop)]) * np.hanning(n)
    power = np.abs(np.fft.rfft(frames)) ** 2
    mel = lambda f: 2595 * np.log10(1 + f / 700)
    edges = 700 * (10 ** (np.linspace(mel(100), mel(7500), bands + 2) / 2595) - 1)
    f = np.fft.rfftfreq(n, 1 / sr)
    bank = np.stack([np.clip(np.minimum((f - a) / (b - a), (c - f) / (c - b)), 0, None) for a, b, c in zip(edges, edges[1:], edges[2:])])
    y = np.log(power @ bank.T + 1e-6)
    y = np.maximum(y, y.max() - 14)
    return (y - y.mean(0)) / (y.std(0) + 1e-6)


def warp(a, b):
    """For every frame of a, the matching frame of b."""
    cost = np.sqrt(np.maximum((a ** 2).sum(1)[:, None] + (b ** 2).sum(1)[None] - 2 * a @ b.T, 0)).tolist()
    rows, cols = len(a), len(b)
    total, steps, prev = [], [], None
    for i in range(rows):
        row, step = [0.0] * cols, bytearray(cols)
        for j in range(cols):
            best, how = (prev[j - 1], 0) if i and j else (0.0 if not i and not j else 1e18, 0)
            if i and prev[j] < best:
                best, how = prev[j], 1
            if j and row[j - 1] < best:
                best, how = row[j - 1], 2
            row[j], step[j] = best + cost[i][j], how
        steps.append(step)
        prev = row
    match, i, j = [0] * rows, rows - 1, cols - 1
    while i or j:
        match[i] = j
        how = steps[i][j]
        i, j = (i - 1, j - 1) if how == 0 else (i - 1, j) if how == 1 else (i, j - 1)
    return match


def pauses(x, sr, shortest=.05):
    """(start, end) of the quiet parts in seconds."""
    hop = int(HOP * sr)
    level = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
    quiet, out, start = level < .06 * np.percentile(level, 95), [], None
    for i, q in enumerate([*quiet, False]):
        if q and start is None:
            start = i
        if not q and start is not None:
            if (i - start) * HOP >= shortest:
                out.append((start * HOP, i * HOP))
            start = None
    return out


def starts(whole, sr, clauses, clause_sr, snap=.35):
    """Start of every clause but the first in `whole`, in seconds."""
    guide = np.concatenate(clauses)
    match = warp(features(guide, clause_sr), features(whole, sr))
    quiet, out, pos = pauses(whole, sr), [], 0
    for c in clauses[:-1]:
        pos += len(c)
        t = match[min(len(match) - 1, int(pos / clause_sr / HOP))] * HOP
        # People pause between clauses: go to the end of the best pause close by, longer and nearer is better.
        # A short gap only counts when it is very near, it may be the closed mouth of a "t" or "k"
        near = [(e - s - .5 * max(0, s - t, t - e), e) for s, e in quiet if s - snap < t < e + snap]
        t = max(near)[1] if near and max(near)[0] > 0 else t
        out.append(max(t, out[-1] + .05 if out else 0))
    return out
