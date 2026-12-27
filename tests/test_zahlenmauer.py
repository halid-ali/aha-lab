"""Independent check of the maths: every practice task is solved again in Python from the plain wall data alone."""
import re
from fractions import Fraction
from math import comb
import pytest

PATH = 'lessons/mathe/zahlenmauer/index.html'
FORMS = [['top', 'edge', 'middle', 'fill', 'fix', 'start'], ['mid', 'row', 'equal', 'story', 'wrong', 'sum'], ['edge', 'grow', 'rise', 'four', 'tall', 'fix']]
PITCH = '[...document.querySelectorAll("#pitch text")].map(e => e.textContent).join(" | ")'
# The choices may hold any number, so the board is read without them
BOARD = '''(() => { const b = document.querySelector("#board").cloneNode(true); b.querySelectorAll(".ask").forEach(e => e.remove());
  return b.textContent; })()'''


def cell(rows, key):
    """A stone as a sum of the bottom stones: its coefficients."""
    r, c = (int(v) for v in key.split(','))
    return [Fraction(comb(r, i - c)) if 0 <= i - c <= r else Fraction(0) for i in range(rows)]


def system(rows, equations):
    """Gaussian elimination. Returns the reduced rows, or None when the numbers contradict each other."""
    done = []
    for coeff, value in equations:
        coeff, value = list(coeff), Fraction(value)
        for pivot, row, rhs in done:
            f = coeff[pivot]
            coeff, value = [a - f * b for a, b in zip(coeff, row)], value - f * rhs
        pivot = next((i for i in range(rows) if coeff[i]), None)
        if pivot is None:
            if value:
                return None
            continue
        coeff, value = [a / coeff[pivot] for a in coeff], value / coeff[pivot]
        done = [(p, [a - row[pivot] * b for a, b in zip(row, coeff)], rhs - row[pivot] * value) for p, row, rhs in done]
        done.append((pivot, coeff, value))
    return done


def value_of(done, coeff):
    """What the equations say about this sum of bottom stones, or None when they do not fix it."""
    coeff, value = list(coeff), Fraction(0)
    for pivot, row, rhs in done:
        f = coeff[pivot]
        coeff, value = [a - f * b for a, b in zip(coeff, row)], value + f * rhs
    return None if any(coeff) else value


def equations(task, without=None):
    rows = task['rows']
    out = [(cell(rows, k), v) for k, v in task['known'].items() if k != without]
    if 'sum' in task:
        out.append(([a + b for a, b in zip(cell(rows, '0,0'), cell(rows, f'0,{rows - 1}'))], task['sum']))
    if task.get('equal'):
        out.append(([a - b for a, b in zip(cell(rows, '0,0'), cell(rows, f'0,{rows - 1}'))], 0))
    return out


def solve(task):
    """(answer, all stones that the data fixes)."""
    rows, without = task['rows'], None
    keys = [f'{r},{c}' for r in range(rows) for c in range(rows - r)]
    if task['level'] == 0 and task['form'] == 'fix':
        # Exactly one stone can be the wrong one
        fits = [k for k in keys if system(rows, equations(task, k)) is not None]
        assert system(rows, equations(task)) is None and fits == [task['bad']] == [task['ask']], task
        without = fits[0]
    done = system(rows, equations(task, without))
    assert done is not None, task
    values = {k: value_of(done, cell(rows, k)) for k in keys}
    if task['form'] in ('grow', 'rise'):
        per_step = cell(rows, f'{rows - 1},0')[1]   # how much the top grows when the middle grows by one
        answer = per_step * task['change'] if task['form'] == 'grow' else task['change'] / per_step
    else:
        answer = values[task['ask']]
    assert answer is not None and answer.denominator == 1 and answer > 0, task
    for v in values.values():
        assert v is None or v.denominator == 1 and v > 0, task
    return int(answer), values


def shown(task):
    """Numbers that a task gives away on purpose."""
    return set(task['known'].values()) | {task[k] for k in ('sum', 'change', 'claim') if k in task}


def numbers(text):
    return {int(n) for n in re.findall(r'\d+', text)}


