---
name: new-lesson
description: Make a new aha-lab lesson, or change an existing one - narration script, scenes, questions, practice tasks, audio and tests. Use for any request for a lesson, a topic explained, or an interactive lesson video.
---

# New lesson

The engine is finished. You supply one good idea, a short script and small pure functions.
Look at `lessons/mathe/klammern-aufloesen/` as the finished example. Read its `script.json` fully and `lesson.js` as far as you need.

## 1. Find the idea, then stop for approval

Write to the owner, in Turkish, and wait for a yes before building:
- **The one picture** that carries the explanation. It must show *why*, not just the rule. Example: "minus means turn around", so two minus signs end up going right.
- **What orange, blue and green mean** in this lesson. Orange and blue are the two things a child mixes up. Green is only for results.
- **The script** as a list of beats, Turkish and German.
- The typical mistake of this topic, and where the lesson deals with it.

Check every number by calculating it. Use the words a German school uses (Vorzeichen, Rechenzeichen, ...) and show the German term once in the Turkish version.

## 2. Script rules

- 20 to 30 beats, about 3 minutes. One thought per beat, at most two short sentences, at most 130 characters.
- Order: the task, the parts, the idea step by step, back to the task, calculate, check another way, invite to practise.
- Say what the rule does **not** cover.
- Two or three questions, always at the hardest places. The beat after a question gives the answer and the reason. Each question needs a hint beat (`"hint": n`). The right answer must not always be the same button.
- A hint shows the picture again and asks. It never gives the answer.
- `say`: numbers and signs as words. Put `|` before a clause that starts something on screen, best where a speaker pauses anyway. The beat is still spoken in one go.
- An unknown number gets a letter that exists in both alphabets, never x, q or w, and the same letter in both languages. Choose one that starts with a consonant in Turkish and is not the first letter of another thing in the lesson; `m` ("me" / "em") works. In `say`, write the letter as it is spoken.
- Calculation signs as in school: German "·" and ":", Turkish "×" and ":". So never use ":" for "unknown" in a calculation.

## 3. Build

```bash
cp -r tools/template lessons/<subject>/<lesson>      # lower case, German, no umlauts
```
1. `script.json`, then `tools/setup.sh` (first time only) and `python3 tools/build_audio.py lessons/<subject>/<lesson>`. It needs `GOOGLE_TTS_API_KEY` in `.env`; never print the key. If it is missing, ask the owner.
2. `lesson.js`: `texts`, one scene per beat, `quizzes`, `lab`, `practice`. Set `id` to `<subject>/<lesson>`.
   Practice needs at least four question forms per level, not only new numbers: otherwise a child learns the order of the signs by heart. Give every task a `form`, and let each form come once before one is repeated (`deal` in `lessons/mathe/hoehenunterschied/lesson.js`). Good forms: ask backwards, say it with the opposite word, add a number that is not needed, show a wrong solution, leave out the start value, change the setting.
   Write `make(level, again)` and use `again || deal(level)`: the player asks for a form again when a child guessed or needed the solution. The `wrong` text of a step stays on screen for some seconds while the buttons rest, so it must explain, not only say "wrong".
   A task must be plain data (numbers, texts, lists; no functions, all random choices stored in it): the parent page saves it as JSON and opens the same task again. The first line of the board is saved as the question; if that is not enough, add `text: task => ...` to `practice`. Give each step a question `q` if the board shows one.
3. `thumb.svg`: the key picture, 320x180, same colours as hex values, no text elements (outline the letters).
4. An entry in `lessons/catalog.js`.

What a lesson can use:
- `Aha`: `t` texts, `cue(id, i)` start of a spoken clause, `still`, `walk`, `clamp`, `ease`, `rnd`, `num` and `sign` (real minus sign).
- Pose fields: top of `engine/stage.js`. For a topic without a number line use `dom: null, figure: false` and draw with `extra`.
- Board classes: `engine/engine.css`, section "Board pieces". Wrap long expressions in `.fit`.

## 4. Look of the pictures

- One flat background. Take every colour from `colors` (defined once in `engine/engine.css`), never a hex value in a lesson. No scenery, gradients, shadows or decoration.
- Fixed things are thin (2 px), moving things are thick (6 px). Shapes such as stones are filled with `colors.soft`, without an outline.
- Colour only where it carries meaning, the same meaning in the whole lesson.
- A movement starts with the word that names it: use `cue`, not a guessed fraction.
- Highlight by dimming the rest (`.dim`), not by boxes.

## 5. Check

1. Add `tests/test_<lesson>.py` that calculates the practice answers independently in Python, like `tests/test_klammern.py`.
2. `python3 -m pytest tests -q` must pass.
3. Take screenshots of 5 or 6 key beats at 360 and 760 px width and look at them. Tests do not see ugly.
4. Open a PR. In it, say that you have not listened to the audio. The owner listens before merging.

## Mistakes already made

| Mistake | Rule |
|---|---|
| sherpa-onnx 2.x gave empty audio | Keep the version pinned in `tools/setup.sh` |
| First sound of a sentence was cut and heard as an extra consonant | Trim softly, `build_audio.py` does it |
| Cues found by looking for silence were wrong in German (hard t, k, p) | Mark clauses with `\|` |
| The same question opened again after a right answer | Trigger when the end is *crossed*, see `was` in `player.js` |
| Turkish sounded odd and "Zirve," was not understood: each clause was spoken on its own by a weak voice | Speak whole sentences (`tools/google_voice.py`) and find the cues afterwards (`tools/align.py`) |
| Long expressions overlapped on phones | `.fit`, and test at 360 px |
| "He" and "the pitch" stayed in the text after the figure changed | After a change of picture, reread every caption in both languages |
| `tools/setup.sh` found no sherpa-onnx wheel on Python 3.15 | Run setup and build in a venv with an older Python (3.9 worked) |
| In an `extra` drawing, lines ran through labels and short arrows became blobs; the tests saw nothing | Give SVG labels an outline in the background colour, zoom in on small differences, and screenshot the try-out at both ends of every slider |
| The help picture after a wrong choice was drawn from the true values and showed the asked number | Draw help pictures only from what the task gives, and test picture, board and help picture of every form for the answer |
| A click test hung now and then: the mouse rested on the lower edge of an `.ask` button and the hover lift made it shake | Move the mouse away before a test clicks a choice |
| "iks" for x was spelled out as "i ka se" by the Turkish voice, nobody noticed before the owner listened | Another letter, see section 2. For a doubtful word, compare its spoken length with a one-syllable word in the same sentence |
