// Opt-in integration check. Uses only the local Vite origin and an isolated Chrome profile.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'
const server = await createServer({ server: { host: '127.0.0.1', port: 5173, strictPort: false } })
let browser
try {
  await server.listen()
  const origin = server.resolvedUrls.local[0]
  browser = await chromium.launch({ channel: 'chrome' })
  for (const [width, height, touch] of [
    [1280, 720, false],
    [1440, 900, false],
    [844, 390, true],
    [390, 844, true],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: touch ? 2 : 1,
    })
    try {
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', (err) => errors.push(err.message))
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text())
      })
      await page.goto(origin, { waitUntil: 'load' })
      const scene = page.locator('canvas')
      const phase = async (name) => page.locator('canvas[aria-label*="' + name + '"]').waitFor({ timeout: 3500 })
      await phase('menu')
      const rect = await scene.boundingBox()
      assert.ok(
        rect &&
          rect.x >= -0.1 &&
          rect.y >= -0.1 &&
          rect.x + rect.width <= width + 0.1 &&
          rect.y + rect.height <= height + 0.1,
      )
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.documentElement.scrollHeight <= innerHeight,
        ),
      )
      const point = (x, y) =>
        width < height
          ? [rect.x + rect.width * (1 - y / 720), rect.y + (rect.height * x) / 1280]
          : [rect.x + (rect.width * x) / 1280, rect.y + (rect.height * y) / 720]
      if (touch) await page.touchscreen.tap(...point(300, 363))
      else await page.keyboard.press('Enter')
      await phase('play')
      if (touch) {
        await page.touchscreen.tap(...point(1140, 496))
        await phase('play')
        await page.touchscreen.tap(...point(681, 666))
        await phase('FREEZE')
        await page.touchscreen.tap(...point(1230, 35))
      } else {
        await page.mouse.click(...point(832, 251))
        await phase('play')
        await page.waitForFunction(
          () => Number(document.querySelector('canvas').getAttribute('aria-label').split(' / ').at(-1)) >= 3,
        )
        await page.keyboard.press('Digit2')
        await phase('TURNCOAT')
        await page.keyboard.press('p')
      }
      await phase('pause')
      if (touch) {
        await page.touchscreen.tap(...point(420, 470))
        await phase('menu')
        await page.touchscreen.tap(...point(310, 330))
      } else await page.keyboard.press('Escape')
      await phase('play')
      assert.deepEqual(errors, [])
      console.log(width + '×' + height + ' passed')
    } finally {
      await context.close()
    }
  }
} finally {
  await browser?.close()
  await server.close()
}
