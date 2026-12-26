# aha-lab

Interactive, narrated lessons that make school topics click. Turkish and German.

**Site:** https://halid-ali.github.io/aha-lab/

A stick figure on a flat dark background shows one idea at a time. Every lesson has a narrated part that stops to ask questions, a try-out part, and practice with endless new tasks.

## Structure

| Path | What it is |
|---|---|
| `index.html` | Portal, lists the lessons from `lessons/catalog.js` |
| `engine/` | Shared by all lessons: `player.js` (audio, quizzes, tabs), `log.js` (practice log on the device), `stage.js` (number line, stick figure, arrows), `engine.css` |
| `parent.html` | For parents: every answer of the practice, in order and with times. Kept in the browser only, off until a PIN is set |
| `lessons/<subject>/<lesson>/` | One lesson: `script.json` (narration), `lesson.js` (pictures and tasks), built audio |
| `tools/` | `setup.sh` (voices), `build_audio.py` (narration), `template/` (start of a new lesson) |
| `tests/` | Runs every lesson in a real browser |
| `.claude/skills/new-lesson/` | Step-by-step guide for making a lesson with Claude |

There is no build step: plain HTML, CSS and JavaScript.

## Commands

```bash
python3 -m http.server                                        # open http://localhost:8000
pip install -r tests/requirements.txt && playwright install chromium
python3 -m pytest tests -q                                    # all tests
tools/setup.sh                                                # once, for building narration
python3 tools/build_audio.py lessons/mathe/klammern-aufloesen # after changing script.json; add "tr" or "de" for one language
```

Building narration needs a key for Google Cloud Text-to-Speech: copy `.env.example` to `.env`. The site itself needs no key.

## Credits

Voices: Google Cloud Text-to-Speech, Chirp 3 HD "Achird" (German) and "Aoede" (Turkish). The timing is found with the CC0 voices [Thorsten](https://github.com/thorstenMueller/Thorsten-Voice) and Fahrettin, Piper models run by sherpa-onnx. Font: [Lexend](https://www.lexend.com), SIL Open Font License (`engine/fonts/LICENSE`).
