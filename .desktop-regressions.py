from pathlib import Path
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    b = p.chromium.launch(channel='msedge')
    t = b.new_page()
    t.set_default_timeout(12000)
    errors = []
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.goto(Path('Cubeflow.html').resolve().as_uri(), timeout=90000)
    ev, click, key = t.evaluate, t.click, t.keyboard.press
    ev("navigate('timer')")
    t.wait_for_selector('[data-t=skip]:enabled')
    t.focus('#touchZone')
    key('i')
    key('f')
    t.wait_for_function('!!document.fullscreenElement')
    key('Space')
    timer = t.locator('#timerApp')
    expect(timer).to_have_attribute('data-phase', 'inspection')
    key('f')
    t.wait_for_function('!document.fullscreenElement')
    t.wait_for_timeout(300)
    expect(timer).to_have_attribute('data-phase', 'inspection')
    key('Escape')
    expect(timer).to_have_attribute('data-phase', 'idle')
    key('i')
    print('Inspection survived fullscreen toggle')
    ev("navigate('battle')")
    click('#battle-setup .primary')
    t.wait_for_selector('.bot-model svg')
    for mode in ['ranked','sim','relay','ghost']:
        if mode != 'ranked':
            ev("navigate('battle')")
            click('#battle-setup .primary')
        t.wait_for_selector('#battle-badge')
        ev("navigate('competition','"+mode+"')")
        click('.comp-back')
        assert not ev('Battle.opponent() || Competition.inProgress()')
        assert t.locator('#battle-badge,.bot-window').count() == 0
    print('Free practice clears casual battle in all modes')
    ev("navigate('competition','ranked')")
    click('#comp-start')
    t.wait_for_selector('.bot-model svg')
    t.focus('#touchZone')
    key('Space', delay=500)
    t.wait_for_timeout(200)
    key('Space')
    badge=t.locator('#battle-badge')
    expect(badge).to_contain_text('Win')
    key('d')
    expect(badge).to_contain_text('Loss')
    key('d')
    expect(badge).to_contain_text('Win')
    record="JSON.parse(localStorage.getItem('cubeflow.competition.v1.ranked.3')).rows"
    original=ev(record)
    assert len(original)==1
    key('Control+z')
    expect(badge).to_contain_text('1/5')
    assert not ev(record)
    click('[data-sv=undo]')
    expect(badge).to_contain_text('2/5')
    assert ev(record)==original
    key('Control+z')
    click('[data-sv=done]')
    click('#battle-badge')
    assert '0 / 5' in t.inner_text('#battle-page') and '1000' in t.inner_text('#battle-page')
    t.reload(timeout=90000)
    ev("navigate('competition','ranked')")
    assert '0 / 5' in t.inner_text('#battle-page') and not ev(record)
    print('Ranked penalty, deletion, undo, rating and reload passed')
    ev("navigate('library')")
    click('[data-act="tab:OLL"]')
    def results(q):
        t.fill('#search',q)
        return ev('filtered().map(c=>c.name)')
    wide=results("r U r'")
    regular=results("R U R'")
    assert wide and regular and wide!=regular
    assert 'OLL 3' not in wide and 'OLL 3' in regular, (wide,regular)
    assert results("Rw U Rw'")==wide
    assert results('oll 3')==results('OLL 3')
    assert not errors, errors
    assert ev('devLogEntries.length')==0
    print('Algorithm search passed')
    b.close()
