/** Checks that a page whose file is gone after an update reloads once and never loops. Run: node scripts/test-fresh-pages.ts */
import { RELOAD_GAP_MS, claimReload, loadPage } from '../src/lib/freshPages.ts'

let failed = 0
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`)
  if (!ok) failed += 1
}
const saved = new Map<string, string>()
const store = { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v) }
const NOW = 1_800_000_000_000

check('the first failure reloads', claimReload(store, NOW))
check('failing again straight away does not reload', !claimReload(store, NOW + 1_000))
check('a failure much later reloads again', claimReload(store, NOW + RELOAD_GAP_MS + 1))

const missing = () => Promise.reject(new Error('Failed to fetch dynamically imported module'))
let reloads = 0
check('a page that loads is returned without a reload', (await loadPage(async () => 'page', () => { reloads += 1; return true })) === 'page' && reloads === 0)

const waiting = loadPage(missing, () => { reloads += 1; return true })
const first = await Promise.race([waiting.then(() => 'done', () => 'error'), new Promise((r) => setTimeout(() => r('waiting'), 20))])
check('a missing page reloads and keeps the loading screen', first === 'waiting' && reloads === 1)
check('when a reload does not help, the error is passed on', await loadPage(missing, () => false).then(() => false, () => true))

if (failed) process.exit(1)
