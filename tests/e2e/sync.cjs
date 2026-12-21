const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

async function test() {
  // Headless Chromium cannot answer Chrome's native permission prompt.
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'pv-test-'))
  fs.cpSync(path.resolve(process.argv.includes('--dev') ? '.output/chrome-mv3-dev' : '.output/chrome-mv3'), dir, { recursive: true })
  const manifest = path.join(dir, 'manifest.json')
  const config = JSON.parse(fs.readFileSync(manifest, 'utf8'))
  config.host_permissions = [...(config.host_permissions ?? []), 'http://127.0.0.1/*', 'http://pv.test/*']
  fs.writeFileSync(manifest, JSON.stringify(config))
  const fixture = fs.readFileSync('public/demo.html', 'utf8')
    .replace('<script src="/mirror.js"></script>', '<input type="password" id="secret"><button type="submit" id="submit">Submit</button>')
  const server = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'text/html')
    if (req.url === '/panels') {
      res.end(`<!doctype html>
        <style>body { margin: 0 } @media (min-width: 768px) { main { height: 100vh; overflow: auto } }</style>
        <main>
          <input placeholder="Search"><input placeholder="City">
          <details><summary>First</summary>Content</details>
          <details><summary>Second</summary>Content</details>
          <div style="height:120px;overflow:auto"><div style="height:720px"></div></div>
          <form>
            <input type="email" autocomplete="username">
            <input type="password" autocomplete="current-password">
            <button type="button" aria-label="Show password" onclick="
              const input = this.previousElementSibling
              input.type = input.type === 'password' ? 'text' : 'password'
              this.ariaLabel = input.type === 'password' ? 'Show password' : 'Hide password'
            ">Eye</button>
          </form>
          <div style="height:300vh"></div>
        </main>`)
      return
    }
    res.end(fixture)
  })
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true,
    args: ['--host-resolver-rules=MAP pv.test 127.0.0.1', '--disable-extensions-except=' + dir, '--load-extension=' + dir],
  })
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker')
    const base = new URL(worker.url()).host
    const workspace = 'chrome-extension://' + base + '/workspace.html'
    const page = await context.newPage()
    page.setDefaultTimeout(4000)
    page.on('pageerror', e => console.log(e.message))
    page.on('console', msg => { if (msg.type() === 'error') console.log(msg.text()) })
    await page.goto(workspace)
    for (const mode of ['demo', 'localhost']) {
      console.log(mode)
      if (mode === 'localhost') {
        await page.goto(workspace + '?test#url=' + encodeURIComponent('http://127.0.0.1:' + server.address().port))
        await page.locator('nav button').click()
      }
      await page.getByText('4/4 terhubung').waitFor().catch(async e => {
        console.log(await page.locator('body').innerText())
        throw e
      })
      const frames = page.mainFrame().childFrames()
      assert.equal(frames.length, 4)
      const [a, b, c, d] = frames
      await b.fill('#query', 'Halo 🌏')
      await d.waitForFunction(() => document.querySelector('#query').value === 'Halo 🌏')
      // Chromium positions cross-process iframe mouse coordinates before CSS scaling.
      if (mode === 'demo') await d.click('summary')
      else await d.press('summary', 'Enter')
      for (const frame of frames) await frame.waitForSelector('details[open]')
      await a.evaluate(() => window.scrollTo(0, 100000))
      for (const frame of frames) await frame.waitForFunction(() => scrollY > 0 && Math.abs(scrollY + innerHeight - document.documentElement.scrollHeight) < 2)
      await page.getByLabel('Isian teks').uncheck()
      await b.fill('#query', 'lokal')
      await page.waitForTimeout(120)
      assert.equal(await d.inputValue('#query'), 'Halo 🌏')
      await page.getByLabel('Isian teks').check()
      await page.locator('section label input').first().uncheck()
      await c.fill('textarea', 'uji')
      await b.waitForFunction(() => document.querySelector('textarea').value === 'uji')
      assert.equal(await a.inputValue('textarea'), '')
      await page.locator('nav button').click()
      await c.fill('textarea', 'jeda')
      await page.waitForTimeout(150)
      assert.equal(await b.inputValue('textarea'), 'uji')
      if (mode === 'localhost') {
        await page.locator('nav button').click()
        await b.fill('#secret', 'secret')
        await page.waitForTimeout(150)
        assert.equal(await c.inputValue('#secret'), '')
      }

      console.log('ok')
    }
    // Change URL in the same workspace, including a non-secure HTTP origin.
    await page.locator('section label input').first().check()
    await page.getByLabel('URL situs').fill('http://pv.test:' + server.address().port + '/panels')
    await page.getByText('Pratinjau', { exact: true }).click()
    await page.locator('nav button').click()
    await page.getByText('4/4 terhubung').waitFor()
    const frames = page.mainFrame().childFrames()
    const mobile = await page.locator('iframe[title=Ponsel]').elementHandle().then(el => el.contentFrame())
    const desktop = await page.locator('iframe[title=Desktop]').elementHandle().then(el => el.contentFrame())
    // Use screen coordinates because these cross-origin frames are CSS-scaled.
    async function pointAt(name, frame, selector) {
      const iframe = page.locator('iframe[title="' + name + '"]')
      await iframe.scrollIntoViewIfNeeded()
      const box = await iframe.boundingBox()
      const point = await frame.locator(selector).evaluate(el => {
        const rect = el.getBoundingClientRect()
        return [(rect.left + rect.width / 2) / innerWidth, (rect.top + rect.height / 2) / innerHeight]
      })
      return [box.x + point[0] * box.width, box.y + point[1] * box.height]
    }
    await page.mouse.click(...await pointAt('Desktop', desktop, '[placeholder=City]'))
    await page.keyboard.type('Bandung')
    await page.mouse.click(...await pointAt('Ponsel', mobile, 'details:nth-of-type(2) summary'))
    for (const frame of frames) {
      await frame.waitForFunction(() => document.querySelector('[placeholder=City]').value === 'Bandung')
      assert.equal(await frame.inputValue('[placeholder=Search]'), '')
      await frame.waitForSelector('details:nth-of-type(2)[open]')
      assert.equal(await frame.locator('details[open]').count(), 1)
    }
    await desktop.evaluate(() => document.querySelector('main > div').scrollTop = 300)
    for (const frame of frames) await frame.waitForFunction(() => document.querySelector('main > div').scrollTop === 300)
    await page.mouse.move(...await pointAt('Desktop', desktop, 'main'))
    await page.mouse.wheel(0, 340)
    await desktop.waitForFunction(() => document.querySelector('main').scrollTop > 0)
    await mobile.waitForFunction(() => scrollY > 0)
    await desktop.evaluate(() => document.querySelector('main').scrollTop = 100000)
    await mobile.waitForFunction(() => scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 1)
    await mobile.evaluate(() => scrollTo(0, 0))
    await desktop.waitForFunction(() => document.querySelector('main').scrollTop === 0)
    await mobile.fill('input[type=email]', 'test@example.test')
    await desktop.press('button[aria-label="Show password"]', 'Enter')
    for (const frame of frames) {
      await frame.waitForFunction(() => document.querySelector('input[type=email]').value === 'test@example.test')
      await frame.waitForSelector('button[aria-label="Hide password"]')
    }
    await desktop.fill('input[autocomplete=current-password]', 'local-only')
    await mobile.press('button[aria-label="Hide password"]', 'Enter')
    await desktop.waitForSelector('input[type=password]')
    await mobile.press('button[aria-label="Show password"]', 'Enter')
    await page.waitForTimeout(150)
    assert.equal(await mobile.inputValue('input[autocomplete=current-password]'), '')
    assert.equal(await desktop.locator('input[type=password]').count(), 1)
    console.log('HTTP, panel scroll, responsive scroll, login controls and password isolation ok')
  } finally {
    server.close()
    await context.close()
    fs.rmSync(dir, { recursive: true })
  }
}
test().catch(e => { console.error(e); process.exitCode = 1 })
