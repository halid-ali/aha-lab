#!/usr/bin/env bash
# Installs the speech engine and the two voices. Needed only for building narration, not for running the site.
set -euo pipefail
VOICES="${AHA_VOICES:-$HOME/.cache/aha-lab-voices}"
# Pinned: sherpa-onnx 2.x wheels produced no sound with these voices (no phonemiser)
python3 -m pip install -q "sherpa-onnx==1.12.40" soundfile numpy ${PIP_FLAGS:-}
command -v ffmpeg >/dev/null || { echo "ffmpeg is missing (macOS: brew install ffmpeg)"; exit 1; }
mkdir -p "$VOICES"; cd "$VOICES"
# Both voices are CC0. The Turkish one is not heard, it only finds the cues in the Google recording (tools/align.py). Do not switch to tr_TR-dfki: its licence is non-commercial.
for v in vits-piper-tr_TR-fahrettin-medium vits-piper-de_DE-thorsten-high; do
  [ -f "$v/tokens.txt" ] && continue
  curl -sfL "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/$v.tar.bz2" | tar xj
done
echo "Voices ready in $VOICES"
