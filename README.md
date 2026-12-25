# aha-lab

Interactive, narrated lessons that make school topics click. Turkish and German.

**Site:** https://halid-ali.github.io/aha-lab/

A stick figure on a flat dark background shows one idea at a time. Every lesson has a narrated part that stops to ask questions, a try-out part, and practice with endless new tasks.

## Structure

| Path | What it is |
|---|---|
| `index.html` | Portal, lists the lessons from `lessons/catalog.js` |
| `engine/` | Shared by all lessons: `player.js` (audio, quizzes, tabs), `stage.js` (number line, stick figure, arrows), `engine.css` |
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

Turkish narration is spoken by Google Cloud Text-to-Speech and needs a key: copy `.env.example` to `.env`. German is spoken on your own computer.

## Credits

Voices: [Thorsten](https://github.com/thorstenMueller/Thorsten-Voice) (German, CC0), spoken with a Piper model through sherpa-onnx, and Google Cloud Text-to-Speech, Chirp 3 HD "Aoede" (Turkish). The CC0 voice Fahrettin only helps to find the timing of the Turkish narration. Font: [Lexend](https://www.lexend.com), SIL Open Font License (`engine/fonts/LICENSE`).
