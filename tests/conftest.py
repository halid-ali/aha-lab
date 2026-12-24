import functools, http.server, threading
from pathlib import Path
import pytest
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
LESSONS = sorted(p.parent.relative_to(ROOT / 'lessons').as_posix() for p in (ROOT / 'lessons').glob('*/*/lesson.js'))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@pytest.fixture(scope='session')
def base():
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f'http://127.0.0.1:{server.server_port}'
    server.shutdown()


@pytest.fixture(scope='session')
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        yield b
        b.close()


@pytest.fixture
def open_page(browser, base):
    """Opens a page and fails the test when the page reports any error."""
    pages, errors = [], []

    def _open(path, width=720, height=820):
        page = browser.new_page(viewport={'width': width, 'height': height})
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(f'{base}/{path}')
        page.wait_for_load_state('load')
        pages.append(page)
        return page

    yield _open
    for page in pages:
        page.close()
    assert not errors, errors[:5]
