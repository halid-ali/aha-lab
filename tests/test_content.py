"""Checks on the files alone: fast, no browser."""
import json, re
import pytest
from conftest import LESSONS, ROOT


def script(lesson):
    return json.loads((ROOT / 'lessons' / lesson / 'script.json').read_text('utf-8'))


def beats(lesson):
    text = (ROOT / 'lessons' / lesson / 'beats.js').read_text('utf-8')
    return json.loads(text[text.index('['  , text.index('BEATS')):text.rindex(']') + 1])


def test_every_lesson_is_in_the_catalog():
    catalog = (ROOT / 'lessons/catalog.js').read_text('utf-8')
    assert sorted(re.findall(r"path: '([^']+)'", catalog)) == LESSONS


@pytest.mark.parametrize('lesson', LESSONS)
def test_files_are_complete(lesson):
    for name in ('index.html', 'lesson.js', 'script.json', 'beats.js', 'audio-tr.mp3', 'audio-de.mp3', 'thumb.svg'):
        assert (ROOT / 'lessons' / lesson / name).stat().st_size > 0, name
    assert f"id: '{lesson}'" in (ROOT / 'lessons' / lesson / 'lesson.js').read_text('utf-8')


@pytest.mark.parametrize('lesson', LESSONS)
def test_audio_was_rebuilt_after_the_last_text_change(lesson):
    s, b = script(lesson), beats(lesson)
    assert [x['id'] for x in s] == [x['id'] for x in b]
    for x, y in zip(s, b):
        for lang in ('tr', 'de'):
            assert x[lang]['caption'] == y[lang][0], f'{x["id"]} {lang}: run tools/build_audio.py'
            assert x[lang].get('say', '').count('|') == len(y[lang][3]), f'{x["id"]} {lang}: run tools/build_audio.py'


@pytest.mark.parametrize('lesson', LESSONS)
def test_spoken_text(lesson):
    for x in script(lesson):
        for lang in ('tr', 'de'):
            say = x[lang].get('say', x[lang]['caption'])
            assert not re.search(r'[\d+−=()]', say), f'{x["id"]} {lang}: write numbers and signs as words in "say"'
            assert len(x[lang]['caption']) <= 130, f'{x["id"]} {lang}: too long for one beat, split it'


@pytest.mark.parametrize('lesson', LESSONS)
def test_unknown_numbers_have_a_letter_that_both_languages_can_speak(lesson):
    for x in script(lesson):
        for lang in ('tr', 'de'):
            text = x[lang]['caption'] + ' ' + x[lang].get('say', '')
            assert not re.search(r'\b([xqw]|iks|ix)\b', text, re.I), f'{x["id"]} {lang}: the Turkish voice cannot speak this letter, use m'


@pytest.mark.parametrize('lesson', LESSONS)
def test_every_quiz_has_a_spoken_hint(lesson):
    s = script(lesson)
    assert sorted(x['quiz'] for x in s if 'quiz' in x) == sorted(x['hint'] for x in s if 'hint' in x)
