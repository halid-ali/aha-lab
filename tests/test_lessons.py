"""Runs every lesson in a real browser."""
import pytest
from conftest import LESSONS

each = pytest.mark.parametrize('lesson', LESSONS)
T = 'Aha.test'
PLAIN = ['mathe/klammern-aufloesen']   # practice without question forms, only the numbers and signs change
FITS = '''() => { const b = document.getElementById('board'), d = document.documentElement;
  return [d.scrollWidth <= d.clientWidth, b.scrollWidth <= b.clientWidth, b.scrollHeight <= b.clientHeight + 1]; }'''


def ready(page):
    page.wait_for_function(f'{T}.state().audio', timeout=10000)


@each
@pytest.mark.parametrize('width', [360, 720, 1280])
def test_every_scene_draws_and_fits(open_page, lesson, width):
    page = open_page(f'lessons/{lesson}/index.html', width)
    for _ in ('tr', 'de'):
        ready(page)
        for beat, start, length, _quiz in page.evaluate(f'{T}.beats()'):
            for part in (.05, .5, .97):
                page.evaluate(f'{T}.seek({start + length * part})')
                page.evaluate('() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
                assert page.evaluate(FITS) == [True, True, True], f'{beat} at {part}, width {width}, {page.evaluate(f"{T}.state().lang")}'
                assert page.inner_text('#cap')
        page.click('#lang')


@each
def test_narration_matches_the_timeline(open_page, lesson):
    page = open_page(f'lessons/{lesson}/index.html')
    for lang in ('tr', 'de'):
        end = page.evaluate(f"BEATS.at(-1)['{lang}'][1] + BEATS.at(-1)['{lang}'][2]")
        length = page.evaluate(f"() => new Promise(r => {{ const a = new Audio('audio-{lang}.mp3'); a.onloadedmetadata = () => r(a.duration); }})")
        assert abs(end - length) < .3


@each
def test_quizzes_stop_help_and_continue(open_page, lesson):
    page = open_page(f'lessons/{lesson}/index.html')
    ready(page)
    for beat, start, length, quiz in page.evaluate(f'{T}.beats()'):
        if not quiz:
            continue
        page.evaluate(f'{T}.seek({start + length - .6})')
        if not page.evaluate(f'{T}.state().playing'):
            page.click('#play')
        page.wait_for_function(f"{T}.state().quiz === '{beat}'", timeout=5000)
        right = page.evaluate(f'{T}.quiz({quiz})')
        page.click(f'[data-q="{1 if right == 0 else 0}"]')
        page.wait_for_function(f'{T}.state().hint', timeout=2000)
        assert page.evaluate(f'{T}.state().quiz') == beat, 'a wrong answer must not continue the lesson'
        page.click(f'[data-q="{right}"]')
        page.wait_for_timeout(500)
        state = page.evaluate(f'{T}.state()')
        assert state['quiz'] is None and state['playing'] and state['time'] > start + length - .1


@each
def test_right_answer_is_not_always_the_same_button(open_page, lesson):
    page = open_page(f'lessons/{lesson}/index.html')
    places = [page.evaluate(f'{T}.quiz({quiz})') for *_, quiz in page.evaluate(f'{T}.beats()') if quiz]
    assert len(places) < 2 or len(set(places)) > 1, places


@each
def test_end_is_remembered(open_page, lesson):
    page = open_page(f'lessons/{lesson}/index.html')
    ready(page)
    _, start, length, _ = page.evaluate(f'{T}.beats()')[-1]
    page.evaluate(f'{T}.seek({start + length - .5})')
    page.click('#play')
    page.wait_for_function(f"localStorage.getItem('aha:done:{lesson}') === '1'", timeout=5000)
    assert not page.evaluate(f'{T}.state().playing')


@each
@pytest.mark.parametrize('width', [360, 720])
def test_try_out(open_page, lesson, width):
    page = open_page(f'lessons/{lesson}/index.html', width)
    if not page.query_selector('[data-tab=lab]'):
        pytest.skip('no try-out tab')
    page.click('[data-tab=lab]')
    for slider in page.query_selector_all('#labC input[type=range]'):
        shown = page.inner_text(f'#labo-{slider.get_attribute("id")[4:]}')
        assert shown == slider.input_value(), 'the start value lies outside the range of the slider'
    for button in page.query_selector_all('#labC button'):
        button.click()
        page.wait_for_timeout(60)
        assert page.inner_text('#labMsg')
        assert page.evaluate(FITS) == [True, True, True]


@each
@pytest.mark.parametrize('level', [0, 1, 2])
def test_practice_can_be_solved(open_page, lesson, level):
    page = open_page(f'lessons/{lesson}/index.html', 360)
    if not page.query_selector('[data-tab=practice]'):
        pytest.skip('no practice tab')
    page.click('[data-tab=practice]')
    for _ in range(8):
        page.evaluate(f'{T}.task({level})')
        while (step := page.evaluate(f'{T}.step()')) >= 0:
            page.wait_for_selector(f'[data-a="{step}"]')
            assert page.evaluate(FITS) == [True, True, True]
            page.click(f'[data-a="{step}"]')
            page.wait_for_timeout(40)
        page.fill('#ans', str(page.evaluate(f'{T}.answer()')))
        page.click('#chk')
        assert page.is_hidden('#ansF'), 'the right answer was not accepted'
        page.wait_for_timeout(40)
        assert page.evaluate(FITS) == [True, True, True]


@each
def test_practice_has_different_question_forms(open_page, lesson):
    if lesson in PLAIN:
        pytest.skip('plain calculations, not word problems')
    page = open_page(f'lessons/{lesson}/index.html')
    page.click('[data-tab=practice]')
    for level in range(3):
        forms = {page.evaluate(f'{T}.task({level})').get('form') for _ in range(60)}
        assert None not in forms and len(forms) >= 4, f'level {level + 1}: {forms}'


def test_portal_lists_and_opens_lessons(open_page):
    for width in (360, 1280):
        page = open_page('index.html', width)
        assert page.locator('.list a').count() == len(LESSONS)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.click('#lang')
        assert page.get_attribute('html', 'lang') == 'de'
        page.click('.list a >> nth=0')
        page.wait_for_selector('#play')
        page.click('#home')
        page.wait_for_selector('.list')
