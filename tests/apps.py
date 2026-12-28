"""Verify the published Apps route, standalone packages, and downloader navigation."""
import os, sys, zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent.parent
site=sys.argv[1].rstrip('/')+'/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH'))
    page=browser.new_page(accept_downloads=True,service_workers='block')
    page.set_default_timeout(7500)
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.goto(site)
    page.click('header a[href="#apps"]')
    assert page.is_visible('#info.dk-apps') and page.title()=='DoneKwik apps · DoneKwik'
    page.evaluate('document.fonts.ready.then(()=>true)')
    if os.environ.get('DK_TEST_SCREENSHOTS'):
        page.screenshot(path='../apps-desktop.png')
    def verify_bundles():
        for i,(folder,label) in enumerate([('desktop','Desktop'),('companion','Browser-Companion')]):
            with page.expect_download() as event:
                page.locator('.dk-app button').nth(i).click()
            file=event.value
            assert file.suggested_filename=='DoneKwik-v1.0.0-'+label+'.zip'
            with zipfile.ZipFile(file.path()) as z:
                names=sorted(p.name for p in (root/folder).iterdir() if p.is_file())
                assert z.testzip() is None and sorted(z.namelist())==names and 'links.json' not in names
                assert all(z.read(n)==(root/folder/n).read_bytes() for n in names)
            print('Verified',label,flush=True)
    verify_bundles()
    for el in page.locator('.dk-app summary').all():
        el.click()
    assert page.locator('.dk-app details[open]').count()==2
    page.click('#theme')
    for width in [320,360,390,412,470,520,750,768,820,821,870,871,971,981,1024,1200,1440]:
        page.set_viewport_size({'width':width,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        assert page.evaluate('document.getElementById("nav").scrollWidth<=document.getElementById("nav").clientWidth+1'), width
        if width==390 and os.environ.get('DK_TEST_SCREENSHOTS'):
            page.screenshot(path='../apps-mobile.png')
    print('Verified layout at 17 widths',flush=True)
    page.click('.dk-web a')
    assert page.is_visible('#universal') and page.title()=='Universal downloader · DoneKwik'
    page.click('#dtabs [data-mode="video"]')
    assert page.title()=='Video downloader · DoneKwik'
    for info in ['news','faq']:
        page.click('footer a[href="#'+info+'"]')
        assert not page.locator('#info.dk-apps').count()
        page.click('.dk-shortcuts a[href="#apps"]')
        assert page.locator('.dk-app').count()==2
    page.reload()
    assert page.is_visible('#info.dk-apps')
    page.context.set_offline(True)
    verify_bundles()
    assert not errors,errors
    print('PASS · titles, setup help, FAQ, news, deep link and offline ZIP generation')
    browser.close()
