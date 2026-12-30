// Retire only this app's historical provider-response cache. Old controlled
// tabs can recreate it until their service workers update; offline clients
// cannot receive this cleanup until they load the updated page.
if ('caches' in globalThis) {
  const retire = () => caches.delete('oriz-app-qr-ai').catch(() => {
    console.warn('Could not retire this app’s legacy provider cache.')
  })
  retire()
  navigator.serviceWorker?.addEventListener('controllerchange', retire)
  addEventListener('pageshow', (event) => { if (event.persisted) retire() })
  addEventListener('online', retire)
}
