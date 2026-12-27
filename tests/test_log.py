"""The practice log and the parent page: complete, in order, private to this browser, and the same task opens again."""
import re
import pytest
from conftest import LESSONS, ROOT

each = pytest.mark.parametrize('lesson', LESSONS)
T = 'Aha.test'
NEXT = '() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))'
PICTURE = "document.getElementById('board').innerHTML.replace(/aria-disabled=\"\\w+\"/g, '') + [...document.querySelectorAll('#pitch text, #pitch rect')].map(e => e.outerHTML).join('')"   # not the figure, it breathes


def lesson_page(open_page, lesson, on=True):
    page = open_page(f'lessons/{lesson}/index.html', 360)
    if on:
        page.evaluate('AhaLog.turn(true)')
    page.click('[data-tab=practice]')
    page.evaluate(NEXT)
    return page


def press(page, i):
    page.evaluate(NEXT)
    page.evaluate(f"document.querySelector('[data-a=\"{i}\"]').click()")


def solve(page, wrong_first=False):
    """Solves the task on screen, returns what the log must hold."""
    expected = []
    while (step := page.evaluate(f'{T}.step()')) >= 0:
        page.evaluate(NEXT)
        labels = page.locator('.ask button').all_text_contents()
        if wrong_first and not expected:
            other = 1 if step == 0 else 0
            press(page, other)
            expected.append(['pick', labels[other], False])
            page.evaluate(f'{T}.wake()')
            page.wait_for_function(f'{T}.rest() <= 0')
        press(page, step)
        expected.append(['pick', labels[step], True])
    answer = page.evaluate(f'{T}.answer()')
    for value in ([answer + 7001] if wrong_first else []) + [answer]:
        page.fill('#ans', str(value))
        page.click('#chk')
        expected.append(['type', str(value), value == answer])
    return expected


def items(page):
    return page.evaluate('AhaLog.list().flatMap(s => s.items.filter(AhaLog.seen))')


def unlock(page, pin='2468'):
    page.fill('#pin', pin)
    page.click('#pinB')


@each
def test_nothing_is_stored_before_a_parent_turns_it_on(open_page, lesson):
    page = lesson_page(open_page, lesson, on=False)
    solve(page, wrong_first=True)
    page.reload()
    assert page.evaluate("Object.keys(localStorage).filter(k => k.startsWith('aha:log'))") == []


@each
def test_every_answer_is_kept_in_order(open_page, lesson):
    page = lesson_page(open_page, lesson)
    page.click('#lv button >> nth=1')
    page.evaluate(NEXT)
    first = solve(page, wrong_first=True)
    page.click('#new')
    page.evaluate(NEXT)
    second = solve(page)
    page.reload()
    page.click('[data-tab=practice]')
    page.evaluate(NEXT)
    third = solve(page)
    assert page.evaluate('AhaLog.list().length') == 1, 'a reload continues the session'
    log = items(page)
    assert [[[e['k'], e['v'], e['ok']] for e in x['ev']] for x in log] == [first, second, third]
    for x in log:
        times = [e['t'] for e in x['ev']]
        assert x['ok'] and x['q'] and times == sorted(times) and x['open'] <= x['end'] and 0 < x['sec'] < 60
        assert '<' not in x['q'] and 'undefined' not in x['q']


def test_question_of_the_first_lesson_reads_as_a_calculation(open_page):
    page = lesson_page(open_page, 'mathe/klammern-aufloesen')
    solve(page)
    assert re.fullmatch(r'(− )?\([+−]\d+\)( [+−] \([+−]\d+\))+', items(page)[0]['q'])


def test_leaving_and_the_hint_are_kept(open_page):
    page = lesson_page(open_page, 'mathe/zahlenmauer')
    while page.evaluate(f'{T}.step()') >= 0:
        press(page, page.evaluate(f'{T}.step()'))
    page.evaluate(NEXT)
    page.click('#hint')
    page.click('#new')
    log = items(page)
    assert log[0]['ev'][-1]['k'] == 'hint' and not log[0]['ok']
    assert page.evaluate('AhaLog.verdict(AhaLog.list()[0].items[0])') == 'left'


@each
def test_questions_inside_the_lesson_are_kept(open_page, lesson):
    page = open_page(f'lessons/{lesson}/index.html')
    page.evaluate('AhaLog.turn(true)')
    page.wait_for_function(f'{T}.state().audio', timeout=10000)
    beat, start, length, quiz = next(b for b in page.evaluate(f'{T}.beats()') if b[3])
    page.evaluate(f'{T}.seek({start + length - .5})')
    page.click('#play')
    page.wait_for_function(f"{T}.state().quiz === '{beat}'", timeout=5000)
    page.wait_for_selector('[data-q]')
    right = page.evaluate(f'{T}.quiz({quiz})')
    page.click(f'[data-q="{1 if right == 0 else 0}"]')
    page.click(f'[data-q="{right}"]')
    log = items(page)
    assert len(log) == 1 and log[0]['beat'] == beat and [e['ok'] for e in log[0]['ev']] == [False, True]
    sid = page.evaluate('AhaLog.list()[0].id')
    page.goto('about:blank')
    page.go_back()
    page.evaluate(f"location.hash = 'replay={sid}.0'")
    page.reload()
    assert page.evaluate(f'{T}.state().time') == pytest.approx(start, abs=.05)


