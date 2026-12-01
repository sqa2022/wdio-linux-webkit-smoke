import assert from 'node:assert/strict'
import { readdirSync, readlinkSync, realpathSync } from 'node:fs'
import { remote } from 'webdriverio'

const target = process.argv[2]
const choices = {
    epiphany: ['webkitgtk:browserOptions', process.env.EPIPHANY_BINARY, ['--automation-mode']],
    cog: ['wpe:browserOptions', '/usr/bin/cog', ['--automation', `--platform=${process.env.COG_TEST_PLATFORM}`]]
}
const [key, binary, args] = choices[target]
const browser = await remote({
    hostname: '127.0.0.1',
    port: 4444,
    path: '/',
    logLevel: 'info',
    connectionRetryCount: 0,
    connectionRetryTimeout: 30000,
    capabilities: {
        'wdio:enforceWebDriverClassic': true,
        [key]: { binary, args }
    }
})

try {
    const executable = realpathSync(binary)
    const matches = readdirSync('/proc').filter((p) => /^[0-9]+$/.test(p)).filter((pid) => {
        try { return readlinkSync(`/proc/${pid}/exe`) === executable } catch { return false }
    })
    assert.ok(matches.length > 0, `No process runs ${executable}`)
    assert.ok(browser.capabilities.browserName)
    assert.doesNotMatch(browser.capabilities.browserName, /minibrowser/i)
    console.log('WebDriver capabilities', JSON.stringify(browser.capabilities))
    console.log(`Browser executable: ${executable}. Process IDs: ${matches.join(', ')}`)

    await browser.url('data:text/html,<title>Linux WebKit</title>')
    assert.equal(await browser.getTitle(), 'Linux WebKit')
    console.log('PASS: the documentation example returned Linux WebKit')

    const html = '<title>Linux WebKit test</title><button id="action" onclick="document.querySelector(\'output\').textContent = \'clicked\'">Run</button><output>ready</output>'
    await browser.url(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)
    assert.equal(await browser.getTitle(), 'Linux WebKit test')
    const result = await browser.$('output')
    assert.equal(await result.getText(), 'ready')
    await (await browser.$('#action')).click()
    assert.equal(await result.getText(), 'clicked')
    console.log('PASS: navigation, title, DOM lookup, click, and changed page text')
} catch (error) {
    console.error('Browser interaction failed:', error)
    throw error
} finally {
    try {
        await browser.deleteSession()
        console.log('PASS: the driver deleted the session')
    } catch (error) {
        // Some versions of Epiphany exit when the driver closes its last window.
        if (target !== 'epiphany' || error.name !== 'no such window') throw error
        const status = await (await fetch('http://127.0.0.1:4444/status')).json()
        const oldSession = await (await fetch(`http://127.0.0.1:4444/session/${browser.sessionId}/title`)).json()
        console.log('DELETE returned no such window; checking session termination:', status, oldSession)
        assert.equal(status.value.ready, true)
        assert.equal(oldSession.value.error, 'invalid session id')
    }
}
