"""Speaks text with Google Cloud Text-to-Speech (Chirp 3 HD).

The key comes from GOOGLE_TTS_API_KEY, in the environment or in .env (see .env.example).
Every answer is kept in the voices folder, so a rebuild sends only sentences that changed.
"""
import base64, hashlib, io, json, os, sys, urllib.error, urllib.request
from pathlib import Path
import numpy as np, soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
URL = 'https://texttospeech.googleapis.com/v1/text:synthesize'
MAX_CHARS = 20000   # per run. Google has no spend cap for this service, so the tool stops itself
sent = 0


def key():
    lines = (ROOT / '.env').read_text('utf-8').splitlines() if (ROOT / '.env').exists() else []
    values = dict(x.split('=', 1) for x in lines if '=' in x and not x.startswith('#'))
    found = os.environ.get('GOOGLE_TTS_API_KEY') or values.get('GOOGLE_TTS_API_KEY', '').strip()
    return found or sys.exit('GOOGLE_TTS_API_KEY is missing. Copy .env.example to .env and fill it in.')


def speak(text, voice, speed, cache):
    """Returns (samples, sample rate) for one whole text."""
    global sent
    body = json.dumps({'input': {'text': text}, 'voice': {'languageCode': voice[:5], 'name': voice},
                       'audioConfig': {'audioEncoding': 'LINEAR16', 'speakingRate': speed}}, sort_keys=True)
    file = cache / f'{hashlib.sha256(body.encode()).hexdigest()[:24]}.wav'
    if not file.exists():
        sent += len(text)
        if sent > MAX_CHARS:
            sys.exit(f'Stopped: more than {MAX_CHARS} characters in one run.')
        request = urllib.request.Request(URL, body.encode(), {'Content-Type': 'application/json', 'X-Goog-Api-Key': key()})
        try:
            with urllib.request.urlopen(request, timeout=60) as answer:
                audio = base64.b64decode(json.load(answer)['audioContent'])
        except urllib.error.HTTPError as e:
            sys.exit(f'Google answered {e.code}: {json.load(e)["error"]["message"]}')
        cache.mkdir(parents=True, exist_ok=True)
        file.write_bytes(audio)
    return sf.read(io.BytesIO(file.read_bytes()), dtype='float32')
