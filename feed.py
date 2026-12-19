"""Mobile and keyboard checks for the ordinary feed and its existing deal entry."""
import os, shutil
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:' + os.getenv('PORT', '3141')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for width in [320, 390, 1280]:
        page = browser.new_page(viewport={'width': width, 'height': 844}, has_touch=True)
        page.set_default_timeout(6000)
        loc = page.locator
        def fit():
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        def jump(key):
            button = loc('.dock [data-id='+key+']')
            assert button.bounding_box()['height'] >= 44
            if width == 390:
                button.tap()
            else:
                button.press('Enter')
        page.goto(base)
        loc('[data-op=simulate]').wait_for()
        fit()
        if width == 390:
            page.screenshot(path='evidence/glass-welcome.png')
        loc('[data-op=simulate]').tap()
        jump('write')
        assert page.evaluate('document.activeElement.name==="text"')
        loc('.composer textarea').fill('静かな場所で読書したい。')
        loc('.composer form[data-form=post] button').tap()
        loc('.entry time').wait_for()
        assert loc('.linked-offer').count() == 0
        fit()
        loc('.entry [data-op=share]').first.press('Enter')
        page.get_by_text('＋ オファーを作成', exact=True).press('Enter')
        form = loc('form[data-form=offer]')
        form.locator('[name=preview]').fill('読書席の体験')
        form.locator('[value=text]').check()
        form.locator('[name=consent]').check()
        form.locator('button').press('Enter')
        loc('.as-seller').wait_for()
        jump('mine')
        loc('.linked-offer').wait_for()
        assert loc('.linked-offer').count()==1 and '120 TEST' in loc('.linked-offer').inner_text()
        fit()
        if width == 390:
            page.screenshot(path='evidence/glass-feed.png')
        loc('.linked-offer').press('Enter')
        loc('.as-seller').wait_for()
        fit()
        jump('ports')
        loc('h2').wait_for()
        jump('profile')
        loc('form[data-form=profile]').wait_for()
        jump('offers')
        loc('.as-seller').wait_for()
        fit()
        assert page.evaluate("performance.getEntriesByType('resource').filter(r=>r.name.endsWith('/meadow.webp')).length===1")
        print(f'PASS {width}px dock, private compose, one linked offer, trade, Ports, profile, no overflow, one WebP')
        page.close()
    browser.close()
