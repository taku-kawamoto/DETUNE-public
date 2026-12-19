"""Check presentation changes without modifying demo state or translating user content."""
from playwright.sync_api import sync_playwright
import os, shutil, re

base = 'http://127.0.0.1:' + os.getenv('PORT', '3141')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for width in (320, 1280):
        page = browser.new_page(viewport={'width': width, 'height': 800})
        page.set_default_timeout(4000)
        loc = page.locator
        requests, errors = [], []
        page.on('request', lambda r: requests.append(r.url))
        page.on('pageerror', lambda e: errors.append(str(e)))

        def language(lang):
            n = len(requests)
            loc('[data-language='+lang+']').press('Enter')
            assert len(requests) == n
            assert loc('html').get_attribute('lang') == lang
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert not errors, errors

        page.goto(base)
        loc('h1').wait_for()
        assert loc('h1').inner_text() == '情報の価値を、投稿ごとに交換できるSNS'
        language('en')
        assert loc('h1').inner_text() == 'A social network for exchanging the value of information, one post at a time.'
        loc('[data-op=simulate]').click()
        draft = loc('form[data-form=post] textarea').first
        draft.fill('売り手')
        loc('[name=kind]').first.select_option('体験')
        loc('.cases summary').click()
        language('ja')
        language('en')
        assert draft.input_value() == '売り手' and loc('.cases').evaluate('el=>el.open')
        assert loc('[name=kind]').first.input_value() == '体験'
        loc('form[data-form=post] button').first.click()
        page.get_by_text('売り手',exact=True).first.wait_for()
        assert 'Free · Experience' in loc('article').first.inner_text()
        for name, title in [('cafe','Compare café tips'),('buyer','Buyer counteroffer'),
                            ('seller','Seller review'),('ports','Swap via Ports')]:
            page.goto(base+'/check/'+name)
            page.get_by_text(title,exact=True).first.wait_for()
            assert not re.search('[ぁ-龥]',loc('main').inner_text())
            language('ja')
            language('en')
            if name == 'cafe':
                box = loc('input[name=consent]').first
                box.check()
                language('ja')
                language('en')
                assert box.is_checked()
                loc('[data-form=decline] button').click()
                page.get_by_text('Closed without payment.').wait_for()
                continue
            if name == 'buyer':
                loc('[value=intent]').uncheck()
                loc('[name=price]').fill('90')
                language('ja')
                language('en')
                assert loc('[name=price]').input_value() == '90'
                assert not loc('[value=intent]').is_checked()
            if name == 'ports':
                loc('form[data-form=counter] button').click()
                page.get_by_text('These are the current terms.',exact=False).wait_for()
                loc('[name=receive]').fill('青 (Blue)')
            if name != 'seller':
                loc('form[data-form=counter] button').click()
                loc('.go[data-op=tab]').click()
            loc('.as-seller').wait_for()
            assert ('青 (Blue)' if name == 'ports' else '120 → 90 TEST') in loc('.deal .story').inner_text()
            loc('[data-op=approve]').click()
            loc('.go[data-op=tab]').click()
            loc('[data-op=buy]').wait_for()
            language('ja')
            language('en')
            loc('[data-op=buy]').click()
            page.get_by_text('Simulation complete',exact=True).wait_for()
        assert not errors, errors
        print(f'PASS {width}px JA/EN welcome, language persistence, no requests on toggle, draft, consent, user text, four direct flows in English')
        page.close()
    browser.close()
