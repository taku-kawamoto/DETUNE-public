"""Check the static build served from the loopback URL in the README."""
from playwright.sync_api import sync_playwright
import shutil

base = 'http://127.0.0.1:3183/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':390, 'height':844})
    page.set_default_timeout(5000)
    calls = []
    page.on('request', lambda r: calls.append((r.method, r.url)))
    page.goto(base)
    page.locator('[data-op=simulate]').click()
    page.locator('.composer textarea').fill('fixture-829')
    page.locator('.composer form[data-form=post] button').click()
    page.locator('.entry > p',has_text='fixture-829').wait_for()
    assert not page.context.cookies()
    assert not page.evaluate('Object.keys(localStorage).length+Object.keys(sessionStorage).length')
    assert all(m=='GET' and u in [base+x for x in ['','app.js','app.css','meadow.webp']] for m,u in calls)
    page.reload()
    page.locator('[data-op=simulate]').click()
    page.locator('.composer').wait_for()
    assert 'fixture-829' not in page.locator('main').inner_text()
    print('PASS static disposal, no API calls, no app cookies or saved posts')
    browser.close()
