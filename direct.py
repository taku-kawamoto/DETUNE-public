"""Fresh direct entries, with unrelated practice in the same browser."""
import os, shutil
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:' + os.getenv('PORT','3141')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_context(viewport={'width':320,'height':720}).new_page()
    page.set_default_timeout(4000)
    page.goto(base)
    page.locator('[data-op=simulate]').click()
    page.locator('.cases summary').click()
    page.locator('[data-op=case][data-id="1"]').click()
    page.locator('[data-form=ask] input').check()
    page.locator('[data-form=ask] button').click()
    page.locator('[data-form=decline]').wait_for()
    other = page.context.new_page()
    other.set_default_timeout(4000)
    writes = []
    other.on('request',lambda r: writes.append(r.url) if r.method!='GET' else None)
    loc = other.locator
    for width in (320,1280):
        other.set_viewport_size({'width':width,'height':800})
        for name, hint in [('cafe','2人の回答'),('buyer','Intent を外し'),('seller','買い手から売り手'),('ports','Yui に渡す')]:
            writes.clear()
            other.goto(base+'/check/'+name)
            other.get_by_text(hint).first.wait_for()
            other.reload()
            other.get_by_text(hint).first.wait_for()
            assert not writes and other.evaluate('scrollY===0 && document.documentElement.scrollWidth<=innerWidth')
            if name=='cafe':
                assert loc('form[data-form=reward]').count()==2
                assert not loc('[name=consent]').first.is_checked()
                loc('form[data-form=decline] button').press('Enter')
                other.get_by_text('支払いなしで終了しました。').wait_for()
            elif name=='seller':
                assert 'いまは売り手' in loc('.as-seller').inner_text()
                assert '120 → 90 TEST' in loc('.deal .story').inner_text()
                loc('[data-op=approve]').press('Enter')
                loc('.go[data-op=tab]').click()
                loc('[data-op=buy]').press('Enter')
                other.get_by_text('模擬取引完了',exact=True).wait_for()
            else:
                assert 'いまは買い手' in loc('.as-buyer').inner_text()
                if name=='buyer':
                    loc('[value=intent]').uncheck()
                    loc('[name=price]').fill('90')
                else:
                    loc('[name=receive]').fill('架空本「青」1冊')
                loc('form[data-form=counter] button').press('Enter')
                loc('.go[data-op=tab]').click()
                loc('.as-seller').wait_for()
                assert ('90 TEST' if name=='buyer' else '青') in loc('.deal .story').inner_text()
            assert writes and all(url==base+'/sample/'+name for url in writes)
            writes.clear()
            other.reload()
            other.get_by_text(hint).first.wait_for()
            assert not writes
    page.locator('[data-form=decline] button').click()
    page.get_by_text('支払いなしで終了しました。').wait_for()
    print('PASS direct links x4 at 320/1280, GET only on entry/reload, explicit actions, original practice intact')
    browser.close()
