#!/usr/bin/env python3
"""Turns a lesson's script.json into audio-tr.mp3, audio-de.mp3 and beats.js.

usage: python3 tools/build_audio.py lessons/<subject>/<lesson> [tr] [de]     (default: both languages)

Turkish is spoken by Google (needs GOOGLE_TTS_API_KEY, see .env.example), German by a voice on this computer.

script.json: a list of beats
  id     unique, matches a scene in lesson.js
  ch     chapter number, or "hint": n for a spoken hint of quiz n
  quiz   n, the player stops after this beat and asks quiz n
  min    minimum length in seconds (optional)
  tr/de  {"caption": text on screen, "say": text to speak (optional)}
In "say", write numbers and signs as words, and put "|" before a clause that starts something on screen.
Each "|" becomes a cue: Aha.cue(id, 0), Aha.cue(id, 1), ...
"""
import json, os, subprocess, sys, tempfile
from pathlib import Path
import numpy as np, sherpa_onnx, soundfile as sf
import align, google_voice

VOICES = Path(os.environ.get('AHA_VOICES', Path.home() / '.cache/aha-lab-voices'))
VOICE = {'tr': ('vits-piper-tr_TR-fahrettin-medium', 'tr_TR-fahrettin-medium', 0.84), 'de': ('vits-piper-de_DE-thorsten-high', 'de_DE-thorsten-high', 0.85)}
GOOGLE = {'tr': ('tr-TR-Chirp3-HD-Aoede', 0.95)}   # these languages are spoken by Google, their local voice only finds the cues
LEAD, TAIL, GAP = .15, .7, .16   # seconds of silence before a beat, after it and between clauses


def load(lang):
    """The local voice. As a guide for the cues it speaks without random variation, so a rebuild gives the same times."""
    folder, model, speed = VOICE[lang]
    p = VOICES / folder
    if not p.exists():
        sys.exit(f'Voice missing: {p}. Run tools/setup.sh first.')
    vits = sherpa_onnx.OfflineTtsVitsModelConfig(model=f'{p}/{model}.onnx', tokens=f'{p}/tokens.txt', data_dir=f'{p}/espeak-ng-data',
                                                   **({'noise_scale': 0.0, 'noise_scale_w': 0.0} if lang in GOOGLE else {}))
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=vits, num_threads=2))), speed


def clause(tts, text, speed):
    return trim(np.array(tts.generate(text.strip(), sid=0, speed=speed).samples, dtype=np.float32), text)


def trim(x, text):
    loud = np.where(np.abs(x) > .004)[0]
    if not len(loud):
        sys.exit(f'No sound for: {text!r}. Check the sherpa-onnx version (see tools/setup.sh).')
    x = x[max(0, loud[0] - 1800):loud[-1] + 1500]   # keep a little run-in, a hard cut sounds like an extra consonant
    ramp = np.linspace(0, 1, 900)
    x[:900] *= ramp
    x[-900:] *= ramp[::-1]
    return x


def joined(tts, parts, speed):
    """Speaks the clauses one by one. Returns samples, sample rate and the start of every clause but the first."""
    sr = tts.sample_rate
    a, starts = np.zeros(0, np.float32), []
    for i, p in enumerate(parts):
        if i:
            a = np.concatenate([a, np.zeros(int(GAP * sr), np.float32)])
            starts.append(len(a))
        a = np.concatenate([a, clause(tts, p, speed)])
    return a, sr, starts


def whole(tts, parts, speed, lang):
    """Speaks all clauses in one go, because a clause on its own gets a wrong melody. Same result as joined()."""
    text = ' '.join(parts)
    x, sr = google_voice.speak(text, *GOOGLE[lang], VOICES / 'google')
    a = trim(x, text)
    starts = align.starts(a, sr, [clause(tts, p, speed) for p in parts], tts.sample_rate) if len(parts) > 1 else []
    return a, sr, [int(t * sr) for t in starts]


def track(beats, lang, folder):
    tts, speed = load(lang)
    out, pos, rows = [], 0, {}
    for b in beats:
        parts = [p.strip() for p in b[lang].get('say', b[lang]['caption']).split('|') if p.strip()]
        a, sr, starts = whole(tts, parts, speed, lang) if lang in GOOGLE else joined(tts, parts, speed)
        a = np.tanh(a * .11 / np.sqrt(np.mean(a ** 2)) * 1.05) / 1.05
        lead = int(LEAD * sr)
        s = np.zeros(lead + int(max(len(a) / sr + TAIL, b.get('min', 0)) * sr), np.float32)
        s[lead:lead + len(a)] = a
        rows[b['id']] = [b[lang]['caption'], round(pos / sr, 3), round(len(s) / sr, 3), [round((lead + v) / len(s), 3) for v in starts]]
        out.append(s)
        pos += len(s)
    with tempfile.TemporaryDirectory() as tmp:
        sf.write(f'{tmp}/a.wav', np.concatenate(out), sr)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tmp}/a.wav', '-ac', '1', '-b:a', '48k', '-write_xing', '0', str(folder / f'audio-{lang}.mp3')], check=True)
    print(f'{lang}: {pos / sr:.0f} s')
    return rows


def built(folder):
    text = (folder / 'beats.js').read_text('utf-8')
    return json.loads(text[text.index('[', text.index('BEATS')):text.rindex(']') + 1])


def main():
    folder = Path(sys.argv[1])
    beats = json.loads((folder / 'script.json').read_text('utf-8'))
    langs = sys.argv[2:] or list(VOICE)
    rows = {}
    for lang in VOICE:
        # A language that is not rebuilt keeps its audio and its times
        rows[lang] = track(beats, lang, folder) if lang in langs else {b['id']: b[lang] for b in built(folder)}
    lines = [json.dumps({**{k: b[k] for k in ('id', 'ch', 'quiz', 'hint') if k in b}, 'tr': rows['tr'][b['id']], 'de': rows['de'][b['id']]}, ensure_ascii=False) for b in beats]
    (folder / 'beats.js').write_text('// Built by tools/build_audio.py, do not edit. [caption, start, length in seconds, cues as fractions]\nconst BEATS = [\n  ' + ',\n  '.join(lines) + '\n];\n', 'utf-8')


if __name__ == '__main__':
    main()
