"""The cue finder is checked with made-up speech whose clause borders are known."""
import sys
import numpy as np
from conftest import ROOT

sys.path.insert(0, str(ROOT / 'tools'))
import align


def sound(tones, seconds, sr, pitch=1.0):
    """A row of tones, one per syllable. The same row at another speed and pitch stands for another voice."""
    t = np.arange(int(seconds * sr)) / sr
    return np.concatenate([np.sin(2 * np.pi * f * pitch * t) * np.hanning(len(t)) ** .3 for f in tones]).astype(np.float32) * .3


def test_clause_starts_are_found_in_another_recording():
    clauses = [[300, 900, 500, 1500], [2200, 400, 1200], [700, 3000, 350, 1800, 600]]
    guide = [sound(c, .2, 22050) for c in clauses]
    sr, parts, truth, pos = 24000, [], [], 0
    for i, c in enumerate(clauses):
        if i:
            parts.append(np.zeros(int(.15 * sr), np.float32))
            pos += len(parts[-1])
            truth.append(pos / sr)
        parts.append(sound(c, .26, sr, 1.06))
        pos += len(parts[-1])
    found = align.starts(np.concatenate(parts), sr, guide, 22050)
    assert len(found) == 2 and np.allclose(found, truth, atol=.08), (found, truth)
