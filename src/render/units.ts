import { AI, COLOR as C, LOADS, VIRUS } from '../config'
import { TAU, type Enemy } from '../entities'
import type { Game } from '../game'
import { hackTime } from '../ai'
import { arc, box, brackets, label, line, local, ngon, pad, poly, ticks, type Ctx } from './pen'

const pi = Math.PI,
  K = C.black,
  R = C.red,
  W = C.paper
function drone(c: Ctx, t: number, id: number, color: string) {
  local(c, 0, 0, t * 2.25 + id * 1.31)
  for (let i = 0; i < 3; i++) {
    poly(c, [24, 0, -5, -5, -11, -14, 3, -11, 13, -7], K)
    poly(c, [19, -1, 7, -6, 0, -6, 8, -3], color)
    poly(c, [4, -10, -9, -16, -4, -17, 7, -13], K)
    c.rotate(TAU / 3)
  }
  ngon(c, 0, 0, 12, 3, 0, K, W, 1)
  ngon(c, 0, 0, 6, 3, 0, color)
  arc(c, 0, 0, 1.6, W, 0)
  c.restore()
}
function sniper(c: Ctx, color: string) {
  for (const side of [1, -1]) {
    c.save()
    c.scale(1, side)
    poly(c, [-26, -2, -4, -21, 4, -21, 19, -7, 8, -7, 0, -12, -12, -2], K)
    poly(c, [-14, -4, -2, -14, 11, -4, 26, -3, 29, 0, -11, 0], K)
    line(c, [-14, -6, -2, -16, 3, -16, 10, -10], color, 2)
    poly(c, [7, -15, 19, -5, 25, -5, 13, -15], K)
    box(c, 14, -3, 13, 1.6, color)
    c.restore()
  }
  ngon(c, 0, 0, 8, 4, 0, color, W, 1.5)
  ngon(c, 0, 0, 3, 4, 0, K)
  box(c, 10, -1, 21, 2, W)
}
function dart(c: Ctx, color: string) {
  for (let i = 0; i < 3; i++) {
    const y = i * 6 - 6
    line(c, [-22, y, -42 + i * 4, y], '#11152490', 1.8)
    line(c, [-47 + i * 4, y, -59 + i * 4, y], '#11152455', 1.2)
  }
  for (const sign of [1, -1]) {
    c.save()
    c.scale(1, sign)
    poly(c, [30, 0, -15, -9, -21, -5, -6, -3, -17, 0], K)
    poly(c, [-10, -9, 12, -12, -18, -15, -24, -9], K)
    poly(c, [20, 0, -7, -5, -3, -1], color)
    c.restore()
  }
  poly(c, [12, 0, -2, -2, -7, 0, -2, 2], W)
}
function tank(c: Ctx, color: string) {
  ngon(c, 0, 0, 31, 8, pi / 8, K)
  ngon(c, 0, 0, 20, 8, pi / 8, '#272933', W, 1.3)
  for (let i = 0; i < 4; i++) {
    poly(c, [15, -17, 21, -24, 31, -14, 31, 14, 21, 24, 15, 17, 20, 10, 20, -10], K, W, 1.5)
    box(c, 25, -10, 4, 20, color)
    box(c, 22, -5, 1, 10, W)
    c.rotate(pi / 2)
  }
  ngon(c, 0, 0, 14, 6, 0, K, color, 2)
  box(c, 2, -6, 31, 12, K, W)
  box(c, 12, -2, 23, 4, color)
  ngon(c, 0, 0, 7, 6, 0, color)
  c.save()
  c.beginPath()
  c.arc(0, 0, 45, -VIRUS.shieldArc, VIRUS.shieldArc)
  c.arc(0, 0, 34, VIRUS.shieldArc, -VIRUS.shieldArc, true)
  c.closePath()
  c.fillStyle = color + '33'
  c.fill()
  c.clip()
  for (let i = 0; i < 6; i++)
    for (let j = -5; j < 6; j++) ngon(c, 12 + i * 7.5, j * 8.66 + (i % 2) * 4.33, 5, 6, 0, '#16162742', color, 0.8)
  c.restore()
  arc(c, 0, 0, 45, color, 3, -VIRUS.shieldArc, VIRUS.shieldArc)
}
function turret(c: Ctx, color: string, ally: boolean) {
  ngon(c, 0, 0, 28, 8, pi / 8, ally ? C.cyan : K, K, 1.8)
  ticks(c, 22, 8, W, 3, 5)
  ngon(c, 0, 0, 18, 8, pi / 8, K, color, 2.5)
  for (const y of [-10, 3]) {
    box(c, 2, y, 29, 7, K, W, 1.3)
    box(c, 12, y + 2, 19, 3, color)
  }
  ngon(c, 0, 0, 11, 8, pi / 8, color)
  arc(c, 0, 0, 5, K, 0)
}
function warden(c: Ctx, e: Enemy, t: number) {
  const color = e.infection > 0 ? LOADS[e.tint].color : R
  local(c, 0, 0, t * 0.37)
  ngon(c, 0, 0, 60, 8, pi / 8, K, W, 2)
  ticks(c, 61, 48, K, 5, 2)
  for (let i = 0; i < 8; i++) {
    const d = e.phase > 0 && i % 3 === 0 ? 6 + Math.sin(t * 5) * 3 : 0
    local(c, d, 0)
    poly(c, [28, -11, 46, -20, 57, -16, 57, 16, 46, 20, 28, 11], K, W, 1.5)
    poly(c, [47, -14, 53, -16, 53, 16, 47, 14, 43, 0], color)
    if (e.phase === 2) line(c, [55, -11, 45, -5, 49, 1, 32, 9], W, 2)
    c.restore()
    c.rotate(pi / 4)
  }
  c.rotate(-t * 1.45)
  ngon(c, 0, 0, 34, 6, 0, W, color, 3)
  ngon(c, 0, 0, 30, 6, 0, K)
  ticks(c, 23, 12, color, 4, 2)
  c.restore()
  poly(c, [-23, 0, -8, -10, 9, -10, 23, 0, 9, 10, -8, 10], color)
  ngon(c, 0, 0, 9, 4, 0, K)
  box(c, -1.5, -6, 3, 12, W)
  if (e.sever > 0) {
    for (let i = -1; i <= 1; i++) line(c, [-100, i * 18 + 24, 100, i * 18 - 24], R, 3)
  }
}
export function enemy(c: Ctx, e: Enemy, g: Game, t: number) {
  const color = e.ally ? C.cyan : R,
    r = e.r
  local(c, e.x, e.y)
  if (e.warning > 0) {
    local(c, 0, 0, e.lock)
    if (e.kind === 'sniper') {
      line(c, [0, 0, 1550, 0], '#FF004070', 1)
      c.setLineDash([8, 4])
      line(c, [0, 0, 1550, 0], R, 1.2)
      c.setLineDash([])
    } else {
      const d = e.kind === 'boss' ? AI.boss.dashSpeed * AI.boss.dashTime : AI.ramSpeed * AI.ramTime
      box(c, 0, -r, d, r * 2, '#FF004018')
      for (const y of [r, -r]) line(c, [0, y, d, y], R, 1.3)
      for (let i = 35; i < d; i += 38) line(c, [i, -9, i + 10, 0, i, 9], R, 2)
    }
    c.restore()
  }
  ngon(c, 2, 5, r + 2, 6, t, '#15192D0E')
  if (e.frozen > 0) {
    ngon(c, 0, 0, r + 10, 6, pi / 6, '#94F1FF8C', C.ice, 2)
    for (let i = 0; i < 6; i++) {
      poly(c, [r, -9, r + 15, 0, r - 5, 11], '#9CEBF9', C.ice, 1)
      c.rotate(pi / 3)
    }
  }
  local(c, 0, 0, e.kind === 'boss' ? 0 : e.a)
  switch (e.kind) {
    case 'drone':
      drone(c, t, e.id, color)
      break
    case 'sniper':
      sniper(c, color)
      break
    case 'tank':
      tank(c, color)
      break
    case 'turret':
      turret(c, color, e.ally)
      break
    case 'dart':
      dart(c, color)
      break
    case 'boss':
      warden(c, e, t)
  }
  c.restore()
  if (g.surge > 0 && !e.ally) {
    for (const x of [-4, 4]) line(c, [x - 4, r + 14, x, r + 9, x + 4, r + 14], C.red, 2)
  }
  if (e.infection > 0) brackets(c, 0, 0, r + 7, LOADS[e.tint].color, 2)
  if (e.fuse > 0) arc(c, 0, 0, r + 8, R, 3, -pi / 2, TAU * (1 - e.fuse / VIRUS.fuse) - pi / 2)
  if (e.hit > 0) ngon(c, 0, 0, r * 0.8, 6, t, '#FFFFFF80')
  if (e.ally) {
    arc(c, 0, 0, r + 11, C.cyan, 3, -pi / 2, (TAU * e.hacked) / hackTime(e, g.stats.turn) - pi / 2)
    for (let i = 0; i < 2; i++) {
      line(c, [-7, -r - 15, 6, -r - 15, 2, -r - 19], i ? C.purple : C.ice, 2.3)
      c.rotate(pi)
    }
  }
  if (e.hp < e.maxHP && e.kind !== 'boss') {
    box(c, -r, -r - 12, r * 2, 3, '#D3D9E2')
    box(c, -r, -r - 12, (r * 2 * e.hp) / e.maxHP, 3, color)
  } else if (g.phase === 'ready' && e.kind === 'sniper') {
    label(c, 'S–' + pad(e.id), 0, -36, 10, '#C42144', 700, 'center', 1)
  }
  c.restore()
}
export function wings(c: Ctx, ghost = false) {
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(1, sign)
    poly(c, [35, 0, -24, 22, -15, 6, -26, 0], ghost ? C.cyan : C.ink, W, 1.4)
    poly(c, [12, 6, -27, 25, -20, 14, -8, 8, -16, 16], C.ink)
    poly(c, [23, 2, -19, 18, -10, 8, -17, 5, -10, 4], C.cyan)
    poly(c, [17, 2, -13, 11, -7, 6], W)
    poly(c, [-5, 5, -23, 11, -18, 4], C.ink)
    c.restore()
  }
  poly(c, [31, 0, -15, -4, -24, 0, -15, 4], C.ink)
  poly(c, [16, 0, -8, -2, -15, 0, -8, 2], C.cyan)
}
export function player(c: Ctx, g: Game, t: number, still: boolean) {
  const p = g.player
  local(c, p.x, p.y)
  const turn = t * 0.62
  arc(c, 0, 0, 43, '#00BCDE30', 1.4)
  for (let i = 0; i < 4; i++) arc(c, 0, 0, 45, C.ink, 1.4, turn + (pi * i) / 2, turn + (pi * i) / 2 + 0.26)
  arc(c, 0, 0, 39, C.cyan, 3, pi * 0.67, pi * 0.67 + (pi * 0.69 * p.hp) / g.stats.hp)
  arc(c, 0, 0, 39, C.ink, 2.5, -1.05, -1.05 + 2.1 * (1 - Math.max(0, p.dashCD / g.stats.dash)))
  if (p.inv > 0) arc(c, 0, 0, 49, C.cyan, 2.4)
  local(c, 0, 0, p.angle)
  for (let i = 0; i < 14; i++) {
    const f = (i * 0.43 + t * 1.45) % 1
    const x = -20 - f * (still ? 53 : 64),
      y = Math.sin(i * 67) * f * 20
    box(c, x, y, 2 + (1 - f) * 7, i % 3 ? 2 : 3, i % 3 ? C.cyan : C.ink)
  }
  poly(c, [-11, 0, -26, 4, -61 - Math.sin(t * 22) * 5, 0, -26, -4], C.cyan)
  poly(c, [-17, 0, -28, 1.7, -48, 0, -28, -1.7], W)
  c.scale(1.08, 1.08)
  wings(c)
  poly(c, [55, -4, 64, 0, 55, 4], C.cyan)
  c.restore()
  if (g.phase === 'ready') {
    box(c, -20, -75, 40, 17, C.ink)
    label(c, 'YOU', 0, -66, 11, W, 800, 'center', 1.5)
    poly(c, [-4, -58, 0, -53, 4, -58], C.ink)
  }
  c.restore()
}
export function shots(c: Ctx, g: Game) {
  for (let i = 0; i < g.shots.count; i++) {
    const b = g.shots.items[i]
    local(c, b.x, b.y, Math.atan2(b.vy, b.vx))
    if (!b.friendly) {
      poly(c, [5, 0, -7, -4, -17, 0, -7, 4], R)
      arc(c, 0, 0, b.size, K, 0)
      arc(c, 0, 0, b.size - 1.8, R, 0)
    } else {
      const l = b.virus?.load,
        col = l === undefined ? C.cyan : LOADS[l].color
      line(c, [-32, 0, 0, 0], col + '75', 3)
      if (l === 1) {
        for (const x of [0, -8]) line(c, [x - 4, -6, x + 3, 0, x - 4, 6], col, 4)
      } else if (l === 2) poly(c, [13, 0, -3, -6, -14, 0, -3, 6], W, col, 2.5)
      else if (l === 3) {
        arc(c, 0, 0, 7, col, 0)
        arc(c, 0, 0, 4, K, 0)
        box(c, -11, -1, 16, 2, W)
      } else {
        poly(c, [10, 0, -3, -5, -18, 0, -3, 5], K, col, 2)
        box(c, -11, -1, 16, 2, col)
      }
    }
    c.restore()
  }
}
