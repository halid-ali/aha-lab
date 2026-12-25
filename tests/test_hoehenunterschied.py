"""Independent check of the maths: every practice task is solved again in Python from its facts alone."""
import re
import pytest

PATH = 'lessons/mathe/hoehenunterschied/index.html'
SHOWN = 'document.querySelector("#pitch").textContent'


def solve(task):
    """Fills in the heights until nothing changes; a fact [upper, lower, d] says upper = lower + d."""
    h = dict([task['known']])
    for _ in task['facts']:
        for upper, lower, d in task['facts']:
            if lower in h:
                h.setdefault(upper, h[lower] + d)
            if upper in h:
                h.setdefault(lower, h[upper] - d)
    for upper, lower, d in task['facts']:
        assert h[upper] - h[lower] == d > 0
    return h


def solve_steps(page):
    while (step := page.evaluate('Aha.test.step()')) >= 0:
        page.wait_for_selector(f'[data-a="{step}"]')
        page.click(f'[data-a="{step}"]')
        page.wait_for_timeout(40)


def practice(open_page, lang='tr', width=720):
    page = open_page(PATH, width)
    if lang == 'de':
        page.click('#lang')
    page.click('[data-tab=practice]')
    return page


@pytest.mark.parametrize('level', [0, 1, 2])
def test_generated_tasks(open_page, level):
    page = practice(open_page)
    seen = set()
    for _ in range(120):
        task = page.evaluate(f'Aha.test.task({level})')
        h = solve(task)
        ask = task['ask']
        result = h[ask[0]] - h[ask[1]] if isinstance(ask, list) else h[ask]
        assert page.evaluate('Aha.test.answer()') == result, task
        assert result > 0 and all(0 < v < 4000 for v in h.values()), task
        assert set(h) == set(task['names']), task
        assert len(task['facts']) == level + 1
        # Level 1: is the upper place asked? Level 2: which kind of chain? Level 3: which village is higher?
        seen.add(ask if level == 0 else (tuple(ask) if level == 2 else (task['known'][0], ask)))
    assert len(seen) == [2, 3, 2][level], seen


@pytest.mark.parametrize('lang', ['tr', 'de'])
@pytest.mark.parametrize('level', [0, 1, 2])
def test_task_text_and_hint(open_page, lang, level):
    page = practice(open_page, lang)
    for _ in range(10):
        task = page.evaluate(f'Aha.test.task({level})')
        page.wait_for_timeout(60)
        story = page.inner_text('#board .say >> nth=0')
        numbers = [task['known'][1]] + [f[2] for f in task['facts']]
        assert [int(n) for n in re.findall(r'\d+', story)] == numbers, story
        assert ('daha yüksekte' if lang == 'tr' else 'höher als') in story
        assert 'undefined' not in story
        solve_steps(page)   # the hint belongs to the answer field, which opens after the decisions
        page.click('#hint')
        hint = page.inner_text('#msg')
        assert not re.search(r'\d', hint) and 'undefined' not in hint, hint


def test_wrong_operation_gets_its_own_feedback(open_page):
    page = practice(open_page)
    task = page.evaluate('Aha.test.task(0)')
    solve_steps(page)
    d = task['facts'][0][2]
    other = task['known'][1] - d if task['ask'] == 'hut' else task['known'][1] + d
    page.fill('#ans', str(other))
    page.click('#chk')
    assert 'Artı mı, eksi mi' in page.inner_text('#msg')


def test_height_instead_of_difference(open_page):
    page = practice(open_page)
    task = page.evaluate('Aha.test.task(2)')
    solve_steps(page)
    page.fill('#ans', str(solve(task)['v2']))
    page.click('#chk')
    assert 'yükseklik' in page.inner_text('#msg')


# Beat before the answer is known -> numbers that neither the picture nor the board may show yet
HIDDEN = {'c1': ['2081'], 'd3': ['955'], 'd7': ['110']}


@pytest.mark.parametrize('beat', list(HIDDEN))
def test_question_and_hint_do_not_show_the_answer(open_page, beat):
    page = open_page(PATH)
    page.wait_for_function('Aha.test.state().audio')
    start, length, quiz = next(b[1:] for b in page.evaluate('Aha.test.beats()') if b[0] == beat)
    page.evaluate(f'Aha.test.seek({start + length - .6})')
    page.click('#play')
    page.wait_for_function(f"Aha.test.state().quiz === '{beat}'")
    page.wait_for_timeout(100)
    # The answer may stand in the buttons themselves, so the board is read without them
    board = 'document.querySelector("#board").innerText.replace(document.querySelector(".ask").innerText, "")'
    for number in HIDDEN[beat]:
        assert number not in page.evaluate(SHOWN) + page.evaluate(board)
    right = page.evaluate(f'Aha.test.quiz({quiz})')
    page.click(f'[data-q="{1 if right == 0 else 0}"]')
    page.wait_for_function('Aha.test.state().hint')
    while page.evaluate('Aha.test.state().hint'):
        for number in HIDDEN[beat]:
            assert number not in page.evaluate(SHOWN)
        page.wait_for_timeout(300)
