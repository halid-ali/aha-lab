# aha-lab

Public site with narrated, interactive school lessons (Turkish and German). README.md has the structure and commands.

## Rules
- **The repo is public.** Never write a child's name, school, class, marks or results anywhere: code, commits, PRs, issues.
- New lesson: use the `new-lesson` skill. Copy `tools/template/`, never write a player or a stick figure again.
- A lesson needs only its own folder and one entry in `lessons/catalog.js`. Change `engine/` in a separate PR, because it touches every lesson.
- After a change to `script.json`, run `tools/build_audio.py`. `beats.js` and the mp3 files are built, never edited.
- Run `python3 -m pytest tests -q` before each commit. Work on a branch and open a PR. The owner merges.
- Code comments in English. Talk to the owner in Turkish.

## Local memory
`.memory/` is ignored by git and exists only on the owner's Mac. If it is there:
- At the start, read `.memory/durum.md` and `.memory/hatalar.md`. Read `gozlemler.md` only when planning a lesson.
- At the end, update them: what changed, the next steps, and each new mistake with its cause and the rule that prevents it. Keep entries short and merge duplicates.
- If a mistake can be caught by a test or belongs in the skill, put it there too. Then it also helps where `.memory/` is missing.
