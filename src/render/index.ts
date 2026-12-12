import { COLOR as C, VIEW } from '../config'
import { TAU } from '../entities'
import type { Game } from '../game'
import type { Input } from '../input'
import { rotated } from '../layout'
import type { Prefs } from '../storage'
import { arc, box, label, line, local, ngon, poly, ticks, type Ctx } from './pen'
import { field, floor } from './field'
import { enemy, player, shots, wings } from './units'
import { startMenu } from './menus'
import { hud } from './hud'

const canvas = () => document.createElement('canvas')
function scorch() {
  const tile = canvas()
  tile.width = tile.height = 184
  const c = tile.getContext('2d')!
  local(c, 92, 92)
  for (let j = 0; j < 52; j++) {
    const x = (Math.random() - 0.5) * 120,
      y = (Math.random() - 0.5) * 100
    box(c, x, y, Math.random() * 19 + 1, Math.random() * 5 + 1, '#0D0D118F')
  }
  for (let j = 0; j < 17; j++) {
    const r = 35 + Math.random() * 52
    poly(c, [0, -14, r, 1, 7, 10], '#0D0D11B0')
    c.rotate(2.4)
  }
  c.restore()
  return tile
}
export class Renderer {
  private ctx: Ctx
  private bg = canvas()
  private ash = scorch()
  private scale = 1
  private time = 0
  constructor(private screen: HTMLCanvasElement) {
    this.ctx = screen.getContext('2d', { alpha: false })!
    this.resize()
    window.addEventListener('resize', this.resize)
  }
  private resize = () => {
    const flip = rotated(),
      w = flip ? innerHeight : innerWidth,
      h = flip ? innerWidth : innerHeight
    const scale = Math.min(w / VIEW.w, h / VIEW.h)
    const screen = this.screen
    screen.style.width = VIEW.w * scale + 'px'
    screen.style.height = VIEW.h * scale + 'px'
    screen.style.transform = 'translate(-50%, -50%)' + (flip ? ' rotate(90deg)' : '')
    this.scale = Math.min(2.5, Math.max(1, scale * devicePixelRatio))
    screen.width = this.bg.width = Math.round(VIEW.w * this.scale)
    screen.height = this.bg.height = Math.round(VIEW.h * this.scale)
    const base = this.bg.getContext('2d')!
    base.scale(this.scale, this.scale)
    floor(base)
  }
  frame(g: Game, input: Input, prefs: Prefs, dt: number) {
    const c = this.ctx,
      f = g.fx,
      s = this.scale
    const active = g.phase === 'play' || g.phase === 'ready'
    if (active || g.phase === 'menu') this.time += dt
    const t = this.time
    this.screen.style.cursor = input.hover()
      ? 'pointer'
      : active && input.pointer.y > 73 && input.pointer.y < 623
        ? 'none'
        : 'default'
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.drawImage(this.bg, 0, 0)
    c.scale(s, s)
    if (g.phase === 'menu' || g.phase === 'settings') {
      startMenu(c, g, input, prefs, t)
      return
    }
    c.save()
    c.beginPath()
    c.rect(0, 72, 1280, 551)
    c.clip()
    if (prefs.shake && active && f.shake > 0)
      c.translate((Math.random() * 2 - 1) * f.shake, (Math.random() * 2 - 1) * f.shake)
    for (const m of f.marks) {
      local(c, m.x, m.y, m.angle)
      c.globalAlpha = Math.min(0.53, m.life * 0.16)
      c.drawImage(this.ash, -m.r, -m.r, m.r * 2, m.r * 2)
      c.restore()
    }
    field(c, g, t)
    for (const w of f.waves) {
      const u = w.left / w.total,
        r = w.r * (1 - u * u)
      local(c, w.x, w.y, w.a)
      c.globalAlpha = Math.min(1, u * 1.8)
      switch (w.kind) {
        case 'trail':
          c.globalAlpha = u * 0.28
          wings(c, true)
          break
        case 'blast':
          arc(c, 0, 0, r, C.black, 3 + 7 * u)
          arc(c, 0, 0, r * 0.86, w.color, 3)
          ngon(c, 0, 0, r * 0.9, 10, u, '#FF1E4512', C.paper, 3)
          ticks(c, r * 0.94, 14, w.color, 15 * u, 3)
          break
        case 'ice':
          ngon(c, 0, 0, r, 6, 0, '#89F2FF22', w.color, 3)
          ticks(c, r, 6, C.ice, 12, 2)
          break
        case 'hack':
          for (let i = 0; i < 2; i++) {
            arc(c, 0, 0, r, w.color, 3, 0.2, 2.6)
            poly(c, [-r * 0.86 - 7, r * 0.5, -r * 0.86 + 7, r * 0.5, -r * 0.86, r * 0.5 - 9], w.color)
            c.rotate(Math.PI)
          }
          break
        case 'portal':
          c.rotate(u * 2)
          ngon(c, 0, 0, r, 8, 0, '#FF004009', w.color, 1)
          ticks(c, r, 16, C.black, 6, 3)
          arc(c, 0, 0, r * 0.7, w.color, 2)
          break
        case 'cut':
          line(c, [-r, 20, r, -20], C.red, 5)
          line(c, [-r, -20, r, 20], C.black, 4)
          break
        default:
          arc(c, 0, 0, r, w.color, 2.7)
      }
      c.restore()
    }
    for (const b of f.beams) {
      const p = g.player,
        z = 1 - b.left / 0.38,
        x = b.start.x + (p.x - b.start.x) * z,
        y = b.start.y + (p.y - b.start.y) * z
      line(c, [b.start.x, b.start.y, p.x, p.y], '#D9770670', 2)
      line(c, [x, y, p.x, p.y], C.gold, 1.5)
      ngon(c, x, y, 7, 4, 0, C.gold, C.black, 2)
    }
    for (const e of g.enemies) enemy(c, e, g, t)
    shots(c, g)
    const p = g.player,
      aim = input.pointer
    if (!input.touch && active && aim.y > 75 && aim.y < 623) {
      if (g.phase === 'ready') {
        c.setLineDash([5, 6])
        line(c, [p.x, p.y, aim.x, aim.y], '#00B4D8AB', 1.6)
        c.setLineDash([])
      }
      local(c, aim.x, aim.y)
      for (let i = 0; i < 4; i++) {
        arc(c, 0, 0, 15, C.ink, 1.8, 0.2, 1.37)
        line(c, [10, 0, 22, 0], C.ink, 1.6)
        c.rotate(TAU / 4)
      }
      box(c, -2, -2, 4, 4, C.red)
      c.restore()
    }
    player(c, g, t, Math.abs(p.vx) + Math.abs(p.vy) < 1)
    const pool = f.particles
    for (let i = 0; i < pool.count; i++) {
      const a = pool.items[i],
        size = a.size
      local(c, a.x, a.y, a.angle)
      c.globalAlpha = Math.min(1, a.life * 5)
      poly(c, [-size, -size * 0.35, size * 1.4, 0, 0, size * 0.73, -size * 0.7, size * 0.5], a.color)
      c.restore()
    }
    for (const l of f.labels) {
      const y = l.y - 24 - (0.92 - l.left) * 36,
        size = l.big ? 20 : 14
      c.globalAlpha = Math.min(1, l.left * 4)
      if (!prefs.lowFlash && l.left > 0.78) label(c, l.text, l.x + 3, y - 1, size, C.cyan, 900, 'center')
      label(c, l.text, l.x - 1, y - 1, size, C.paper, 900, 'center')
      label(c, l.text, l.x, y, size, l.color, 900, 'center')
    }
    c.globalAlpha = 1
    if (!prefs.lowFlash && active && f.shift > 0) {
      for (let i = 0; i < 3; i++) {
        const y = 90 + Math.random() * 500,
          h = 2 + Math.random() * 12
        c.drawImage(this.screen, 0, y * s, this.screen.width, h * s, (Math.random() - 0.5) * 22, y, 1280, h)
      }
      if (f.invert > 0) {
        c.globalCompositeOperation = 'difference'
        box(c, 0, 0, 1280, 720, '#FFFFFFC4')
        c.globalCompositeOperation = 'source-over'
      }
    }
    if (f.hurt > 0) {
      c.globalAlpha = Math.min(1, f.hurt * 6)
      if (!prefs.lowFlash) {
        c.globalCompositeOperation = 'multiply'
        box(c, 0, 0, 1280, 720, '#FF10451A')
        c.globalCompositeOperation = 'source-over'
        arc(c, p.x - 5, p.y, 40, '#FF0040A0', 4)
      }
      box(c, 0, 72, 1280, 5, C.red)
      box(c, 0, 618, 1280, 5, C.red)
      box(c, 0, 72, 5, 551, C.red)
      box(c, 1275, 72, 5, 551, C.red)
    }
    c.restore()
    hud(c, g, prefs, input)
  }
}
