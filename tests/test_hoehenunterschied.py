"""Independent check of the maths: every practice task is solved again in Python from its facts alone."""
import re
import pytest

PATH = 'lessons/mathe/hoehenunterschied/index.html'
SHOWN = 'document.querySelector("#pitch").textContent'


def solve(task):
    """Fills in the heights until nothing changes; a fact [upper, lower, d] says upper = lower + d."""
    h = dict([task['known']] + ([task['also']] if task.get('also') else []))
    for _ in task['facts']:
        for upper, lower, d in task['facts']:
            if lower in h:
                h.setdefault(upper, h[lower] + d)
            if upper in h:
                h.setdefault(lower, h[upper] - d)
    for upper, lower, d in task['facts']:
        assert h[upper] - h[lower] == d > 0
    return h


def result(task):
    h, ask = solve(task), task['ask']
    return h[ask[0]] - h[ask[1]] if isinstance(ask, list) else h[ask]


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


FORMS = [{'up', 'down', 'upLow', 'downLow', 'gap', 'fix'}, {'up', 'down', 'mix', 'words', 'extra', 'fix'}, {'gap', 'extra', 'hidden', 'back', 'part', 'fix'}]


def task_of(page, level, form):
    for _ in range(20):
        task = page.evaluate(f'Aha.test.task({level})')
        if task['form'] == form:
            page.wait_for_timeout(60)
            return task
    raise AssertionError(f'{form} never came')


@pytest.mark.parametrize('level', [0, 1, 2])
def test_generated_tasks(open_page, level):
    page = practice(open_page)
    forms, higher, spare = [], set(), set()
    for _ in range(240):
        task = page.evaluate(f'Aha.test.task({level})')
        h = solve(task)
        assert page.evaluate('Aha.test.answer()') == result(task) > 0, task
        assert all(0 < v < 4000 for v in h.values()) and set(h) == set(task['names']), task
        numbers = [task['known'][1]] + [f[2] for f in task['facts']]
        assert not task.get('extra') or task['extra'][1] not in numbers, task
        if task.get('extra'):   # neither its place nor its size may give the spare number away
            spare |= {('kind', task['extra'][0]), ('place', task['extra'][2]), ('smallest', task['extra'][1] < min(numbers))}
        if task['form'] == 'hidden':   # solvable from the differences alone
            assert result(task) == numbers[1] + numbers[2] - numbers[3], task
        forms.append(task['form'])
        higher.add(tuple(task['ask']) if task['form'] == 'gap' else None)
    assert set(forms) == FORMS[level]
    assert all(a != b for a, b in zip(forms, forms[1:])), 'the same form twice in a row'
    assert max(forms.count(f) for f in FORMS[level]) - min(forms.count(f) for f in FORMS[level]) <= 2   # the page itself took one task when it opened
    if level:
        assert {('smallest', True), ('smallest', False), ('place', 0), ('place', level + 1)} <= spare
    if level == 2:
        assert {('v1', 'v2'), ('v2', 'v1')} <= higher


@pytest.mark.parametrize('lang', ['tr', 'de'])
@pytest.mark.parametrize('level', [0, 1, 2])
def test_task_text_and_hint(open_page, lang, level):
    page = practice(open_page, lang, 360)
    words = {'tr': ('daha yüksekte', 'daha alçakta'), 'de': ('höher als', 'tiefer als')}[lang]
    for _ in range(14):
        task = page.evaluate(f'Aha.test.task({level})')
        page.wait_for_timeout(60)
        story = page.inner_text('#board .say >> nth=0')
        numbers = [f[2] for f in task['facts']]
        if task.get('extra'):
            numbers.insert(task['extra'][2], task['extra'][1])
        given = [] if task.get('hidden') else [task['known'][1]] + ([task['also'][1]] if task.get('also') else [])
        told = [int(n) for n in re.findall(r'\d+', story)]
        assert told[:len(given + numbers)] == given + numbers, story
        assert len(told) > len(given + numbers) if task.get('claim') else told == given + numbers, story
        low = task.get('low') or []
        assert story.count(words[1]) == sum(low), story
        assert story.count(words[0]) >= len(task['facts']) - sum(low), story
        assert 'undefined' not in story and 'NaN' not in story
        solve_steps(page)   # the hint belongs to the answer field, which opens after the decisions
        page.click('#hint')
        hint = page.inner_text('#msg')
        assert hint and not re.search(r'\d', hint) and 'undefined' not in hint, hint


@pytest.mark.parametrize('level', [0, 1, 2])
def test_shown_solution_is_really_wrong(open_page, level):
    page = practice(open_page)
    for _ in range(5):
        task = task_of(page, level, 'fix')
        story = page.inner_text('#board .say >> nth=0')
        if level == 2:   # a height is given as the answer
            assert int(re.search('“(\\d+)', story)[1]) == solve(task)['v2'] != result(task), story
        else:
            sum_, claim = re.search(r'hesapladı: ([\d+− ]+) = (\d+)', story).groups()
            assert eval(sum_.replace('−', '-')) == int(claim) != result(task), story


@pytest.mark.parametrize('level', [1, 2])
def test_number_that_is_not_needed(open_page, level):
    page = practice(open_page)
    task = task_of(page, level, 'extra')
    needed = page.locator(f'.ask button:not([data-a="{page.evaluate("Aha.test.step()")}"])')
    assert needed.count() == len(task['facts']) + 1
    needed.first.click()
    assert 'lazım' in page.inner_text('#msg')
    page.evaluate('Aha.test.wake()')   # the buttons rest after a wrong choice
    page.click(f'[data-a="{page.evaluate("Aha.test.step()")}"]')
    page.wait_for_timeout(60)
    assert [b.strip() for b in page.locator('.ask button').all_inner_texts()] == ['+', '−']


def test_wrong_operation_gets_its_own_feedback(open_page):
    page = practice(open_page)
    task = task_of(page, 0, 'down')
    solve_steps(page)
    page.fill('#ans', str(task['known'][1] + task['facts'][0][2]))
    page.click('#chk')
    assert 'Artı mı, eksi mi' in page.inner_text('#msg')


def test_height_instead_of_difference(open_page):
    page = practice(open_page)
    task = task_of(page, 2, 'gap')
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