@each
def test_the_same_task_opens_again(open_page, lesson):
    page = lesson_page(open_page, lesson)
    shown = {}
    for level in range(3):
        for _ in range(7):
            page.evaluate(f'{T}.task({level})')
            page.evaluate(NEXT)
            picture = page.evaluate(PICTURE)
            page.evaluate("document.getElementById('hint').click()")   # one event, so the task counts
            shown[len(shown)] = [picture, page.evaluate(f'{T}.answer()')]
    page.evaluate('AhaLog.save()')
    sid, tasks = page.evaluate('[AhaLog.list()[0].id, AhaLog.list()[0].items.map((x, i) => [i, x.ev.length]).filter(x => x[1]).map(x => x[0])]')
    assert len(tasks) == 21
    before = None
    for n, i in enumerate(tasks):
        page.evaluate(f"location.hash = 'replay={sid}.{i}'")
        page.reload()
        page.evaluate(NEXT)
        before = before or page.evaluate('JSON.stringify(AhaLog.list())')   # leaving the page has saved the last times
        assert page.is_visible('#p-practice') and page.get_attribute('#lv button >> nth=%d' % (n // 7), 'aria-pressed') == 'true'
        assert [page.evaluate(PICTURE), page.evaluate(f'{T}.answer()')] == shown[n], f'task {n}'
    assert page.is_hidden('#old .tries')
    solve(page, wrong_first=True)
    assert page.evaluate('JSON.stringify(AhaLog.list())') == before, 'solving together must not change the log'


def test_deleted_session_does_not_come_back(open_page):
    page = lesson_page(open_page, 'mathe/zahlenmauer')
    solve(page)
    sid = page.evaluate('AhaLog.list()[0].id')
    page.evaluate(f"AhaLog.remove('{sid}')")   # as if done on the parent page in another tab
    page.click('#new')
    assert page.evaluate('AhaLog.list().length') == 0
    page.evaluate(NEXT)
    solve(page)
    assert len(items(page)) == 1


def pick(t, v, ok=False, k='pick'):
    return {'t': t, 'k': k, 'v': v, 'ok': ok}


@pytest.mark.parametrize('ok,ev,verdict', [
    (True, [pick(8, 'a', True), pick(30, '12', True, 'type')], 'first'),
    (True, [pick(8, 'a', True), {'t': 12, 'k': 'hint'}, pick(30, '12', True, 'type')], 'hint'),
    (True, [pick(8, 'a'), pick(20, 'b', True), pick(40, '12', True, 'type')], 'fixed'),
    (True, [pick(8, 'a'), pick(12, 'b', True), pick(40, '12', True, 'type')], 'fixed'),             # one quick answer is no proof
    (True, [pick(1, 'a'), pick(4.8, 'b'), pick(10, 'c', True)], 'guess'),
    (True, [pick(8, 'a'), {'t': 9, 'k': 'early', 'v': 'b'}, {'t': 10, 'k': 'early', 'v': 'c'}, pick(12, 'b', True)], 'guess'),
    (False, [pick(9, '10', k='type'), pick(12, '11', k='type'), pick(16, '12', k='type')], 'guess'),
    (True, [pick(9, '10', k='type'), pick(10, '10', k='type'), pick(40, '12', True, 'type')], 'fixed'),   # same number twice
    (True, [pick(9, 'a'), pick(25, 'b'), {'t': 25, 'k': 'shown'}, pick(60, '12', True, 'type')], 'stuck'),
    (False, [pick(9, 'a'), pick(25, 'b', True), pick(60, '12', k='type')], 'stuck'),
    (False, [], 'left'),
])
def test_verdict(open_page, ok, ev, verdict):
    page = open_page('parent.html')
    assert page.evaluate('x => AhaLog.verdict(x)', {'ok': ok, 'ev': ev}) == verdict


def test_parent_page_needs_the_pin(open_page):
    page = lesson_page(open_page, 'mathe/zahlenmauer', on=False)
    page.goto(page.url.split('/lessons')[0] + '/parent.html')
    assert page.is_hidden('#view')
    unlock(page)
    page.wait_for_selector('#view:not([hidden])')
    assert page.evaluate('AhaLog.isOn()') and '2468' not in page.evaluate('JSON.stringify({...localStorage})')
    page.click('#close')
    assert page.is_hidden('#view') and not page.inner_text('#gateMsg')
    for n in range(5):
        unlock(page, '0000')
        page.wait_for_function(f"(localStorage.getItem('aha:log:wait') || '').startsWith('{n + 1}:')")
        assert page.is_hidden('#view')
    unlock(page)
    page.wait_for_function("document.getElementById('gateMsg').textContent.includes('saniye')")
    assert page.is_hidden('#view'), 'a pause after five wrong PINs'
    page.evaluate("localStorage.setItem('aha:log:wait', '0:0')")
    unlock(page)
    page.wait_for_selector('#view:not([hidden])')


@pytest.mark.parametrize('width', [360, 1280])
def test_parent_page_shows_opens_and_deletes(open_page, width):
    page = lesson_page(open_page, 'mathe/zahlenmauer')
    page.click('#lv button >> nth=2')
    page.evaluate(NEXT)
    expected = solve(page, wrong_first=True)
    page.set_viewport_size({'width': width, 'height': 800})
    page.goto(page.url.split('/lessons')[0] + '/parent.html')
    unlock(page)
    page.wait_for_selector('.ses')
    for _ in range(2):   # the open question stays open when the language changes
        if not page.locator('.item[open]').count():
            assert page.is_hidden('.tries')
            page.click('.item > summary')
        shown = page.locator('.tries .yes b, .tries .wrong b')
        assert shown.all_inner_texts() == [v for _k, v, _ok in expected]
        assert [c == 'yes' for c in page.eval_on_selector_all('.tries li.yes, .tries li.wrong', 'l => l.map(e => e.className)')] == [ok for *_, ok in expected]
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        text = page.inner_text('#view')
        assert 'undefined' not in text and 'NaN' not in text and 'Invalid' not in text
        page.click('#lang')
    with page.context.expect_page() as opened:
        page.click('.item a.btn >> nth=0')
    opened.value.wait_for_selector('#p-practice:not([hidden])')
    assert 'birlikte' in opened.value.inner_text('#msg')
    opened.value.close()
    page.once('dialog', lambda d: d.dismiss())
    page.click('[data-del]')
    assert page.locator('.ses').count() == 1
    page.once('dialog', lambda d: d.accept())
    page.click('[data-del]')
    assert page.locator('.ses').count() == 0 and page.evaluate('AhaLog.list().length') == 0
    page.click('#turn')
    assert not page.evaluate('AhaLog.isOn()')


def record(sid, start, *events):
    items = [{'kind': 'task', 'task': {}, 'level': n % 3, 'form': 'a', 'q': f'Question {n + 1}', 'open': start, 'end': start + 60000, 'sec': 60,
              'ok': bool(ev) and ev[-1]['ok'], 'ev': ev} for n, ev in enumerate(events)]
    return {'id': sid, 'lesson': 'mathe/zahlenmauer', 'start': start, 'end': start + 60000 * len(items), 'items': items}


@pytest.mark.parametrize('width', [360, 900, 1200, 1280])
def test_parent_page_opens_one_question_and_filters(open_page, width):
    page = open_page('parent.html', width)
    right, fixed = [pick(20, '7', True, 'type')], [pick(20, '6', k='type'), pick(50, '7', True, 'type')]
    for r in (record('new', 1790000000000, right, fixed, right), record('old', 1780000000000, right)):
        page.evaluate("r => localStorage.setItem('aha:log:s:' + r.id, JSON.stringify(r))", r)
    unlock(page)
    page.wait_for_selector('.item')
    assert page.locator('.item').count() == 3 and page.locator('.item[open]').count() == 0
    levels = '.item > summary > :nth-child(3)'
    assert page.locator(levels).all_inner_texts() == ['Kolay', 'Orta', 'Zor']
    page.click('#lang')
    assert page.locator(levels).all_inner_texts() == ['Leicht', 'Mittel', 'Schwer']
    page.click('#lang')
    for n in (0, 2):
        page.click(f'.item >> nth={n} >> summary')
        assert page.eval_on_selector_all('.item', 'l => l.map(e => e.open)') == [i == n for i in range(3)], 'only one question is open'
        box, head = (page.locator(f'.item >> nth={n} >> {s}').bounding_box() for s in ('.more', 'summary'))
        assert abs(box['y'] - head['y'] - head['height']) < 2, 'the details open right below the pressed line'
    page.click('#filter button >> nth=1')
    assert page.locator('.item .q').all_inner_texts() == ['Question 2']
    assert page.locator('.item .q').bounding_box()['width'] > 180, 'room for the question'
    if width == 360:
        assert page.locator('.ses:visible').count() == 1
        page.click('.ses[aria-current=true]')
    page.click('.ses[data-id=old]')
    assert page.locator('.item').count() == 1 and page.get_attribute('#filter button >> nth=0', 'aria-pressed') == 'true'
    page.click('#filter button >> nth=1')
    assert page.locator('.item').count() == 0 and page.inner_text('#one .mute >> nth=1')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


def test_typed_text_is_never_run_as_html(open_page):
    page = open_page('parent.html')
    html = page.evaluate("AhaLog.tries({ev: [{t: 1, k: 'type', v: '<img src=x onerror=alert(1)>', ok: false}]}, 'tr')")
    assert '<img' not in html and '&lt;img' in html


def test_parent_page_is_published():
    assert 'parent.html' in (ROOT / '.github/workflows/ci.yml').read_text()
    assert 'href="parent.html"' in (ROOT / 'index.html').read_text()
