/**
 * Page code is loaded when a page is first opened. After an update is published the old files are gone, so a tab
 * that was already open would fail to load its next page and go blank. Reloading once fetches the new version.
 */
const KEY = 'fresh-pages-reloaded-at'
/** A second failure this soon means reloading does not help (offline, say), so the error screen is shown instead. */
export const RELOAD_GAP_MS = 20_000

type Store = Pick<Storage, 'getItem' | 'setItem'>

/** True when this failure should be answered with a reload. Remembers the reload, so it cannot loop. */
export function claimReload(store: Store, now: number): boolean {
  const last = Number(store.getItem(KEY) ?? 0)
  if (Number.isFinite(last) && now - last < RELOAD_GAP_MS) return false
  store.setItem(KEY, String(now))
  return true
}

function reloadOnce(): boolean {
  try {
    if (!claimReload(window.sessionStorage, Date.now())) return false
  } catch {
    // Without storage a reload could repeat forever, so leave it to the error screen.
    return false
  }
  window.location.reload()
  return true
}

/** Loads a page's code, reloading the app once if its file no longer exists. */
export async function loadPage<T>(load: () => Promise<T>, reload: () => boolean = reloadOnce): Promise<T> {
  try {
    return await load()
  } catch (error) {
    // While the browser reloads, stay on the loading screen rather than flashing an error.
    if (reload()) return new Promise<T>(() => {})
    throw error
  }
}
