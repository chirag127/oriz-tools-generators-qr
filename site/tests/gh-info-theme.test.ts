import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'

const html = readFileSync(new URL('../../gh-info/index.html', import.meta.url), 'utf8')
const script = html.match(/<script>([\s\S]*?)<\/script>/)![1]

function page(initial: string | null, systemDark: boolean, blocked = false) {
  let choice = initial
  let dark = false
  let writes = 0
  const listeners = new Map<string, (event: { key: string | null }) => void>()
  const media = {
    matches: systemDark,
    addEventListener: (_: string, callback: () => void) => { listeners.set('media', callback) },
  }
  const root = {
    classList: { toggle: (_: string, value: boolean) => { dark = value } },
    style: { colorScheme: '' },
  }
  runInNewContext(script, {
    matchMedia: () => media,
    localStorage: {
      getItem: () => { if (blocked) throw new Error('unavailable'); return choice },
      setItem: () => { writes++ },
      removeItem: () => { writes++ },
    },
    document: { documentElement: root },
    addEventListener: (type: string, callback: (event: { key: string | null }) => void) => { listeners.set(type, callback) },
  })
  return {
    get dark() { return dark },
    get scheme() { return root.style.colorScheme },
    get writes() { return writes },
    choose(value: string | null) { choice = value; listeners.get('storage')!({ key: 'theme' }) },
    changeSystem(value: boolean) { media.matches = value; listeners.get('media')!({ key: null }) },
  }
}

describe('project info theme', () => {
  it.each([
    [null, true, false], ['invalid', true, false], ['light', true, false],
    ['dark', false, true], ['system', true, true], ['system', false, false],
  ])('uses saved choice %s with OS dark=%s', (choice, osDark, expected) => {
    const view = page(choice, osDark)
    expect(view.dark).toBe(expected)
    expect(view.scheme).toBe(expected ? 'dark' : 'light')
    expect(view.writes).toBe(0)
  })

  it('uses light when storage is unreadable', () => {
    const view = page('dark', true, true)
    expect(view.dark).toBe(false)
    expect(view.writes).toBe(0)
  })

  it('tracks OS changes only for explicit system and responds to storage changes', () => {
    const view = page(null, true)
    view.changeSystem(false)
    view.changeSystem(true)
    expect(view.dark).toBe(false)
    view.choose('system')
    expect(view.dark).toBe(true)
    view.changeSystem(false)
    expect(view.dark).toBe(false)
    view.choose('dark')
    view.changeSystem(false)
    expect(view.dark).toBe(true)
    view.choose(null)
    expect(view.dark).toBe(false)
    expect(view.writes).toBe(0)
  })
})
