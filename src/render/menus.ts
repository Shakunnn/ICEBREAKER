import { COLOR as C } from '../config'
import type { Game } from '../game'
import type { Input } from '../input'
import type { Prefs } from '../storage'
import { menuItems, ui, type Rect } from '../layout'
import { TAU } from '../entities'
import {
  arc,
  box,
  brackets,
  clock,
  label,
  line,
  local,
  ngon,
  pad,
  panel,
  poly,
  stripe,
  ticks,
  type Ctx,
} from './pen'
import { wordmark } from './brand'

const K = C.ink,
  W = C.paper,
  A = C.cyan,
  G = C.muted,
  B = '#C7D2DE'
const names: Record<string, [string, string]> = {
  campaign: ['开始战役', 'CAMPAIGN'],
  endless: ['无尽模式', 'ENDLESS'],
  settings: ['设置与操作', 'SETTINGS'],
  continue: ['继续游戏', 'CONTINUE'],
  pause: ['继续游戏', 'RESUME'],
  retry: ['重新开始', 'RESTART'],
  home: ['返回主菜单', 'MAIN MENU'],
  back: ['返回', 'BACK'],
}

function glyph(c: Ctx, action: string, col: string) {
  switch (action) {
    case 'endless':
      c.beginPath()
      for (let i = 0; i <= 64; i++) {
        const f = (TAU * i) / 64
        c.lineTo(15 * Math.cos(f), 7 * Math.sin(2 * f))
      }
      c.strokeStyle = col
      c.lineWidth = 3.2
      c.stroke()
      break
    case 'settings':
      for (let j = -1; j <= 1; j++) {
        const x = j === 0 ? 5 : -5
        line(c, [-12, j * 8, 12, j * 8], col, 2.4)
        box(c, x - 2.5, j * 8 - 3.5, 5, 7, col)
      }
      break
    case 'retry':
      arc(c, 0, 0, 11, col, 3, -Math.PI / 2, 3.4)
      poly(c, [0, -17, 9, -11, 0, -5], col)
      break
    case 'home':
    case 'back':
      line(c, [0, -10, -11, 0, 0, 10], col, 3)
      line(c, [-11, 0, 12, 0], col, 3)
      break
    default:
      poly(c, [-7, -12, 12, 0, -7, 12], col)
  }
}
function button(c: Ctx, area: Rect, action: string, focus: string) {
  const { x, y, w, h } = area,
    on = action === focus
  const [title, en] = names[action],
    color = on ? W : K
  panel(c, x, y, w, h, on ? K : W, on ? K : B, 1.5, 10)
  if (on) box(c, x - 7, y, 4, h - 10, A)
  local(c, x + 34, y + h / 2)
  glyph(c, action, on ? A : K)
  c.restore()
  label(c, title, x + 68, y + h / 2 + 1, 20, color, 800)
  if (w > 250) label(c, en, x + w - 53, y + h / 2 + 1, 13, on ? A : G, 700, 'right', 1.5)
  line(c, [x + w - 32, y + h / 2 - 6, x + w - 26, y + h / 2, x + w - 32, y + h / 2 + 6], on ? A : G, 2)
}
function switches(c: Ctx, p: Prefs, focus: string) {
  const rows = [
    ['静音', 'MUTE'],
    ['屏幕震动', 'SHAKE'],
    ['低闪烁', 'LOW FLASH'],
  ]
  const states = [p.muted, p.shake, p.lowFlash]
  rows.forEach(([title, en], i) => {
    const { x, y, w, h } = ui.toggle(i),
      on = states[i],
      selected = focus === 'toggle' + i
    panel(c, x, y, w, h, selected ? '#E5FAFF' : '#F6F9FC', selected ? K : B, selected ? 2 : 1)
    label(c, title, x + 18, y + 31, 18, K, 800)
    label(c, en, x + 117, y + 31, 13, G, 700, 'left', 1)
    box(c, x + w - 79, y + 16, 61, 28, on ? K : '#DCE3EB')
    box(c, x + w - 75 + (on ? 33 : 0), y + 20, 20, 20, on ? A : W)
    label(c, on ? 'ON' : 'OFF', x + w - (on ? 60 : 37), y + 31, 12, on ? W : G, 800, 'center')
  })
}

