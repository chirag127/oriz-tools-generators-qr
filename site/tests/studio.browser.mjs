async page => {
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    return url.hostname === '127.0.0.1' ? route.continue() : route.abort()
  })
  await page.goto('http://127.0.0.1:4419/')
  // Give the isolated fixture the same square preview constraints as the app.
  await page.addStyleTag({ content: 'canvas.qr-canvas { width: 100%; height: auto; min-width: 0; } canvas.qr-canvas:has(+ *) { max-width: 100%; } div:has(> canvas.qr-canvas) { display: flex; width: 240px; height: 240px; align-items: center; justify-content: center; overflow: hidden; }' })
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas[aria-label="Generated QR code"]')
    if (!canvas || canvas.width !== 512 || canvas.height !== 512) return false
    const rect = canvas.getBoundingClientRect()
    const box = canvas.parentElement.getBoundingClientRect()
    return rect.width > 0 && Math.abs(rect.width - rect.height) < 1 && rect.top >= box.top && rect.bottom <= box.bottom && rect.left >= box.left && rect.right <= box.right
  })
  await page.getByRole('tab', { name: 'Scan', exact: true }).click()
  await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 16
    const stream = canvas.captureStream()
    window.cameraFixture = { stream }
    navigator.mediaDevices.getUserMedia = () => new Promise(resolve => {
      window.cameraFixture.resolve = () => resolve(stream)
    })
  })
  await page.getByRole('button', { name: 'Scan with camera', exact: true }).click()
  await page.getByRole('tab', { name: 'Generate', exact: true }).click()
  await page.evaluate(async () => {
    const original = window.requestAnimationFrame
    window.cameraFixture.frames = 0
    window.requestAnimationFrame = callback => { window.cameraFixture.frames++; return original(callback) }
    window.cameraFixture.resolve()
    await Promise.resolve()
    window.requestAnimationFrame = original
  })
  const stopped = await page.evaluate(() => window.cameraFixture.stream.getTracks().every(t => t.readyState === 'ended') && window.cameraFixture.frames === 0)
  // Release the synthetic stream even when reproducing the leak.
  await page.evaluate(() => window.cameraFixture.stream.getTracks().forEach(t => t.stop()))

  await page.getByRole('tab', { name: 'Scan', exact: true }).click()
  await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 16
    const stream = canvas.captureStream()
    window.cameraFixture = { stream }
    navigator.mediaDevices.getUserMedia = async () => stream
    document.querySelector('video').play = () => new Promise(resolve => {
      window.cameraFixture.resolve = resolve
    })
  })
  await page.getByRole('button', { name: 'Scan with camera', exact: true }).click()
  await page.waitForFunction(() => typeof window.cameraFixture.resolve === 'function')
  await page.getByRole('tab', { name: 'Generate', exact: true }).click()
  const playbackCancelled = await page.evaluate(async () => {
    const original = window.requestAnimationFrame
    let frames = 0
    window.requestAnimationFrame = callback => { frames++; return original(callback) }
    window.cameraFixture.resolve()
    await Promise.resolve()
    await Promise.resolve()
    window.requestAnimationFrame = original
    return window.cameraFixture.stream.getTracks().every(t => t.readyState === 'ended') && frames === 0
  })
  await page.evaluate(() => window.cameraFixture.stream.getTracks().forEach(t => t.stop()))

  const logo = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="red"/></svg>'
  await page.locator('input[type=file]').setInputFiles({ name: 'logo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(logo) })
  await page.getByRole('button', { name: 'Remove logo', exact: true }).waitFor()
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas')
    const pixel = canvas.getContext('2d').getImageData(256, 256, 1, 1).data
    return pixel[0] === 255 && pixel[1] === 0 && pixel[2] === 0
  })
  await page.evaluate(() => {
    const original = URL.createObjectURL
    URL.createObjectURL = blob => { window.exportedBlob = blob; return original(blob) }
  })
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download SVG', exact: true }).click()
  await download
  const svg = await page.evaluate(async () => {
    const text = await window.exportedBlob.text()
    const document = new DOMParser().parseFromString(text, 'image/svg+xml')
    const image = document.querySelector('image')
    const rect = document.querySelector('rect')
    const width = document.documentElement.viewBox.baseVal.width
    const rendered = new Image()
    rendered.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text)
    await rendered.decode()
    const canvas = window.document.createElement('canvas')
    canvas.width = canvas.height = 512
    const ctx = canvas.getContext('2d')
    ctx.drawImage(rendered, 0, 0, 512, 512)
    const center = ctx.getImageData(256, 256, 1, 1).data
    const backing = ctx.getImageData(190, 256, 1, 1).data
    return {
      rendersLogo: center[0] === 255 && center[1] === 0 && center[2] === 0,
      rendersBacking: backing[0] === 255 && backing[1] === 255 && backing[2] === 255,
      image: !!image,
      embedded: image?.getAttribute('href')?.startsWith('data:image/svg+xml;base64,'),
      centered: !!image && Math.abs(Number(image.getAttribute('x')) / width - 0.39) < 0.00001 && Math.abs(Number(image.getAttribute('width')) / width - 0.22) < 0.00001,
      whiteBacking: rect?.getAttribute('fill') === '#ffffff',
    }
  })
  await page.getByRole('button', { name: 'Remove logo', exact: true }).click()
  const plainDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download SVG', exact: true }).click()
  await plainDownload
  const plainSvg = await page.evaluate(async () => !new DOMParser().parseFromString(await window.exportedBlob.text(), 'image/svg+xml').querySelector('image'))
  const privacyNotice = await page.getByText('Auto-fill sends only this prompt to external AI providers. Do not enter passwords or personal information. Manual generation and scanning stay on-device.', { exact: true }).isVisible()
  const outcomes = { cameraTracksReleasedAfterUnmount: stopped, playbackCancelled, svg, plainSvg, privacyNotice }
  console.log(JSON.stringify(outcomes))
  if (!stopped || !playbackCancelled || !svg.image || !svg.embedded || !svg.centered || !svg.whiteBacking || !svg.rendersLogo || !svg.rendersBacking || !plainSvg || !privacyNotice) throw new Error('QR Studio regression: ' + JSON.stringify(outcomes))
  return outcomes
}
