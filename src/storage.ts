export type Prefs = { muted: boolean; shake: boolean; lowFlash: boolean; high: number }
const key = 'icebreaker.v1'
export function loadPrefs(): Prefs {
  const base = { muted: false, shake: true, lowFlash: false, high: 0 }
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '{}')
    return {
      muted: raw.muted === true,
      shake: raw.shake !== false,
      lowFlash: raw.lowFlash === true,
      high: Number.isSafeInteger(raw.high) ? Math.max(0, raw.high) : 0,
    }
  } catch {
    return base
  }
}
export function savePrefs(p: Prefs) {
  try {
    localStorage.setItem(key, JSON.stringify(p))
  } catch {
    /* Private browsing: keep session settings. */
  }
}