def choose(page, i):
    """Clicks a choice. The mouse leaves first: resting on the lower edge of a button, the hover lift makes it shake forever."""
    page.mouse.move(0, 0)
    page.click(f'[data-a="{i}"]')


def practice(open_page, lang='tr', width=720):
    page = open_page(PATH, width)
    if lang == 'de':
        page.click('#lang')
    page.click('[data-tab=practice]')
    return page


def frames(page):
    page.evaluate('() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')


def task_of(page, level, form):
    for _ in range(40):
        task = page.evaluate(f'Aha.test.task({level})')
        if task['form'] == form:
            frames(page)
            return task
    raise AssertionError(f'{form} never came')


@pytest.mark.parametrize('level', [0, 1, 2])
def test_generated_tasks(open_page, level):
    page = practice(open_page)
    forms, triangles, asked, blocks = [], set(), set(), 0
    for _ in range(300):
        task = page.evaluate(f'Aha.test.task({level})')
        answer, values = solve(task)
        assert page.evaluate('Aha.test.answer()') == answer, task
        assert all(v < 4000 for v in values.values() if v is not None), task
        forms.append(task['form'])
        blocks += bool(task.get('block'))
        if level == 0 and task['form'] == 'start':
            tri = [['2,0', '1,0', '1,1'], ['1,0', '0,0', '0,1'], ['1,1', '0,1', '0,2']]
            counts = [sum(k in task['known'] for k in t) for t in tri]
            assert counts.count(2) == 1 and max(counts) == 2 and counts.index(2) == task['tri'], task
            assert task['ask'] in tri[task['tri']] and task['ask'] not in task['known'], task
            triangles.add(task['tri'])
        if level == 1:
            assert set(task['known']) <= {'2,0', '0,0', '0,2'}, 'only the top and the edges are known: ' + str(task)
            asked.add((task['form'], task['ask']))
        if level == 2 and task['form'] == 'tall':
            assert set(task['known']) == {'3,0', '0,0', '0,3', '0,1' if task['ask'] == '0,2' else '0,2'}, task
    assert set(forms) == set(FORMS[level])
    assert all(a != b for a, b in zip(forms, forms[1:])), 'the same form twice in a row'
    assert max(forms.count(f) for f in FORMS[level]) - min(forms.count(f) for f in FORMS[level]) <= 2
    assert blocks, 'no task in the block world'
    if level == 0:
        assert triangles == {0, 1, 2}
        # Only every sixth task has a wrong stone. 300 tasks missed one of the six stones now and then, 6000 practically never do
        bad = page.evaluate("[...new Set(Array.from({length: 6000}, () => Aha.test.task(0)).filter(k => k.form === 'fix').map(k => k.bad))]")
        assert len(bad) == 6, bad
    if level == 1:
        assert {('row', '1,0'), ('row', '1,1')} <= asked


@pytest.mark.parametrize('lang', ['tr', 'de'])
@pytest.mark.parametrize('level', [0, 1, 2])
def test_every_form_hides_its_answer_until_it_is_solved(open_page, lang, level):
    page = practice(open_page, lang, 360)
    for form in FORMS[level]:
        for _ in range(2):
            task = task_of(page, level, form)
            answer, _values = solve(task)
            secret = answer not in shown(task)

            def check(where):
                text = page.evaluate(PITCH) + ' ' + page.evaluate(BOARD)
                assert 'undefined' not in text and 'NaN' not in text, (where, text)
                if secret:
                    assert answer not in numbers(page.evaluate(PITCH)), (where, task)
                    assert not re.search(rf'= {answer}\b', page.evaluate(BOARD)), (where, task)

            check('new task')
            if level == 0 and form == 'start':
                assert '?' not in page.evaluate(PITCH), 'the question mark gives the triangle away'
            while (step := page.evaluate('Aha.test.step()')) >= 0:
                page.wait_for_selector(f'[data-a="{step}"]')
                labels = page.locator('.ask button').all_inner_texts()
                assert len(set(labels)) == len(labels) >= 2, labels
                choose(page, 1 if step == 0 else 0)
                page.wait_for_timeout(700)
                check('help picture')
                assert page.inner_text('#msg')
                page.evaluate('Aha.test.wake()')   # the buttons rest after a wrong choice
                choose(page, step)
                frames(page)
                check('after a decision')
            page.click('#hint')
            hint = page.inner_text('#msg')
            assert hint and not re.search(r'\d', hint) and 'undefined' not in hint, hint


