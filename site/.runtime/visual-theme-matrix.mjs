import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const require = createRequire('C:/ws/repos/own/public/oriz-site/site/package.json')
const { chromium } = require('playwright')
const browser = await chromium.launch()
const results = []
try {
  for (const slug of ['color', 'diagram', 'qr', 'images']) {
    for (const choice of [null, 'invalid', 'blocked', 'light', 'dark', 'system']) {
      const context = await browser.newContext({ colorScheme: 'dark', serviceWorkers: 'block' })
      await context.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort())
      await context.addInitScript(choice => {
        const get = Storage.prototype.getItem
        const set = Storage.prototype.setItem
        const remove = Storage.prototype.removeItem
        window.themeWrites = 0
        if (choice && choice !== 'blocked') set.call(localStorage, 'theme', choice)
        else remove.call(localStorage, 'theme')
        Storage.prototype.getItem = function (key) {
          if (choice === 'blocked' && key === 'theme') throw new Error('isolated unavailable storage fixture')
          return get.call(this, key)
        }
        Storage.prototype.setItem = function (key, value) { if (key === 'theme') window.themeWrites++; return set.call(this, key, value) }
        Storage.prototype.removeItem = function (key) { if (key === 'theme') window.themeWrites++; return remove.call(this, key) }
      }, choice)
      const page = await context.newPage()
      await page.goto(`http://127.0.0.1:45134/apps/${slug}/`)
      await page.waitForFunction(() => document.querySelector('summary[aria-label="Theme"]'))
      const state = () => page.evaluate(() => ({ dark: document.documentElement.classList.contains('dark'), writes: window.themeWrites, scheme: document.documentElement.style.colorScheme }))
      const first = await state()
      const expected = choice === 'dark' || choice === 'system'
      if (first.dark !== expected || first.writes !== 0) throw new Error(`${slug}/${choice}: ${JSON.stringify(first)}`)
      await page.emulateMedia({ colorScheme: 'light' })
      await page.waitForFunction(expected => document.documentElement.classList.contains('dark') === expected, choice === 'dark')
      const changed = await state()
      results.push({ slug, choice, first, osLight: changed })
      await context.close()
    }
    const context = await browser.newContext({ colorScheme: 'dark', serviceWorkers: 'block' })
    await context.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort())
    const page = await context.newPage()
    await page.goto(`http://127.0.0.1:45134/apps/${slug}/`)
    for (const choice of ['light', 'dark', 'system']) {
      await page.locator('summary[aria-label="Theme"]').click()
      await page.getByRole('button', { name: choice[0].toUpperCase() + choice.slice(1), exact: true }).click()
      await page.getByRole('status').filter({ hasText: 'Theme preference saved.' }).waitFor()
      await page.reload()
      const saved = await page.evaluate(() => ({ choice: localStorage.getItem('theme'), dark: document.documentElement.classList.contains('dark') }))
      if (saved.choice !== choice || saved.dark !== (choice !== 'light')) throw new Error(`${slug} persistence ${JSON.stringify(saved)}`)
      results.push({ slug, saved })
    }
    await context.close()
  }
} finally {
  await browser.close()
  writeFileSync('C:/ws/repos/own/public/oriz-site/subs/oriz-tools/subs/oriz-tools-generators-qr/site/.runtime/visual-theme-matrix-corrected.json', JSON.stringify(results, null, 2))
}
console.log(JSON.stringify({ checks: results.length, passed: true }))
