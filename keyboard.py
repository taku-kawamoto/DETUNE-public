"""Keyboard-only journey through the same synthetic entry point on two layouts."""
import os
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for width, height in [(1280, 820), (320, 640)]:
        p = browser.new_page(viewport=dict(width=width, height=height), locale='ja-JP')
        p.set_default_timeout(4000)
        p.goto('http://127.0.0.1:' + os.getenv('PORT','3141'))

        def choose(label):
            target = p.get_by_role('button',name=label,exact=True).first
            if label in ('3つのケースを試す','＋ オファーを作成'):
                target=p.get_by_text(label,exact=True).first
            target.wait_for()
            for _ in range(35):
                if target.evaluate('(el)=>el===document.activeElement'):
                    assert target.evaluate('(el)=>el.matches(":focus-visible")')
                    p.keyboard.press('Enter')
                    return
                p.keyboard.press('Tab')
            raise AssertionError(label)

        def role(name, status):
            band = p.locator('.role-band')
            band.get_by_text(status, exact=True).wait_for()
            assert 'いまは' + name in band.inner_text()
            assert p.locator('.deal .go:visible').count() == (0 if status=='模擬取引完了' else 1)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            return band.evaluate('(e)=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]')

        choose('模擬確認で始める　→')
        choose('3つのケースを試す')
        def reach(target):
            target.wait_for()
            for _ in range(40):
                if target.evaluate('(el)=>el===document.activeElement'):
                    return
                p.keyboard.press('Tab')
            raise AssertionError(str(target))

        def toggle(selector):
            control=p.locator(selector)
            reach(control)
            p.keyboard.press('Space')

        choose('1 · カフェを依頼')
        toggle('form[data-form=ask] [name=consent]')
        choose('依頼して回答を見る')
        choose('選ばずに終了（0 TEST）')
        p.get_by_text('支払いなしで終了しました。').wait_for()
        assert '1000 TEST' in p.locator('#request').inner_text()
        choose('次は無料投稿から販売を試す')
        choose('無料フィードに共有')
        choose('＋ オファーを作成')
        toggle('[name=keys][value=text]')
        toggle('[name=keys][value=intent]')
        toggle('form[data-form=offer] [name=consent]')
        choose('オファーを出品')
        role('売り手','出品中')
        choose('買い手に切り替えて条件を見る')
        p.get_by_text('いまは買い手',exact=True).wait_for()
        role('買い手','出品中')
        toggle('[name=keys][value=intent]')
        reach(p.locator('input[name=price]'))
        p.keyboard.press('Control+a')
        p.keyboard.type('85')
        choose('売り手に対案を送る')
        role('買い手','対案あり')
        message=p.locator('.deal .story').inner_text()
        assert '120 → 85 TEST' in message and 'Intentを対象から外す' in message
        choose('売り手に切り替えて提案を見る')
        p.get_by_text('いまは売り手',exact=True).wait_for()
        assert p.locator('.deal .story').inner_text()==message
        choose('第2版を 85 TEST で承認')
        role('売り手','承認済み')
        choose('買い手に切り替えて最終確認へ')
        p.get_by_text('いまは買い手',exact=True).wait_for()
        choose('85 TEST で購入して受け取る')
        role('買い手','模擬取引完了')
        assert '85 TEST を支払い' in p.locator('.deal .story').inner_text()
        choose('次は Ports で交換を試す')

        choose('オファー · 工芸書を交換します')
        colors = role('買い手', '出品中')
        choose('売り手に対案を送る')
        p.get_by_text('現在と同じ交換条件です。', exact=False).wait_for()
        field=p.get_by_label('代わりに提供するもの')
        assert field.evaluate('(e)=>e===document.activeElement && e.getAttribute("aria-invalid")==="true" && e.getAttribute("aria-describedby")==="counter-error"')
        assert '第1版' in p.locator('.role-band').inner_text()
        p.evaluate('window.scrollTo(0,0)')
        p.screenshot(path=f'evidence/ports-error-{width}.png', full_page=True)
        p.keyboard.insert_text('架空本「青」1冊')
        assert not p.locator('#counter-error').inner_text()
        choose('売り手に対案を送る')
        role('買い手','対案あり')
        delta=p.locator('.deal .story').inner_text()
        assert '色の図鑑' in delta and '青' in delta
        choose('売り手に切り替えて提案を見る')
        p.get_by_text('いまは売り手',exact=True).wait_for()
        assert role('売り手','対案あり')==colors[::-1]
        p.screenshot(path=f'evidence/ports-seller-{width}.png', full_page=True)
        choose('第2版の交換条件を承認')
        role('売り手','承認済み')
        choose('買い手に切り替えて最終確認へ')
        p.get_by_text('いまは買い手',exact=True).wait_for()
        role('買い手','承認済み')
        choose('第2版に同意して模擬交換')
        role('買い手','模擬取引完了')
        print(f'PASS keyboard {width}x{height}: fresh entry, 0 TEST decline, 120 to 85 TEST and Intent removed, sale completed, Ports, unchanged inline correction and focus, inverted role text, one primary action, approved revision, final consent')
        p.close()
    browser.close()
