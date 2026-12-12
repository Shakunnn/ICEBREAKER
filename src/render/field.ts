import { COLOR as C, LEVEL, LOADS, type Wall } from '../config'
import { angle, TAU, type Point } from '../entities'
import { type Game } from '../game'
import { arc, box, line, local, ngon, pad, poly, stripe, label, type Ctx } from './pen'

// Static circuitry is rasterized once at the current pixel density.
export function floor(c: Ctx) {
  box(c, 0, 0, 1280, 720, C.paper)
  const shade = c.createRadialGradient(640, 350, 125, 640, 350, 680)
  shade.addColorStop(0, '#FFFFFF')
  shade.addColorStop(1, '#F8FBFD')
  c.fillStyle = shade
  c.fillRect(0, 70, 1280, 555)
  for (let i = 0; i < 33; i++) line(c, [i * 40 + 0.5, 70, i * 40 + 0.5, 626], i % 4 ? '#ECF0F6' : C.grid, 0.85)
  for (let i = 0; i < 14; i++)
    line(c, [0, 109.5 + i * 40, 1280, 109.5 + i * 40], (i - 2) % 4 ? '#ECF0F6' : C.grid, 0.85)
  for (let x = 40; x < 1280; x += 40)
    for (let y = 109; y < 620; y += 40) {
      if (x % 120 === 40 && (y - 109) % 120 === 0) {
        box(c, x - 3, y, 7, 1, '#BFCAD5')
        box(c, x, y - 3, 1, 7, '#BFCAD5')
      } else box(c, x - 0.5, y - 0.5, 1.5, 1.5, '#D2DCE7')
    }
  let seed = 374
  const rng = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  for (let i = 0; i < 27; i++) {
    const x = rng() * 1250,
      y = 105 + rng() * 467,
      a = (Math.floor(rng() * 4) * TAU) / 4
    local(c, x, y, a)
    const length = 26 + rng() * 85
    for (let j = 0; j < (i % 3 === 0 ? 3 : 1); j++) {
      const offset = j * 5,
        t = length + 12 + j * 9
      line(
        c,
        [-28, offset, 0, offset, 18, 18 + offset, length, 18 + offset, t, 18 + offset + t - length],
        '#E5EAF1',
        1,
      )
      arc(c, -28, offset, 2, '#D8E1EB', 1)
      box(c, t - 1, 17 + offset + t - length, 3, 3, '#D8E1EB')
    }
    c.restore()
    if (i % 3 && x < 1215 && y < 550)
      label(
        c,
        '0x' +
          Math.floor(rng() * 65535)
            .toString(16)
            .toUpperCase()
            .padStart(4, '0'),
        x,
        y + 9,
        9,
        '#BCC7D3',
        500,
      )
  }
  for (let side = 0; side < 2; side++) {
    local(c, side ? 1280 : 0, side ? 697 : 0, side ? Math.PI : 0)
    for (let i = 0; i < 64; i++) {
      const x = i * 20
      box(c, x, 80, 1, i % 4 === 0 ? 7 : 3, '#BFC9D5')
    }
    for (let i = 0; i < 47; i++) box(c, 12, 119 + i * 10, i % 5 ? 3 : 7, 1, '#C5CFDA')
    line(c, [14, 115, 14, 93, 36, 93], C.ink, 2)
    line(c, [1244, 93, 1266, 93, 1266, 115], C.ink, 2)
    stripe(c, 55, 94, 88, 6, '#C1CCD6', 6)
    stripe(c, 1137, 94, 88, 6, '#C1CCD6', 6)
    for (let i = 0; i < 4; i++)
      poly(c, [634 + i * 5, 82, 637 + i * 5, 82, 640 + i * 5, 88, 637 + i * 5, 88], '#8C9AAA')
    c.restore()
  }
  for (const [x, y] of [
    [72, 398],
    [520, 130],
    [1182, 267],
    [742, 553],
    [375, 310],
  ]) {
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) box(c, x + i * 5, y + j * 5, 1.3, 1.3, '#C3CED9')
  }
  for (const [x, y, d] of [
    [59, 350, 0],
    [1221, 350, Math.PI],
  ]) {
    local(c, x, y, d)
    for (let i = 0; i < 3; i++) line(c, [-10 + i * 7, -7, -4 + i * 7, 0, -10 + i * 7, 7], '#D2DCE6', 2)
    c.restore()
  }
  // Faint rangefinder graduations at the entry point.
  local(c, 640, 349)
  for (let i = 0; i < 4; i++) {
    arc(c, 0, 0, 122, '#E1E8EF', 1, 0.19, 1.38)
    line(c, [108, 0, 132, 0], '#CDD6E1')
    for (let j = 0; j < 10; j++) {
      c.rotate(Math.PI / 20)
      box(c, 121, -0.5, j % 5 ? 3 : 6, 1, '#D4DCE7')
    }
  }
  c.restore()
}
function firewall(c: Ctx, w: Wall, t: number) {
  const vert = w.h > w.w,
    W = Math.max(w.w, w.h),
    h = Math.min(w.w, w.h)
  local(c, w.x + w.w / 2, w.y + w.h / 2, vert ? -Math.PI / 2 : 0)
  const x = -W / 2,
    y = -h / 2
  box(c, x, y + 5, W, h, '#10142111')
  box(c, x, y, W, h, '#FFE2E9', C.red, 1.5)
  stripe(c, x, y, W, h, C.red, 10)
  const scan = (t * 62) % W
  box(c, x + scan, y, 2, h, '#FFFFFF88')
  box(c, x + 1, y - 4, W - 2, 2, C.red)
  for (let i = 0; i < 2; i++) {
    const u = i ? -x - 5 : x - 3
    poly(c, [u, y - 5, u + 8, y - 5, u + 8, -y + 5, u, -y + 5], C.black)
    box(c, u + 2, y - 2, 4, 4, C.red)
    box(c, u + 2, -y - 2, 4, 4, C.red)
    box(c, u + 2, -3, 4, 6, '#FAFAFA')
  }
  box(c, -41, -7, 82, 14, C.red)
  label(c, 'FIREWALL', 0, 0.7, 11, C.paper, 900, 'center', 1.5)
  label(c, '// ACCESS DENIED', 0, -y + 11, 9, '#D91E46', 700, 'center', 0.9)
  c.restore()
}
function cable(c: Ctx, a: Point, b: Point, t: number, idx: number, col: string, cut: boolean) {
  const d = Math.hypot(a.x - b.x, a.y - b.y)
  if (d < 35) return
  local(c, a.x, a.y, angle(a, b))
  const k = (idx % 2 ? 1 : -1) * Math.min(9, d * 0.07),
    x = d * 0.36
  const path = [0, 0, x - 12, 0, x - 3, k, d - x + 3, k, d - x + 12, 0, d, 0]
  if (cut) c.setLineDash([6, 6])
  line(c, path, '#FFFFFF', 5)
  line(c, path, col, cut ? 3 : 1.9)
  c.setLineDash([])
  if (d > 85) {
    ngon(c, d / 2, k, 5, 4, 0, C.paper, col, 1.6)
    box(c, d / 2 - 1.5, k - 1.5, 3, 3, col)
    for (const u of [x - 12, d - x + 12]) arc(c, u, 0, 2.1, col, 0)
    const xx = 18 + (d - 36) * ((t * 0.55 + idx * 0.37) % 1)
    const yy = k * Math.max(0, Math.min(1, (Math.min(xx, d - xx) - x + 12) / 9))
    for (let j = 0; j < 2; j++)
      line(c, [xx - j * 5 - 3, yy - 4, xx - j * 5 + 1, yy, xx - j * 5 - 3, yy + 4], col, 1.85)
    if (d > 122) line(c, [d * 0.2 - 6, 0, d * 0.2 - 3, 0, d * 0.2, -4, d * 0.2 + 3, 4, d * 0.2 + 6, 0], col, 1.3)
  }
  c.restore()
}
export function field(c: Ctx, g: Game, t: number) {
  for (const w of g.level.walls) firewall(c, w, t)
  if (g.alert) {
    arc(c, g.alert.x, g.alert.y, LEVEL.pulseRadius, '#FF004018', 0)
    arc(
      c,
      g.alert.x,
      g.alert.y,
      LEVEL.pulseRadius,
      C.red,
      2,
      -Math.PI / 2,
      TAU * (1 - g.eventCD / LEVEL.pulseTell) - Math.PI / 2,
    )
    label(c, 'TRACE', g.alert.x, g.alert.y - 42, 13, C.red, 900, 'center')
  }
  for (const l of g.net.links) {
    const col = l.a.ally && l.b.ally ? C.cyan : l.a.frozen > 0 && l.b.frozen > 0 ? C.ice : C.link
    cable(c, l.a, l.b, t, l.a.id + l.b.id, col, l.a.sever > 0 || l.b.sever > 0)
  }
  for (const p of g.net.pulses) {
    const color = LOADS[p.virus.load].color,
      f = 1 - p.left / p.total
    const x = p.from.x + (p.to.x - p.from.x) * f,
      y = p.from.y + (p.to.y - p.from.y) * f
    line(c, [p.from.x, p.from.y, x, y], color, 4)
    ngon(c, x, y, 8, 4, angle(p.from, p.to), C.paper, color, 3)
  }
  label(c, '0xEF70  /  ' + pad(g.index + 1), 48, 115, 10, '#96A4B5', 500)
  label(c, 'SYS.8F20', 1230, 583, 10, '#96A4B5', 500, 'right')
}
