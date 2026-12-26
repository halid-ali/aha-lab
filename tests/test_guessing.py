"""The brake against guessing in the practice tab: it must slow down a child that guesses and never block one that thinks."""
import pytest
from conftest import LESSONS

each = pytest.mark.parametrize('lesson', LESSONS)
T = 'Aha.test'
FITS = '() => document.documentElement.scrollWidth <= document.documentElement.clientWidth'


def practice(open_page, lesson, width=360):
    page = open_page(f'lessons/{lesson}/index.html', width)
    page.click('[data-tab=practice]')
    page.wait_for_timeout(60)
    return page


def press(page, i):
    """A plain click event. page.click would wait until the button is free again."""
    page.evaluate(f"document.querySelector('[data-a=\"{i}\"]').click()")


def resting(page):
    return page.get_attribute('.ask button >> nth=0', 'aria-disabled') == 'true'


def wake(page):
    page.evaluate(f'{T}.wake()')
    page.wait_for_function(f'{T}.rest() <= 0')
    page.wait_for_timeout(60)


def miss(page):
    step = page.evaluate(f'{T}.step()')
    press(page, 1 if step == 0 else 0)
    return step


def finish(page):
    while (step := page.evaluate(f'{T}.step()')) >= 0:
        page.wait_for_selector(f'[data-a="{step}"]')
        press(page, step)
        page.wait_for_timeout(40)
    page.fill('#ans', str(page.evaluate(f'{T}.answer()')))
    page.click('#chk')
    assert page.is_hidden('#ansF')


def task_with_steps(page, level=1):
    for _ in range(40):
        task = page.evaluate(f'{T}.task({level})')
        if page.evaluate(f'{T}.step()') >= 0:
            page.wait_for_selector('[data-a]')
            page.wait_for_timeout(60)
            return task
    raise AssertionError('no task with a decision')


@each
def test_buttons_rest_after_a_wrong_choice(open_page, lesson):
    page = practice(open_page, lesson)
    task_with_steps(page)
    assert not resting(page)
    step = miss(page)
    assert resting(page) and 2.5 < page.evaluate(f'{T}.rest()') < 4
    why = page.inner_text('#msg')
    press(page, step)
    page.wait_for_timeout(60)
    assert page.evaluate(f'{T}.step()') == step and page.inner_text('#msg') == why, 'a resting button must do nothing'
    page.click('#lang')
    page.wait_for_timeout(60)
    assert resting(page), 'a change of language must not wake the buttons'
    page.wait_for_function(f'{T}.rest() <= 0', timeout=8000)
    assert not resting(page)
    page.click(f'[data-a="{step}"]')


@each
def test_second_wrong_choice_shows_the_right_one(open_page, lesson):
    page = practice(open_page, lesson)
    for lang in ('tr', 'de'):
        task_with_steps(page)
        before = page.inner_text('#board')
        miss(page)
        wake(page)
        step = miss(page)
        right = page.locator('.ask button.right')
        assert right.count() == 1 and right.get_attribute('data-a') == str(step)
        assert page.inner_text('#msg').startswith({'tr': 'Yeşil olan doğru.', 'de': 'Grün ist richtig.'}[lang])
        assert page.evaluate(FITS)
        wake(page)
        assert page.inner_text('#board') != before and not page.locator('.right').count(), 'the lesson goes on after the solution'
        finish(page)
        assert {'tr': 'Üst üste', 'de': 'hintereinander'}[lang] not in page.inner_text('#msg')
        page.click('#lang')


@each
def test_second_wrong_number_shows_the_hint(open_page, lesson):
    page = practice(open_page, lesson)
    task_with_steps(page)
    while (step := page.evaluate(f'{T}.step()')) >= 0:
        page.wait_for_selector(f'[data-a="{step}"]')
        press(page, step)
        page.wait_for_timeout(40)
    page.click('#hint')
    hint = page.inner_text('#msg')
    answer = page.evaluate(f'{T}.answer()')
    for wrong, shown in ((answer + 7001, False), (answer + 7001, False), (answer + 7002, True)):
        page.fill('#ans', str(wrong))
        page.click('#chk')
        assert (hint in page.inner_text('#msg')) == shown, 'the same number twice is one mistake'
    assert page.evaluate(f'{T}.rest()') > 0
    page.fill('#ans', str(answer))
    page.press('#ans', 'Enter')
    assert page.is_visible('#ansF'), 'the check rests too'
    wake(page)
    page.click('#chk')
    assert page.is_hidden('#ansF')


@each
def test_a_hard_form_comes_back(open_page, lesson):
    page = practice(open_page, lesson)
    if not page.evaluate(f'{T}.current().form'):
        pytest.skip('no question forms')
    page.click('#lv button >> nth=1')
    while page.evaluate(f'{T}.step()') < 0:
        page.click('#new')
    form = page.evaluate(f'{T}.current().form')
    page.wait_for_selector('[data-a]')
    miss(page)
    wake(page)
    miss(page)
    wake(page)
    finish(page)
    for _ in range(2):
        page.click('#new')
        assert 'zor gelmişti' not in page.inner_text('#msg')
        finish(page)
    page.click('#new')
    assert page.evaluate(f'{T}.current().form') == form
    assert 'zor gelmişti' in page.inner_text('#msg')
    finish(page)
    page.click('#new')
    assert 'zor gelmişti' not in page.inner_text('#msg')


@each
def test_one_mistake_is_not_punished(open_page, lesson):
    page = practice(open_page, lesson)
    task_with_steps(page)
    miss(page)
    wake(page)
    finish(page)
    assert 'Çok iyi' in page.inner_text('#msg')
