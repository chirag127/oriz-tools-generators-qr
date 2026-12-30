async page => {
  const base = 'http://127.0.0.1:45134/apps/qr/'
  const oldCache = 'oriz-app-qr-ai'
  const unrelated = 'oriz-test-unrelated'
  const provider = 'https://pollinations.ai/oriz-cache-regression'
  let legacy = true
  const oldWorker = `
    self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
    self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
    self.addEventListener('message', event => { if (event.data === 'probe') event.ports[0].postMessage('legacy'); });
    self.addEventListener('fetch', event => {
      if (event.request.url === ${JSON.stringify(provider)}) event.respondWith(
        caches.open(${JSON.stringify(oldCache)}).then(async cache => {
          const response = new Response('legacy provider response', { headers: { 'access-control-allow-origin': '*' } });
          await cache.put(event.request, response.clone());
          return response;
        })
      );
    });`
  await page.context().route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.href === `${base}sw.js` && legacy) return route.fulfill({ status: 200, contentType: 'application/javascript', headers: { 'cache-control': 'no-store' }, body: oldWorker })
    if (url.href === provider) return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: 'synthetic provider response' })
    return url.hostname === '127.0.0.1' ? route.continue() : route.abort()
  })
  await page.goto(base)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  const oldActive = await page.evaluate(() => new Promise(resolve => {
    const channel = new MessageChannel()
    channel.port1.onmessage = event => resolve(event.data)
    navigator.serviceWorker.controller.postMessage('probe', [channel.port2])
  }))
  if (oldActive !== 'legacy') throw new Error('Synthetic legacy worker was not controlling the page')
  await page.evaluate(async ({ oldCache, unrelated }) => {
    for (const name of [oldCache, unrelated]) {
      const cache = await caches.open(name)
      await cache.put('/synthetic-cache-entry', new Response('synthetic'))
    }
  }, { oldCache, unrelated })
  legacy = false
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    const previous = registration.active
    await registration.update()
    if (registration.active === previous) await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }))
  })
  await page.reload()
  await page.waitForFunction(async name => !(await caches.keys()).includes(name), oldCache)
  // A stale worker can bypass Playwright routes; offline mode prevents real provider traffic.
  await page.context().setOffline(true)
  const outcome = await page.evaluate(async ({ oldCache, unrelated, provider }) => {
    const response = await fetch(provider)
    const body = await response.text()
    const names = await caches.keys()
    return { status: response.status, body, oldRemoved: !names.includes(oldCache), unrelatedRetained: names.includes(unrelated), providerCached: !!(await caches.match(provider)) }
  }, { oldCache, unrelated, provider })
  await page.context().setOffline(false)
  if (outcome.status !== 200 || outcome.body !== 'synthetic provider response' || !outcome.oldRemoved || !outcome.unrelatedRetained || outcome.providerCached) throw new Error(JSON.stringify(outcome))
  return outcome
}
