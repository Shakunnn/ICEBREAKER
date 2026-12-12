import { brand } from './brand'
import { pauseMenu } from './menus'
import { COLOR as C, LOADS, SECTORS } from '../config'
import type { Game } from '../game'
import type { Input, Stick } from '../input'
import type { Prefs } from '../storage'
import { ui, type Rect } from '../layout'
import { arc, box, clock, label, line, local, ngon, pad, panel, poly, stripe, type Ctx } from './pen'
import { TAU } from '../entities'
import { RARITY } from '../upgrades'

const K = C.ink,
  W = C.paper,
  G = C.muted,
  B = '#C7D0DB',
  R = C.link
function icon(c: Ctx, i: number, x: number, y: number, col: string, s = 1) {
  local(c, x, y, 0, s)
  if (i === 0) {
    poly(c, [1, -16, 11, -16, 3, -4, 13, -4, -5, 17, -2, 3, -12, 3], col)
    line(c, [-2, -13, -13, -7, -13, -2], col, 2)
    line(c, [4, 13, 13, 8, 13, 3], col, 2)
  } else if (i === 1) {
    for (let j = 0; j < 2; j++) {
      poly(c, [-15, -1, -15, -5, -8, -12, 4, -12, 4, -17, 15, -10, 4, -2, 4, -7, -6, -7, -12, -1], col)
      c.rotate(Math.PI)
    }
  } else if (i === 2) {
    for (let j = 0; j < 6; j++) {
      line(c, [0, 0, 0, -16], col, 2.8)
      line(c, [-5, -12, 0, -8, 5, -12], col, 2.3)
      c.rotate(Math.PI / 3)
    }
  } else {
    poly(c, [0, -17, -10, 1, -10, 7, -6, 13, 0, 16, 6, 13, 10, 7, 10, 1], col)
    poly(c, [0, -5, -5, 5, 0, 11, 5, 5], W)
    line(c, [-9, -11, -15, -1, -15, 7], col, 2)
    line(c, [9, -11, 15, -1, 15, 7], col, 2)
  }
  c.restore()
}
function top(c: Ctx, g: Game, prefs: Prefs, h: string) {
  box(c, 0, 0, 1280, 72, W)
  box(c, 0, 70, 1280, 2, K)
  brand(c)
  for (const x of [282, 462, 600, 788, 942, 1130]) box(c, x, 17, 1, 36, '#D3DAE2')
  label(c, 'SECTOR', 305, 26, 13, G, 800, 'left', 1.5)
  label(c, pad(g.index + 1), 385, 26, 23, K, 900)
  label(c, g.endless ? '/ ∞' : '/ 06', 418, 28, 13, G, 700)
  for (let i = 0; i < SECTORS.length; i++)
    box(c, 305 + i * 22.5, 45, 19, 6, i <= g.level.number ? C.cyan : '#DFE5EC')
  local(c, 497, 35, Math.PI / 4)
  box(c, -9, -9, 18, 18, W, C.red, 2)
  box(c, -4, -4, 8, 8, C.red)
  c.restore()
  label(c, 'HOSTILES', 520, 24, 11, G, 700, 'left', 1)
  label(c, pad(g.remaining), 520, 45, 22, K, 900)
  local(c, 634, 35)
  arc(c, 0, 0, 11, K, 1.8)
  line(c, [0, -7, 0, 0, 6, 3], K, 2)
  box(c, -4, -16, 8, 2, K)
  c.restore()
  label(c, 'RUN TIME', 658, 24, 11, G, 700, 'left', 1)
  label(c, clock(g.elapsed), 658, 45, 21, K, 800, 'left', 1)
  ngon(c, 821, 35, 14, 6, Math.PI / 6, '#FFF6E4', C.gold, 2)
  label(c, 'C', 822, 36, 17, C.gold, 900, 'center')
  label(c, 'CREDITS', 846, 24, 11, G, 700, 'left', 1)
  label(c, pad(g.credits, 4), 846, 45, 21, K, 900)
  label(c, 'SCORE', 967, 24, 11, G, 700, 'left', 1)
  label(c, pad(g.score, 7), 966, 45, 24, K, 900, 'left', 2.5)
  for (const mode of ['mute', 'pause'] as const) {
    if (mode === 'pause' && !['play', 'ready', 'pause'].includes(g.phase)) continue
    const { x, y, w, h: height } = ui[mode],
      active = h === mode
    panel(c, x, y, w, height, active ? K : W, active ? K : B, 1, 6)
    const col = active ? W : K
    local(c, x + w / 2, 35)
    if (mode === 'pause') {
      if (g.phase === 'pause') poly(c, [-7, -11, 10, 0, -7, 11], col)
      else {
        box(c, -8, -10, 5, 20, col)
        box(c, 3, -10, 5, 20, col)
      }
    } else {
      poly(c, [-12, -4, -7, -4, -1, -10, -1, 10, -7, 4, -12, 4], col)
      if (prefs.muted) {
        line(c, [3, -5, 12, 5], R, 2.5)
        line(c, [12, -5, 3, 5], R, 2.5)
      } else for (const r of [8, 13]) arc(c, -2, 0, r, col, 2, -0.83, 0.83)
    }
    c.restore()
  }
}
function dashIcon(c: Ctx, x: number, y: number, col: string) {
  for (let i = 0; i < 2; i++) {
    local(c, x + i * 7, y)
    poly(c, [-4, -6, 1, -6, 6, 0, 1, 6, -4, 6, 1, 0], col)
    c.restore()
  }
}
function bottom(c: Ctx, g: Game, h: string) {
  const p = g.player
  box(c, 0, 623, 1280, 97, W)
  box(c, 0, 623, 1280, 2, K)
  box(c, 288, 639, 1, 66, B)
  box(c, 942, 639, 1, 66, B)
  box(c, 25, 647, 16, 6, K)
  box(c, 30, 642, 6, 16, K)
  label(c, 'INTEGRITY', 51, 651, 14, K, 800, 'left', 1)
  label(c, String(Math.ceil(p.hp)), 207, 650, 22, K, 900, 'right')
  label(c, '/ ' + g.stats.hp, 262, 652, 13, G, 600, 'right')
  const pct = p.hp / g.stats.hp
  for (let i = 0; i < 12; i++) {
    const x = 25 + i * 20
    box(c, x, 666, 17, 13, '#E3E9EF')
    box(c, x, 666, 17 * Math.max(0, Math.min(1, pct * 12 - i)), 13, pct < 0.3 ? R : C.cyan)
  }
  dashIcon(c, 29, 697, K)
  label(c, 'DASH', 53, 698, 12, K, 800, 'left', 1)
  const cd = Math.max(0, p.dashCD)
  box(c, 101, 695, 105, 4, C.grid)
  box(c, 101, 695, 105 * (1 - cd / g.stats.dash), 4, K)
  label(c, cd ? cd.toFixed(1) + 's' : 'READY', 263, 698, 11, cd ? G : K, 700, 'right', 1)
  LOADS.forEach((l, i) => {
    const { x, y, w, h: height } = ui.load(i),
      on = i === p.load,
      a = l.color,
      remain = p.cds[i]
    panel(
      c,
      x,
      y,
      w,
      height,
      on ? K : h === 'load' + i ? a + '12' : W,
      on ? K : h === 'load' + i ? a : B,
      on ? 2 : 1,
      8,
    )
    if (on) {
      poly(c, [x + w / 2 - 5, y - 6, x + w / 2, y - 11, x + w / 2 + 5, y - 6], a)
      box(c, x + 1, y, 4, 41, a)
    }
    const col = on ? W : K
    box(c, x + 12, y + 9, 17, 16, on ? a : '#EFF3F7')
    label(c, String(i + 1), x + 20.5, y + 17.5, 12, col, 800, 'center')
    icon(c, i, x + 32, y + 39, a, 0.82)
    label(c, l.name, x + 56, y + 25, 14, col, 900, 'left', 0.25)
    label(c, remain ? remain.toFixed(1) + 's' : 'READY', x + 56, y + 43, 11, on ? '#CAD3DE' : G, 600, 'left', 1)
    box(c, x + 12, y + 56, w - 24, 3, on ? '#465269' : C.grid)
    box(c, x + 12, y + 56, (w - 24) * (1 - remain / (l.cd * g.stats.cd)), 3, a)
  })
  label(c, '>_', 963, 646, 15, K, 900)
  label(c, 'SYS.LOG', 988, 646, 12, K, 900, 'left', 1.4)
  stripe(c, 1062, 642, 190, 7, '#DCE3EB', 6)
  g.fx.logs
    .slice(0, 3)
    .reverse()
    .forEach((l, i) => {
      c.globalAlpha = 0.62 + 0.19 * i
      label(c, clock(l.time), 964, 666 + i * 17, 11, G, 500)
      label(c, '› ' + l.text, 1011, 666 + i * 17, 11.5, l.color, 700)
      c.globalAlpha = 1
    })
}
function instructions(c: Ctx) {
  const keys = [
    ['WASD', 'MOVE', 50],
    ['LMB', 'FIRE', 40],
    ['SPACE', 'DASH', 56],
    ['Q / E', 'PAYLOAD', 54],
  ]
  let x = 379
  panel(c, 359, 564, 562, 40, '#FFFFFFF7', '#CBD4DF', 1, 7)
  for (const [name, desc, w] of keys as [string, string, number][]) {
    box(c, x, 574, w, 20, '#F6F9FC', '#C2CDD9')
    box(c, x, 594, w, 1.5, '#BAC5D0')
    label(c, name, x + w / 2, 585, 12, K, 800, 'center', 0.5)
    label(c, desc, x + w + 10, 585, 12, '#475365', 800, 'left', 0.9)
    x += w + 80
  }
}
function stick(c: Ctx, anchor: { x: number; y: number }, s: Stick | undefined, name: string) {
  const p = s?.center ?? anchor,
    d = Math.max(1, Math.hypot(s?.x ?? 0, s?.y ?? 0) / 55)
  local(c, p.x, p.y)
  arc(c, 0, 0, 76, '#FFFFFF68', 0)
  arc(c, 0, 0, 76, '#0A111F52', 2)
  for (let i = 0; i < 4; i++) {
    arc(c, 0, 0, 69, '#0A111F85', 4, 0.45, 1.12)
    c.rotate(Math.PI / 2)
  }
  arc(c, (s?.x ?? 0) / d, (s?.y ?? 0) / d, 31, s ? '#00D2FFBB' : '#0A111F77', 0)
  if (!s) label(c, name, 0, 1, 15, W, 900, 'center')
  c.restore()
}
function mobile(c: Ctx, g: Game, input: Input) {
  stick(c, ui.left, input.left, 'MOVE')
  stick(c, ui.right, input.right, 'FIRE')
  const { x, y, r } = ui.dash
  arc(c, x, y, r, '#0A111FBB', 0)
  arc(c, x, y, r, C.cyan, 4, 0, TAU * (1 - Math.max(0, g.player.dashCD) / g.stats.dash))
  dashIcon(c, x - 4, y - 7, W)
  label(c, 'DASH', x, y + 13, 14, W, 800, 'center')
}
export function hud(c: Ctx, g: Game, prefs: Prefs, input: Input) {
  const hover = input.hover()
  top(c, g, prefs, hover)
  bottom(c, g, hover)
  const boss = g.enemies.find((e) => e.kind === 'boss')
  if (boss) {
    panel(c, 424, 85, 432, 45, K)
    label(c, 'WARDEN   //   PHASE 0' + (boss.phase + 1), 439, 101, 13, W, 800, 'left', 1)
    label(
      c,
      boss.sever > 0 ? 'LINK CUT' : boss.offline > 0 ? 'OFFLINE' : boss.infection > 0 ? 'INFECTED' : 'ROOT AI',
      839,
      101,
      12,
      boss.infection > 0 ? C.cyan : R,
      800,
      'right',
    )
    box(c, 439, 114, 400, 6, '#414B5A')
    box(c, 439, 114, (400 * boss.hp) / boss.maxHP, 6, R)
    for (let i = 1; i <= 2; i++) box(c, 439 + (400 * i) / 3, 114, 2, 6, K)
  }
  if (g.chainLife > 0) {
    const col = g.chainColor
    const avoid = g.player.y < 215 && Math.abs(g.player.x - 640) < 165
    local(c, 640, avoid ? 554 : boss ? 159 : 117, 0, 1 + Math.max(0, g.chainLife - 1.19) * 1.2)
    panel(c, -111, -22, 222, 44, '#FFFFFFF5', K, 1.5)
    if (g.chainLife > 1.21 && !prefs.lowFlash) label(c, 'CHAIN:', -96, 2, 16, C.cyan, 900)
    label(c, 'CHAIN:', -98, 1, 16, K, 900)
    label(c, g.chainNow + 'x', -24, 1, 28, col, 900)
    label(c, '×' + g.multiplier(g.chainNow).toFixed(2), 94, 2, 15, K, 900, 'right')
    if (g.chainNow >= 3 && g.chainLife > 0.7 && g.fx.waves.some((w) => w.kind === 'blast')) {
      box(c, -95, 22, 190, 17, K)
      label(c, 'OVERLOAD DETONATION', 0, 31, 11, W, 700, 'center', 1.4)
    }
    c.restore()
  }
  if (g.phase === 'pause') {
    pauseMenu(c, g, prefs, input)
    return
  }
  if (input.touch && (g.phase === 'play' || g.phase === 'ready')) mobile(c, g, input)
  else if (g.phase === 'ready') instructions(c)
  if (hover.startsWith('load')) {
    const i = Number(hover.at(-1)),
      l = LOADS[i],
      x = ui.load(i).x + 73
    panel(c, x - 153, 530, 306, 32, K)
    label(c, l.cn + '  /  ' + l.help, x, 547, 13, W, 700, 'center')
  }
  if (g.phase !== 'play' && g.phase !== 'ready') overlay(c, g, prefs, hover)
}
function upgradeGlyph(c: Ctx, title: string, a: string) {
  switch (title) {
    case 'BUFFER':
      box(c, -15, -5, 30, 10, a)
      box(c, -5, -15, 10, 30, a)
      return
    case 'BACKDOOR':
      icon(c, 1, 0, 0, a)
      return
    case 'COLD FRONT':
      icon(c, 2, 0, 0, a)
      return
    case 'LIFE TAP':
      icon(c, 3, 0, 0, a)
      return
    case 'KERNEL PANIC':
      icon(c, 0, 0, 0, a)
      return
    case 'FORK BOMB':
      for (const d of [-0.65, 0, 0.65]) {
        local(c, 0, 9, d)
        line(c, [0, 0, 0, -21], a, 3)
        poly(c, [-4, -18, 0, -26, 4, -18], a)
        c.restore()
      }
      return
    case 'MESH NET':
    case 'CHAIN REACTION':
      for (let i = 0; i < (title === 'MESH NET' ? 6 : 3); i++) {
        const theta = (i * TAU) / (title === 'MESH NET' ? 6 : 3)
        local(c, 0, 0, theta)
        line(c, [0, 0, 16, 0], a, 2)
        ngon(c, 16, 0, 4, 6, 0, a)
        c.restore()
      }
      ngon(c, 0, 0, 5, 6, 0, a)
      return
    case 'ZERO DAY':
      arc(c, 0, 0, 12, a, 2.5)
      arc(c, 0, 0, 5, a, 0)
      for (let i = 0; i < 4; i++) {
        line(c, [10, 0, 19, 0], a, 3)
        c.rotate(Math.PI / 2)
      }
      return
    case 'QUICK LOAD':
    case 'BLAST WAVE':
      for (let i = 1; i <= 3; i++)
        arc(c, 0, 0, 6 * i, a, 2.5, i * 1.9, i * 1.9 + (title === 'QUICK LOAD' ? 4.9 : TAU))
      return
    default:
      for (let i = -1; i <= 1; i++) {
        const x = i * 10,
          offset = title === 'GHOST WALK' ? i * 3 : 0
        line(c, [x - 6, -12 + offset, x + 4, offset, x - 6, 12 + offset], a, i === 1 ? 5 : 3)
      }
  }
}
function action(c: Ctx, r: Rect, text: string, on: boolean, primary = false) {
  const { x, y, w, h } = r
  panel(c, x, y, w, h, on ? C.cyan : primary ? K : W, K, 1.5)
  label(c, text, x + w / 2, y + h / 2 + 1, 16, on || !primary ? K : W, 800, 'center')
}
function overlay(c: Ctx, g: Game, prefs: Prefs, hover: string) {
  box(c, 0, 72, 1280, 551, '#F3F7FBD9')
  if (g.phase === 'upgrade') {
    label(c, 'SECTOR ' + pad(g.index + 1) + '   /   CLEARED', 640, 148, 15, G, 800, 'center', 2)
    label(c, 'SELECT UPGRADE', 640, 193, 35, K, 900, 'center', 3)
    g.cards.forEach((u, i) => {
      const { x, y, w, h } = ui.card(i),
        on = hover === 'card' + i,
        accent = [C.ice, C.purple, R][u.rank]
      panel(c, x + 5, y + 6, w, h, '#0A111F1C')
      panel(c, x, y, w, h, on ? K : W, on ? accent : K, 2, 15)
      const col = on ? W : K
      box(c, x + 1, y + 1, 94, 5, accent)
      label(c, '[ ' + (i + 1) + ' ]', x + 21, y + 32, 16, col, 800)
      label(c, RARITY[u.rank], x + w - 22, y + 32, 14, on ? W : accent, 900, 'right', 2)
      local(c, x + w / 2, y + 92)
      ngon(c, 0, 0, 36, 6, Math.PI / 6, accent + '0B', accent, 2)
      for (let j = 0; j <= u.rank; j++) box(c, (j - u.rank / 2) * 10 - 3, 40, 6, 3, accent)
      upgradeGlyph(c, u.title, accent)
      c.restore()
      label(c, u.title, x + w / 2, y + 150, 20, col, 900, 'center', 0.5)
      label(c, u.name + '   LV.' + ((g.ranks.get(u.title) ?? 0) + 1), x + w / 2, y + 182, 15, col, 700, 'center')
      label(c, u.desc, x + w / 2, y + 220, 15, col, 600, 'center')
    })
    label(c, '选择一项升级，立即进入下一扇区   /   1   2   3', 640, 542, 15, K, 700, 'center')
    return
  }
  panel(c, 323, 128, 634, 460, '#0A111F1F')
  panel(c, 316, 121, 634, 460, W, K, 2, 18)
  box(c, 317, 122, 180, 6, g.phase === 'loss' ? R : C.cyan)
  const win = g.phase === 'win'
  label(c, win ? 'SYSTEM BREACHED' : 'SIGNAL LOST', 640, 177, 34, win ? K : R, 900, 'center', 2)
  label(
    c,
    (win ? '入侵完成' : '连接中断') + '    //    ' + (g.endless ? 'ENDLESS' : 'SECTOR') + ' ' + pad(g.index + 1),
    640,
    217,
    15,
    G,
    700,
    'center',
  )
  line(c, [365, 245, 915, 245], B)
  const items = [
    ['得分  SCORE', g.score],
    ['最高分  BEST', Math.max(prefs.high, g.score)],
    ['用时  TIME', clock(g.elapsed)],
    ['击杀  KILLS', g.kills],
    ['最长传染链  MAX CHAIN', g.bestChain + 'x'],
    ['信用点  CREDITS', g.credits],
    ['承伤  DAMAGE TAKEN', g.taken],
  ]
  items.forEach(([s, n], i) => {
    label(c, String(s), 373, 271 + i * 32, 15, i ? G : K)
    label(c, String(n), 904, 271 + i * 32, i ? 17 : 22, K, 900, 'right')
  })
  action(c, ui.retry, '重新连接   RETRY', hover === 'retry', true)
  action(c, ui.mode, g.endless ? '战役   CAMPAIGN' : '无尽模式   ENDLESS', hover === 'mode')
  action(c, ui.resultHome, '返回主菜单   MENU', hover === 'home')
}