@pytest.mark.parametrize('level', [1, 2])
def test_right_choice_is_not_always_in_the_same_place(open_page, level):
    page = practice(open_page)
    places = {}
    # Some choices are first three times out of four, so a fixed small number of tasks failed by chance.
    # At least 90 tasks, then only until every choice has moved
    for n in range(900):
        if n >= 90 and all(len(seen) > 1 for seen in places.values()):
            break
        task = page.evaluate(f'Aha.test.task({level})')
        i = 0
        while (step := page.evaluate('Aha.test.step()')) >= 0:
            page.wait_for_selector(f'[data-a="{step}"]')
            places.setdefault((task['form'], i), set()).add(step)
            choose(page, step)
            frames(page)
            i += 1
    for key, seen in places.items():
        assert len(seen) > 1, f'{key}: always choice {seen}'


@pytest.mark.parametrize('lang', ['tr', 'de'])
@pytest.mark.parametrize('level,form', [(1, 'wrong'), (2, 'fix')])
def test_shown_solution_is_really_wrong(open_page, lang, level, form):
    page = practice(open_page, lang, 360)
    kinds, wanted = set(), {None} if level == 1 else {'edge', 'once'}
    for n in range(60):   # at least 8 tasks, then until both kinds of mistake have come
        if n >= 8 and kinds == wanted:
            break
        task = task_of(page, level, form)
        answer, _values = solve(task)
        calc, claim = re.search(r'm = ([\d() +−:]+?) = (\d+)', page.evaluate(BOARD)).groups()
        assert Fraction(eval(calc.replace('−', '-').replace(':', '/'))) == int(claim) == task['claim'] != answer, (calc, claim, task)
        if level == 1:
            assert int(claim) == 2 * answer, 'this one forgot to halve'
        kinds.add(task.get('kind'))
    assert kinds == wanted


@pytest.mark.parametrize('form,level,wrong,word', [
    ('mid', 1, lambda a, t: 2 * a, 'yarıya böl'),
    ('mid', 1, lambda a, t: t['known']['2,0'] - t['known']['0,0'], 'ikisi de'),
    ('grow', 2, lambda a, t: t['change'], 'iki kere'),
    ('rise', 2, lambda a, t: t['change'], 'iki m'),
    ('tall', 2, lambda a, t: 3 * a, 'toplamı'),
])
def test_typical_mistakes_get_their_own_feedback(open_page, form, level, wrong, word):
    page = practice(open_page)
    task = task_of(page, level, form)
    answer, _values = solve(task)
    while (step := page.evaluate('Aha.test.step()')) >= 0:
        page.wait_for_selector(f'[data-a="{step}"]')
        choose(page, step)
        frames(page)
    page.fill('#ans', str(wrong(answer, task)))
    page.click('#chk')
    assert word in page.inner_text('#msg')


# Beat before the answer is known -> what neither the picture nor the board may show yet
HIDDEN = {'c5': ['2×', '2 ×', '2 ·'], 'd2': ['405', '230 + 175'], 'd4': ['300']}


@pytest.mark.parametrize('beat', list(HIDDEN))
def test_question_and_hint_do_not_show_the_answer(open_page, beat):
    page = open_page(PATH, 360)
    page.wait_for_function('Aha.test.state().audio')
    start, length, quiz = next(b[1:] for b in page.evaluate('Aha.test.beats()') if b[0] == beat)
    page.evaluate(f'Aha.test.seek({start + length - .6})')
    page.click('#play')
    page.wait_for_function(f"Aha.test.state().quiz === '{beat}'")
    frames(page)
    for answer in HIDDEN[beat]:
        assert answer not in page.evaluate(PITCH) + page.evaluate(BOARD)
    right = page.evaluate(f'Aha.test.quiz({quiz})')
    page.click(f'[data-q="{1 if right == 0 else 0}"]')
    page.wait_for_function('Aha.test.state().hint')
    while page.evaluate('Aha.test.state().hint'):
        for answer in HIDDEN[beat]:
            assert answer not in page.evaluate(PITCH) + page.evaluate(BOARD)
        page.wait_for_timeout(300)


