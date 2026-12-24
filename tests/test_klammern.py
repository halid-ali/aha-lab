"""Independent check of the maths: the shown task is calculated again in Python and compared with the lesson's own answer."""
import re
import pytest

PATH = 'lessons/mathe/klammern-aufloesen/index.html'


def calc(expression):
    e = expression.replace('−', '-').replace(' ', '')
    assert re.fullmatch(r'[-+()\d]+', e), e
    return eval(e)


def as_text(task):
    out = ''
    for x in task:
        out += {1: '+', -1: '-', None: ''}[x['op']]
        out += f"({'-' if x['sg'] < 0 else '+'}{x['n']})" if x['br'] else str(x['n'])
    return out


@pytest.mark.parametrize('level', [0, 1, 2])
def test_generated_tasks(open_page, level):
    page = open_page(PATH)
    page.click('[data-tab=practice]')
    for _ in range(60):
        task = page.evaluate(f'Aha.test.task({level})')
        assert page.evaluate('Aha.test.answer()') == calc(as_text(task)), as_text(task)


@pytest.mark.parametrize('text, result', [
    ('(+125) + (-78) + (+93) - (-45)', 185), ('(-12)+(-7)-(+30)', -49), ('-5 + 3 - (-8)', 6), ('-(-4) - (+9)', -5),
    ('(−7) + (−3) =', -10), ('12 - (-7)', 19), ('(-1)+(2)+(3)+(4)+(5)+(-6)', 7)])
def test_own_task(open_page, text, result):
    page = open_page(PATH)
    page.click('[data-tab=practice]')
    page.fill('#own', text)
    page.click('#ownB')
    assert page.evaluate('Aha.test.answer()') == result == calc(text.rstrip('= '))


@pytest.mark.parametrize('text', ['abc', '12 - (-7', '5', '(1)(2)', '1+2+3+4+5+6+7', '3 * 4', ''])
def test_unreadable_own_task_is_explained(open_page, text):
    page = open_page(PATH)
    page.click('[data-tab=practice]')
    page.fill('#own', text)
    page.click('#ownB')
    assert '(-12)' in page.inner_text('#msg')


def test_wrong_sign_gets_its_own_feedback(open_page):
    page = open_page(PATH)
    page.click('[data-tab=practice]')
    page.fill('#own', '(-12) + (-7)')
    page.click('#ownB')
    page.click('[data-a="1"]')
    page.fill('#ans', '19')
    page.click('#chk')
    assert 'işaretine' in page.inner_text('#msg')