// Enlarged, articulated facets of the player wing on the launch screen.
function airframe(c: Ctx, t: number) {
  local(c, 929, 342 + 4 * Math.sin(t * 1.4))
  for (const r of [192, 224, 233]) arc(c, 0, 0, r, '#CDD9E3', 1)
  local(c, 0, 0, t * 0.08)
  ticks(c, 225, 120, '#9BAEBF', 5, 1)
  ticks(c, 225, 12, K, 12, 2)
  for (let i = 0; i < 4; i++) {
    arc(c, 0, 0, 218, K, 2, 0.17, 0.56)
    arc(c, 0, 0, 221, A, 4, 0.57, 0.94)
    c.rotate(TAU / 4)
  }
  c.restore()
  line(c, [-273, 0, 273, 0], '#B7C6D4')
  line(c, [0, -245, 0, 240], '#B7C6D4')
  for (const [x, y] of [
    [-206, -85],
    [59, 215],
    [215, -58],
  ]) {
    local(c, x, y, t * 0.23)
    ngon(c, 0, 0, 10, 4, 0, W, C.link, 2)
    ngon(c, 0, 0, 5, 4, 0, C.link)
    c.restore()
  }
  local(c, 0, 0, -0.63)
  for (let i = 0; i < 54; i++) {
    const f = (i * 0.618 + t * 0.28) % 1
    const y = Math.sin(i * 72.4) * (18 + f * 70)
    const x = -119 - f * 260
    c.globalAlpha = 1 - f * f
    box(c, x, y, 3 + ((i * 17) % 41), i % 5 === 0 ? 6 : 2, i % 3 ? A : K)
  }
  c.globalAlpha = 1
  poly(c, [-100, -21, -377, 0, -100, 21], A)
  poly(c, [-112, -9, -319, 0, -112, 9], W)
  poly(c, [-123, -3, -232, 0, -123, 3], K)
  for (const sign of [1, -1]) {
    local(c, 0, 0)
    c.scale(1, sign)
    poly(c, [239, 0, -161, 157, -115, 58, -166, 0], K, W, 2)
    poly(c, [185, 10, -139, 134, -89, 58, -126, 29], A)
    poly(c, [178, 11, -81, 78, -139, 134, -89, 58, -126, 29], '#009FCB')
    poly(c, [159, 15, -77, 69, -47, 41], W)
    poly(c, [98, 33, -193, 176, -137, 96, -62, 63, -130, 133], K, W, 2)
    poly(c, [-63, 69, -181, 160, -135, 101], A)
    poly(c, [-43, 34, -164, 75, -121, 26], K, W, 2)
    poly(c, [-71, 34, -139, 56, -119, 36], '#43566A')
    poly(c, [-14, 32, -60, 61, -39, 39], K)
    line(c, [-139, 96, -165, 121, -182, 160], '#738598', 1)
    for (let i = 0; i < 4; i++) line(c, [-112 + 8 * i, 24, -117 + 8 * i, 34], W, 2)
    c.restore()
  }
  poly(c, [239, 0, -106, -24, -167, 0, -106, 24], K, W, 2)
  poly(c, [196, 0, -77, -17, -133, 0, -77, 17], '#253B50')
  poly(c, [196, 0, -133, 0, -77, 17], K)
  poly(c, [117, 0, -58, -12, -105, 0, -58, 12], A)
  poly(c, [95, 0, -77, 0, -58, -8], W)
  poly(c, [-136, -7, -162, 0, -136, 7], A)
  c.restore()
  c.restore()
  brackets(c, 1122, 201, 26, C.link, 2, 10)
  label(c, '01 / VECTOR', 1152, 154, 11, G, 700, 'right', 1)
  line(c, [990, 456, 1034, 500, 1166, 500], K, 1)
  box(c, 987, 453, 6, 6, A)
  label(c, 'IB–01   //   飞翼', 1166, 517, 13, K, 800, 'right', 1)
}
function footer(c: Ctx, input: Input) {
  line(c, [64, 636, 1216, 636], B)
  label(
    c,
    input.touch
      ? '轻触菜单选择模式    /    横握设备进行双摇杆操作'
      : '↑ ↓   选择     /     ENTER   确认     /     M   静音',
    66,
    669,
    15,
    G,
    700,
  )
  stripe(c, 1019, 662, 127, 12, B, 6)
  label(c, 'V.1.1', 1214, 669, 14, K, 800, 'right', 1)
}
export function startMenu(c: Ctx, g: Game, input: Input, prefs: Prefs, t: number) {
  box(c, 0, 0, 1280, 720, '#FFFFFF54')
  for (let i = 0; i < 3; i++) {
    const x = 66 + i * 10
    poly(c, [x, 53, x + 11, 30, x + 18, 30, x + 7, 53], i === 2 ? A : K)
  }
  label(c, 'ICEBREAKER   /   入侵终端', 121, 42, 15, K, 800, 'left', 1.5)
  label(c, '最高分  BEST', 1030, 42, 14, G, 700, 'right', 1)
  label(c, pad(prefs.high, 7), 1215, 42, 24, K, 900, 'right', 2)
  line(c, [64, 70, 1216, 70], B)
  footer(c, input)
  const focus = input.focus()
  if (g.phase === 'settings') {
    menuPanel(c, g, input, prefs)
    return
  }
  airframe(c, prefs.lowFlash ? 0 : t)
  box(c, 96, 140, 29, 4, A)
  label(c, '破 冰 者    /    VIRUS LINK', 140, 142, 15, G, 800, 'left', 2)
  wordmark(c, 102, 171, 3.24)
  label(c, '命中一个节点，感染整张网络。', 96, 270, 19, K, 700, 'left', 2)
  for (const item of menuItems(g.phase, g.suspended)) button(c, item.area, item.action, focus)
  const note = g.suspended
    ? '已暂停  /  扇区 ' + pad(g.index + 1) + '  ·  ' + clock(g.elapsed) + '   开新局将替换本局'
    : focus === 'endless'
      ? '循环攻入六个扇区，敌人逐轮增强。'
      : focus === 'settings'
        ? '查看操作方式，调整声音、震动与闪烁。'
        : '突破六个扇区，击败安全主管 WARDEN。'
  label(c, note, 96, g.suspended ? 595 : 589, 15, G, 600)
}
function menuPanel(c: Ctx, g: Game, input: Input, prefs: Prefs) {
  const paused = g.phase === 'pause',
    focus = input.focus()
  panel(c, 231, 134, 832, 454, '#0A111F20', undefined, 0, 22)
  panel(c, 224, 126, 832, 454, W, K, 2, 22)
  box(c, 224, 126, 200, 6, A)
  if (paused) {
    box(c, 270, 166, 8, 31, C.ice)
    box(c, 284, 166, 8, 31, C.ice)
  }
  label(c, paused ? 'SYSTEM PAUSED' : 'SETTINGS', paused ? 312 : 268, 184, 34, K, 900, 'left', 1.6)
  label(c, paused ? '游戏暂停' : '设置与操作', 1014, 184, 21, K, 800, 'right')
  line(c, [268, 222, 1014, 222], B)
  label(
    c,
    paused
      ? (g.endless ? '无尽' : '战役') + '   /   扇区 ' + pad(g.index + 1) + '     ' + clock(g.elapsed)
      : '操作指南   /   CONTROLS',
    268,
    257,
    16,
    K,
    800,
  )
  label(c, '偏好设置   /   OPTIONS', 672, 257, 16, K, 800)
  switches(c, prefs, focus)
  if (paused) {
    for (const item of menuItems('pause').slice(0, 3)) button(c, item.area, item.action, focus)
    label(c, '击杀 ' + g.kills + '    最长连锁 ' + g.bestChain + 'x', 268, 536, 15, G)
    label(c, input.touch ? '返回主菜单后可继续本局' : 'P / ESC  继续     R  重开', 1014, 536, 15, G, 700, 'right')
  } else {
    const bindings = input.touch
      ? ['左摇杆', '右摇杆', 'DASH', '底部载荷槽', '右上角暂停键']
      : ['W A S D', '鼠标左键', '空格 / Shift', '1–4 / Q E / 滚轮', 'P / Esc']
    bindings.forEach((key, i) => {
      label(c, ['移动', '瞄准射击', '冲刺穿墙', '切换载荷', '暂停'][i], 268, 313 + i * 39, 17, G, 700)
      label(c, key, 609, 313 + i * 39, 17, K, 800, 'right')
    })
    button(c, ui.back, 'back', focus)
    label(c, '设置自动保存', 1014, 537, 14, G, 700, 'right')
  }
}
export function pauseMenu(c: Ctx, g: Game, prefs: Prefs, input: Input) {
  box(c, 0, 72, 1280, 551, '#F0F5FACB')
  menuPanel(c, g, input, prefs)
}