@pytest.mark.parametrize('lang', ['tr', 'de'])
def test_nothing_says_twice_before_the_question_is_answered(open_page, lang):
    page = open_page(PATH, 360)
    if lang == 'de':
        page.click('#lang')
    page.wait_for_function('Aha.test.state().audio')
    for beat, start, length, _quiz in page.evaluate('Aha.test.beats()'):
        for part in (.1, .5, .9):
            page.evaluate(f'Aha.test.seek({start + length * part})')
            frames(page)
            text = page.evaluate(BOARD) + ' ' + page.evaluate(PITCH)
            assert not re.search(r'2 ?[×·]|iki kere|zweimal|doppelt', text, re.I), (beat, text)
            assert '300' not in numbers(text), (beat, text)
        if beat == 'c5':
            break


@pytest.mark.parametrize('end', ['min', 'max'])
def test_try_out_at_both_ends_of_every_slider(open_page, end):
    page = open_page(PATH, 360)
    page.click('[data-tab=lab]')
    for key in ('a', 'x', 'd'):
        page.eval_on_selector(f'#lab-{key}', f'el => {{ el.value = el.{end}; el.dispatchEvent(new Event("input")); }}')
    a, x, d = (int(page.input_value(f'#lab-{k}')) for k in ('a', 'x', 'd'))
    frames(page)
    assert str(a + 2 * x + d) in page.evaluate(PITCH) and str(a + 2 * x + d) in page.inner_text('#labMsg')
    fits = page.evaluate('() => { const b = document.getElementById("board"); return b.scrollWidth <= b.clientWidth && document.documentElement.scrollWidth <= innerWidth; }')
    assert fits


@pytest.mark.parametrize('form', ['grow', 'rise'])
def test_growth_is_not_called_x(open_page, form):
    """These tasks ask how much a stone grows, not for the stone x."""
    page = open_page(PATH)
    page.click('[data-tab=practice]')
    for _ in range(20):
        if page.evaluate('Aha.test.task(2)')['form'] == form:
            break
    page.wait_for_timeout(60)
    while (step := page.evaluate('Aha.test.step()')) >= 0:
        page.click(f'[data-a="{step}"]')
        page.mouse.move(2, 2)
        page.wait_for_timeout(60)
    answer = page.evaluate('Aha.test.answer()')
    page.fill('#ans', str(answer))
    page.click('#chk')
    page.wait_for_timeout(100)
    board = page.inner_text('#board')
    assert f'+{answer}' in board and not re.search(r'\bm\b', board), board


@pytest.mark.parametrize('lang', ['tr', 'de'])
def test_the_unknown_stone_is_never_called_x(open_page, lang):
    """The Turkish voice cannot speak x, so the whole lesson says m."""
    page = open_page(PATH)
    if lang == 'de':
        page.click('#lang')
    shown = '[...document.querySelectorAll("#board, #msg, #cap, #pitch")].map(e => e.textContent).join(" ")'
    for beat, start, length, _ in page.evaluate('Aha.test.beats()'):
        page.evaluate(f'Aha.test.seek({start + length * .96})')
        page.wait_for_timeout(40)
        assert not re.search(r'\bx\b', page.evaluate(shown)), beat
    page.click('[data-tab=practice]')
    for level in range(3):
        for _ in range(12):
            form = page.evaluate(f'Aha.test.task({level})')['form']
            while True:
                page.wait_for_timeout(40)
                assert not re.search(r'\bx\b', page.evaluate(shown)), (level, form, page.evaluate(shown))
                if (step := page.evaluate('Aha.test.step()')) < 0:
                    break
                page.mouse.move(2, 2)
                page.click(f'[data-a="{step}"]')
