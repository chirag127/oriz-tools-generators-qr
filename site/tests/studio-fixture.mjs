import { build } from 'esbuild'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'

// Isolate the real Studio island from the umbrella's Astro build prerequisites.
const site = fileURLToPath(new URL('../', import.meta.url))
const bundle = await build({
  absWorkingDir: site,
  stdin: {
    contents: `import { createRoot } from 'react-dom/client'; import Studio from './src/components/Studio'; createRoot(document.getElementById('root')).render(<Studio />);`,
    resolveDir: site,
    loader: 'tsx',
  },
  bundle: true,
  write: false,
  platform: 'browser',
  format: 'esm',
  jsx: 'automatic',
  external: ['@chirag127/oriz-ai'],
})
const server = createServer((req, res) => {
  if (req.url === '/studio.js') {
    res.setHeader('Content-Type', 'text/javascript')
    res.end(bundle.outputFiles[0].contents)
  } else if (req.url === '/') {
    res.setHeader('Content-Type', 'text/html')
    res.end('<!doctype html><html><head><title>Local QR regression fixture</title></head><body><main id="root"></main><script type="module" src="/studio.js"></script></body></html>')
  } else {
    res.writeHead(404).end()
  }
})
server.listen(4419, '127.0.0.1', () => console.log('QR fixture ready on http://127.0.0.1:4419/'))
