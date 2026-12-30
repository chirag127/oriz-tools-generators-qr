import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const require = createRequire('C:/ws/repos/own/public/oriz-site/site/package.json')
const { chromium } = require('playwright')
const browser = await chromium.launch()
const results = []
const root = 'http://127.0.0.1:45134/apps/'
const image = 'C:/ws/repos/own/public/oriz-site/subs/oriz-tools/subs/oriz-tools-media-img/site/public/icons/icon-192.png'
const expect = (condition, message) => { if (!condition) throw Error(message) }
try {
  for (const slug of ['color','diagram','qr','images']) {
    const context = await browser.newContext({ serviceWorkers: 'block', acceptDownloads: true })
    const unexpected = []
    await context.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.pathname.endsWith('/tracker.png') || url.hostname !== '127.0.0.1') { unexpected.push(url.href); return route.abort() }
      return route.continue()
    })
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    await page.goto(`${root}${slug}/`)
    await page.waitForFunction(() => !document.querySelector('astro-island[client="load"][ssr]'))
    if (slug === 'color') {
      await page.getByRole('textbox', { name: 'Any CSS color', exact: true }).fill('#ff0000')
      await page.getByText('rgb(255, 0, 0)', { exact: true }).waitFor()
      results.push({ slug, action: 'conversion' })
    } else if (slug === 'diagram') {
      const source = page.getByRole('textbox', { name: 'Mermaid diagram source' })
      for (const kind of ['graph', 'flowchart', 'flowchart-elk']) for (const url of ['https://example.invalid/tracker.png','../tracker.png']) {
        await source.fill(`${kind} TD\nA@{ img: "${url}" }`)
        await page.getByText('Images and embedded resources are not supported.', { exact: true }).waitFor()
      }
      for (const value of ["<span style='background-image:url(https://example.invalid/tracker.png)'>remote label</span>","<span style='background-image:u&#114;l(../tracker.png)'>relative label</span>","<span style='background-image:u\\72 l(../tracker.png)'>escaped label</span>"]) {
        await source.fill(`flowchart TD\nA[\"\`${value}\`\"]`)
        await page.locator('.dg-preview svg').waitFor()
        expect(await page.locator('.dg-preview').innerText().then(t => t.includes('label')), 'missing mounted label')
      }
      await source.fill('---\nconfig:\n  theme: forest\n---\nflowchart TD\nA["url(example) &amp; image(test)"]-->B\nclassDef accent fill:#fff,stroke:#333\nclass A accent\nstyle B fill:#eee\nlinkStyle 0 stroke:#444')
      await page.locator('.dg-preview svg').waitFor()
      const event = page.waitForEvent('download')
      await page.getByRole('button', {name:'Export SVG', exact:true}).click()
      results.push({slug, action:'guard-and-svg', download:(await event).suggestedFilename(), resourceRequests:unexpected.length})
    } else if (slug === 'qr') {
      await page.getByRole('textbox', { name:'URL', exact:true }).fill('https://example.invalid/final')
      const event = page.waitForEvent('download')
      await page.getByRole('button', { name:'Download SVG', exact:true }).click()
      const download = (await event).suggestedFilename()
      await page.getByRole('tab', { name:'Scan', exact:true }).click()
      await page.getByRole('button', { name:'Decode image', exact:true }).waitFor()
      results.push({slug, action:'svg-and-scan', download})
    } else {
      await page.locator('input[type=file]').first().setInputFiles(image)
      await page.getByRole('button', {name:'Resize', exact:true}).click()
      const download = page.getByRole('button', {name:/Download \(/})
      await download.waitFor()
      const event = page.waitForEvent('download')
      await download.click()
      results.push({slug, action:'resize-jpeg', download:(await event).suggestedFilename()})
    }
    expect(unexpected.length === 0, `${slug} unexpected requests: ${unexpected.join(', ')}`)
    await context.close()
  }
  for (const slug of ['color','diagram','qr','images']) {
    const context = await browser.newContext()
    await context.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort())
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    await page.goto(`${root}${slug}/`)
    const link = page.getByRole('link', {name:'Third-party notices', exact:true})
    expect(await link.getAttribute('href') === `/apps/${slug}/THIRD_PARTY_NOTICES.txt`, `${slug} missing mounted notice link`)
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await context.setOffline(true)
    const response = await page.goto(`${root}${slug}/THIRD_PARTY_NOTICES.txt`)
    const text = await page.locator('body').innerText()
    expect(response?.status() === 200 && text.includes('Third-party software notices') && !text.includes('<!doctype html>'), `${slug} offline navigation returned non-notice`)
    results.push({slug, action:'notice-offline-navigation', status:response.status()})
    await context.close()
  }
  console.log(JSON.stringify({passed:true, results}))
} finally {
  await browser.close()
  writeFileSync('C:/ws/repos/own/public/oriz-site/subs/oriz-tools/subs/oriz-tools-generators-qr/site/.runtime/corrected-output-acceptance.json', JSON.stringify(results,null,2))
}
