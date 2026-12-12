import type { Phase, Point } from './entities'
export type Rect = { x: number; y: number; w: number; h: number }
export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
export const ui = {
  mute: rect(1150, 12, 46, 46),
  pause: rect(1206, 12, 48, 46),
  load: (i: number) => rect(309 + i * 156, 638, 146, 66),
  card: (i: number) => rect(169 + i * 320, 240, 302, 260),
  entry: (i: number, suspended: boolean) => rect(96, suspended ? 300 + i * 70 : 338 + i * 74, 428, 60),
  pauseEntry: (i: number) => rect(268, 292 + i * 74, 343, 60),
  toggle: (i: number) => rect(672, 292 + i * 74, 342, 60),
  back: rect(268, 507, 220, 52),
  resultHome: rect(502, 585, 276, 36),
  retry: rect(364, 511, 263, 55),
  mode: rect(653, 511, 263, 55),
  dash: { x: 1014, y: 519, r: 42 },
  left: { x: 144, y: 496 },
  right: { x: 1140, y: 496 },
}
export function inside(p: Point, r: Rect) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h
}
// Mouse, touchscreen and keyboard all use this same action order.
export function menuItems(phase: Phase, suspended = false) {
  if (phase === 'menu')
    return (suspended ? ['continue', 'campaign', 'endless', 'settings'] : ['campaign', 'endless', 'settings']).map(
      (action, i) => ({ action, area: ui.entry(i, suspended) }),
    )
  if (phase !== 'pause' && phase !== 'settings') return []
  const options = [0, 1, 2].map((i) => ({ action: 'toggle' + i, area: ui.toggle(i) }))
  if (phase === 'pause')
    return [...['pause', 'retry', 'home'].map((action, i) => ({ action, area: ui.pauseEntry(i) })), ...options]
  if (phase === 'settings') return [...options, { action: 'back', area: ui.back }]
  return []
}
export function hit(p: Point, phase: Phase, touch: boolean, suspended = false) {
  if (phase === 'menu' || phase === 'settings' || phase === 'pause') {
    const item = menuItems(phase, suspended).find((i) => inside(p, i.area))
    if (item) return item.action
    if (phase !== 'pause') return ''
  }
  if (phase === 'pause') {
    if (inside(p, ui.pause)) return 'pause'
  } else if (phase === 'upgrade') {
    for (let i = 0; i < 3; i++) if (inside(p, ui.card(i))) return 'card' + i
  } else if (phase === 'win' || phase === 'loss') {
    if (inside(p, ui.retry)) return 'retry'
    if (inside(p, ui.mode)) return 'mode'
    if (inside(p, ui.resultHome)) return 'home'
  } else {
    if (inside(p, ui.pause)) return 'pause'
    for (let i = 0; i < 4; i++) if (inside(p, ui.load(i))) return 'load' + i
    if (touch && Math.hypot(p.x - ui.dash.x, p.y - ui.dash.y) < ui.dash.r + 9) return 'dash'
  }
  if (inside(p, ui.mute)) return 'mute'
  return ''
}
export function toArena(
  x: number,
  y: number,
  b: { left: number; top: number; width: number; height: number },
  rotated: boolean,
) {
  const u = (x - b.left) / b.width,
    v = (y - b.top) / b.height
  return { x: 1280 * (rotated ? v : u), y: 720 * (rotated ? 1 - u : v) }
}
export const rotated = () =>
  innerWidth < innerHeight && (navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches)
