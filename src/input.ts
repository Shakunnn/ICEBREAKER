import { PLAYER, type Load } from './config'
import { angle, dist2, type Controls, type Point } from './entities'
import { assistedAim } from './ai'
import { hit, menuItems, rotated, toArena, ui } from './layout'
import type { Game } from './game'
import type { Synth } from './audio'
import { savePrefs, type Prefs } from './storage'

export type Stick = { id: number; center: Point; x: number; y: number }
export class Input {
  touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches
  pointer = { x: 832, y: 251 }
  over = false
  keys = new Set<string>()
  left?: Stick
  right?: Stick
  private selected = 0
  private keyboard = true
  private held = false
  private tap = false
  private dash = false
  private lastWheel = -Infinity
  private tapAim?: number
  constructor(
    private canvas: HTMLCanvasElement,
    private game: Game,
    private audio: Synth,
    private prefs: Prefs,
  ) {
    window.addEventListener('keydown', this.key)
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('blur', () => {
      this.clear()
      if (game.phase === 'play') this.act('pause')
    })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.clear()
        if (game.phase === 'play') this.act('pause')
      }
    })
    canvas.addEventListener('pointerdown', this.down)
    canvas.addEventListener('pointermove', this.move)
    canvas.addEventListener('pointerup', this.up)
    canvas.addEventListener('pointercancel', this.up)
    canvas.addEventListener('lostpointercapture', this.up)
    canvas.addEventListener('pointerleave', () => {
      this.over = false
    })
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        if (Math.abs(e.deltaY) > 0 && e.timeStamp - this.lastWheel > 105) {
          this.cycle(Math.sign(e.deltaY))
          this.lastWheel = e.timeStamp
        }
      },
      { passive: false },
    )
  }
  private clear() {
    this.held = this.tap = this.dash = false
    this.tapAim = undefined
    this.keys.clear()
    this.left = this.right = undefined
  }
  private cycle(d: number) {
    this.game.select(((this.game.player.load + d + 4) % 4) as Load)
  }
  private act(action: string) {
    const g = this.game
    if (['home', 'back', 'settings', 'campaign', 'endless', 'continue'].includes(action)) {
      this.clear()
      this.selected = 0
      this.keyboard = true
      this.audio.play('swap')
      if (action === 'home' || action === 'back') g.home()
      else if (action === 'settings') g.phase = 'settings'
      else if (action === 'continue') g.resumeRun()
      else g.restart(action === 'endless')
      return
    }
    if (action === 'pause') {
      this.selected = 0
      this.keyboard = true
      this.clear()
      g.pause()
    }
    if (action === 'dash') this.dash = true
    if (action === 'retry' || action === 'mode') {
      this.clear()
      g.restart(action === 'mode' ? !g.endless : g.endless)
    }
    if (action.startsWith('card')) {
      this.clear()
      g.choose(Number(action.at(-1)))
    }
    if (action.startsWith('load')) g.select(Number(action.at(-1)) as Load)
    if (action === 'mute' || action.startsWith('toggle')) {
      const field = action === 'mute' ? 'muted' : (['muted', 'shake', 'lowFlash'] as const)[Number(action.at(-1))]
      this.prefs[field] = !this.prefs[field]
      savePrefs(this.prefs)
      this.audio.mute(this.prefs.muted)
      this.audio.play('swap')
    }
  }
  private key = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const code = e.code,
      g = this.game
    if (['Space', 'Escape', 'ShiftLeft', 'ShiftRight'].includes(code)) e.preventDefault()
    if (e.repeat) return
    this.audio.unlock()
    const items = menuItems(g.phase, g.suspended)
    if (
      items.length &&
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter', 'Space'].includes(code)
    ) {
      e.preventDefault()
      const i = Math.max(
        0,
        items.findIndex((item) => item.action === this.focus()),
      )
      if (code === 'Enter' || code === 'Space') {
        this.act(items[i].action)
      } else {
        const step = code === 'ArrowUp' || code === 'ArrowLeft' || (code === 'Tab' && e.shiftKey) ? -1 : 1
        const across = g.phase === 'pause' && (code === 'ArrowLeft' || code === 'ArrowRight')
        this.selected = across ? (i + 3) % 6 : (i + step + items.length) % items.length
        this.keyboard = true
        this.audio.play('swap')
      }
      return
    }
    if (code === 'Escape' && g.phase === 'settings') this.act('back')
    else if (code === 'Escape' && g.phase === 'menu' && g.suspended) this.act('continue')
    else if (code === 'Escape' && (g.phase === 'win' || g.phase === 'loss')) this.act('home')
    else if (code === 'KeyM') this.act('mute')
    else if (code === 'Escape' || code === 'KeyP') this.act('pause')
    else if (code === 'KeyR' && ['loss', 'win', 'pause'].includes(g.phase)) this.act('retry')
    else if (code === 'Enter' && ['win', 'loss'].includes(g.phase)) this.act('retry')
    else if (/^Digit[1-4]$/.test(code))
      this.act((g.phase === 'upgrade' ? 'card' : 'load') + (Number(code.at(-1)) - 1))
    else if (g.phase === 'play' || g.phase === 'ready') {
      this.keys.add(code)
      if (code === 'KeyE' || code === 'KeyQ') this.cycle(code === 'KeyE' ? 1 : -1)
      if (code === 'Space' || code.startsWith('Shift')) this.dash = true
    }
  }
  private pos(e: PointerEvent) {
    return toArena(e.clientX, e.clientY, this.canvas.getBoundingClientRect(), rotated())
  }
  private down = (e: PointerEvent) => {
    e.preventDefault()
    if (e.button !== 0) return
    this.audio.unlock()
    this.canvas.setPointerCapture(e.pointerId)
    this.touch = e.pointerType === 'touch'
    const p = this.pos(e),
      g = this.game,
      action = hit(p, g.phase, this.touch, g.suspended)
    if (action) {
      this.act(action)
      return
    }
    if ((g.phase !== 'play' && g.phase !== 'ready') || p.y < 72 || p.y > 624) return
    if (!this.touch) {
      this.over = true
      this.pointer = p
      this.held = this.tap = true
      return
    }
    const side = p.x < 640 ? 'left' : 'right'
    if (this[side]) return
    const center = dist2(ui[side], p) < 90 * 90 ? ui[side] : p
    this[side] = { center, id: e.pointerId, x: p.x - center.x, y: p.y - center.y }
    if (side === 'right') {
      this.tap = true
      this.tapAim = this.touchAim(this.right!)
    }
  }
  private move = (e: PointerEvent) => {
    const p = this.pos(e)
    if (e.pointerType !== 'touch') {
      this.keyboard = false
      this.pointer = p
      this.over = true
      this.touch = false
      return
    }
    for (const stick of [this.left, this.right])
      if (stick?.id === e.pointerId) {
        stick.x = p.x - stick.center.x
        stick.y = p.y - stick.center.y
      }
  }
  private up = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') this.held = false
    if (this.left?.id === e.pointerId) this.left = undefined
    if (this.right?.id === e.pointerId) this.right = undefined
  }
  hover() {
    return this.over && !this.touch ? hit(this.pointer, this.game.phase, false, this.game.suspended) : ''
  }
  focus() {
    const entries = menuItems(this.game.phase, this.game.suspended)
    const hover = this.keyboard ? '' : this.hover()
    return entries.some((item) => item.action === hover)
      ? hover
      : (entries[this.selected]?.action ?? entries[0]?.action ?? '')
  }
  private touchAim(r: Stick) {
    const g = this.game,
      p = g.player
    if (Math.hypot(r.x, r.y) > 9) return assistedAim(p, Math.atan2(r.y, r.x), g.enemies, PLAYER.touchAssist)
    let best = Infinity,
      aim = p.angle
    for (const e of g.enemies)
      if (!e.ally && dist2(e, p) < best) {
        best = dist2(e, p)
        aim = angle(p, e)
      }
    return aim
  }
  sample(): Controls {
    const p = this.game.player,
      down = (s: string) => Number(this.keys.has('Key' + s))
    const l = this.left,
      r = this.right
    const aim = this.touch ? (r ? this.touchAim(r) : (this.tapAim ?? p.angle)) : angle(p, this.pointer)
    const c = {
      mx: l ? l.x / 43 : down('D') - down('A'),
      my: l ? l.y / 43 : down('S') - down('W'),
      aim,
      fire: this.held || this.tap || !!r,
      dash: this.dash,
    }
    this.tap = this.dash = false
    this.tapAim = undefined
    return c
  }
}
