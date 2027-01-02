from pathlib import Path
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge')
    t = browser.new_page()
    t.set_default_timeout(5000)
    errors = []
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.goto(Path('Cubeflow.html').resolve().as_uri(), timeout=90000)
    key = t.keyboard.press
    t.locator('[data-act="page:timer"]:visible').first.click()
    t.locator('[data-fold=puzzle]:visible').first.click()
    t.locator('[data-act="event:fto"]:visible').first.click()
    t.locator('#touchZone').focus()
    skip = t.locator('[data-t="skip"]')
    expect(skip).to_be_enabled()

    key('f')
    t.wait_for_function("document.body.classList.contains('focus-timer') && (!document.fullscreenEnabled || !!document.fullscreenElement)")
    key('f')
    t.wait_for_function("!document.body.classList.contains('focus-timer') && !document.fullscreenElement")

    notation = t.locator('#notation')
    first = notation.inner_text()
    key('ArrowRight')
    expect(skip).to_be_enabled()
    second = notation.inner_text()
    assert first != second
    key('ArrowLeft')
    expect(notation).to_have_text(first)
    key('ArrowRight')
    expect(notation).to_have_text(second)

    key('Space', delay=480)
    timer = t.locator('#timerApp')
    expect(timer).to_have_attribute('data-phase', 'running')
    key('l')
    expect(timer).to_have_attribute('data-phase', 'running')
    t.wait_for_timeout(150)
    key('Backspace')
    expect(timer).to_have_attribute('data-phase', 'idle')
    attempts = t.evaluate('Solves.rows(timerEvent)')
    assert len(attempts) == 1 and attempts[0]['penalty'] == -1, attempts
    assert attempts[0]['ms'] > 0 and attempts[0]['scramble'] == second
    expect(skip).to_be_enabled()
    t.wait_for_timeout(550)
    key('Backspace')
    assert t.evaluate('Solves.rows(timerEvent)') == attempts

    key('d')
    key('2')
    assert t.evaluate('Solves.rows(timerEvent)[0].penalty') == 2000
    key('2')
    key('e')
    field = t.locator('#manualValue')
    field.fill('123')
    field.press('Backspace')
    expect(field).to_have_value('12')
    key('Escape')
    key('l')
    expect(t.locator('dialog[open]')).to_have_count(0)
    for shortcut in ['p', 'u', 's']:
        key(shortcut)
        expect(t.locator('dialog[open]')).to_be_visible()
        key('Escape')
    t.locator('[data-act="settings"]:visible').first.click()
    for label, content in [('Shortcut keys', 'Backspace'), ('Dev log', t.evaluate("devLogEntries[0]?.title || 'No updates yet.'"))]:
        section = t.locator('dialog[open] details').filter(has=t.locator('summary', has_text=label)).first
        if section.get_attribute('open') is None:
            section.locator('summary').first.click()
        assert content in section.inner_text(), section.inner_text()
    for width in (1280, 540, 360, 320):
        t.set_viewport_size(dict(width=width,height=740))
        assert t.evaluate("""() => {
            const keys = [...document.querySelectorAll('.shortcut-guide kbd')];
            return keys.length && keys.every(k => k.clientWidth && k.scrollWidth <= k.clientWidth &&
                k.parentElement.scrollWidth <= k.parentElement.clientWidth);
        }"""), width
    assert not errors, errors
    browser.close()
    print('Timer shortcuts and Settings passed')
