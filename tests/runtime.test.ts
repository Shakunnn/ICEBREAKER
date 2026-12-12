import test from 'node:test'
import assert from 'node:assert/strict'
import { build, createServer } from 'vite'
import { runInNewContext } from 'node:vm'
import { createServer as httpServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { Game } from '../src/game'
import { Input } from '../src/input'
import { Synth } from '../src/audio'
import { hit, toArena, ui } from '../src/layout'
import { loadPrefs, savePrefs } from '../src/storage'
import { VIEW } from '../src/config'
import { blankControls } from '../src/entities'
import { Renderer } from '../src/render'

Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: null })
class Events {
  handlers = new Map<string, (e: unknown) => void>()
  addEventListener(key: string, cb: (e: unknown) => void) {
    this.handlers.set(key, cb)
  }
  send(name: string, e: object) {
    this.handlers.get(name)!({ ...e, preventDefault() {} })
  }
}
class Screen extends Events {
  width = 0
  height = 0
  style = { width: '', height: '', transform: '', cursor: '' }
  labels: string[] = []
  depth = 0
  setPointerCapture() {}
  getBoundingClientRect() {
    const w = parseFloat(this.style.width),
      h = parseFloat(this.style.height)
    const [width, height] = this.style.transform.includes('rotate') ? [h, w] : [w, h]
    return { left: (innerWidth - width) / 2, top: (innerHeight - height) / 2, width, height }
  }
  getContext() {
    // Reject non-finite geometry and invalid paint state even with no display.
    const methods: Record<string, unknown> = {
      fillText: (s: string) => {
        this.labels.push(s)
      },
      createRadialGradient: () => ({ addColorStop() {} }),
      save: () => {
        this.depth++
      },
      restore: () => {
        assert.ok(--this.depth >= 0)
      },
      arc: (x: number, y: number, r: number) => {
        assert.ok(Number.isFinite(x + y + r) && r >= 0)
      },
    }
    return new Proxy(methods, {
      get: (m, key: string) =>
        m[key] ??
        ((...args: unknown[]) => {
          for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a))
        }),
    })
  }
}
function setup(width = 1280, height = 720, touch = false) {
  const win = new Events(),
    doc = new Events(),
    canvas = new Screen()
  Object.assign(globalThis, {
    window: win,
    document: Object.assign(doc, { createElement: () => new Screen() }),
    innerWidth: width,
    innerHeight: height,
    devicePixelRatio: touch ? 3 : 1,
    matchMedia: () => ({ matches: touch }),
  })
  const game = new Game(() => 0.4),
    prefs = { ...loadPrefs(), muted: true }
  const host = canvas as unknown as HTMLCanvasElement
  const input = new Input(host, game, new Synth(true), prefs),
    renderer = new Renderer(host)
  function draw() {
    canvas.labels = []
    renderer.frame(game, input, prefs, 1 / 60)
    assert.equal(canvas.depth, 0)
    return canvas.labels
  }
  function pointer(type: string, pointerId: number, x: number, y: number) {
    const r = canvas.getBoundingClientRect(),
      flip = canvas.style.transform.includes('rotate')
    const clientX = r.left + r.width * (flip ? 1 - y / 720 : x / 1280)
    const clientY = r.top + r.height * (flip ? x / 1280 : y / 720)
    canvas.send('pointer' + type, {
      button: 0,
      pointerId,
      clientX,
      clientY,
      pointerType: touch ? 'touch' : 'mouse',
    })
  }
  return { game, prefs, input, win, canvas, pointer, draw }
}
test('Vite dev middleware transforms the HTML entry and every TypeScript module in-process', async () => {
  const host = httpServer()
  const vite = await createServer({
    server: { middlewareMode: true, watch: null, hmr: { server: host } },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const html = await vite.transformIndexHtml('/', await readFile('index.html', 'utf8'))
    assert.match(html, /src="\/src\/main.ts"/)
    const pending = new Set(['/src/main.ts'])
    for (const url of pending) {
      const m = await vite.transformRequest(url)
      assert.ok(m?.code)
      for (const [, path] of m.code.matchAll(/from "([^"]+)"/g)) if (path.startsWith('/src/')) pending.add(path)
    }
    assert.ok(pending.size >= 15)
  } finally {
    await vite.close()
  }
})
test('mobile portrait and landscape fit, dual sticks track separate pointer IDs and dash concurrently', () => {
  for (const [w, h] of [
    [844, 390],
    [390, 844],
    [360, 800],
    [1024, 768],
    [1366, 768],
    [1920, 1080],
  ]) {
    const { draw, input, pointer, canvas, game } = setup(w, h, true)
    const bounds = canvas.getBoundingClientRect()
    assert.ok(bounds.left >= -0.01 && bounds.top >= -0.01)
    const aspect = Math.max(bounds.width, bounds.height) / Math.min(bounds.width, bounds.height)
    assert.ok(Math.abs(aspect - 16 / 9) < 0.001)
    const labels = draw()
    assert.ok(labels.includes('MOVE') && labels.includes('FIRE'))
    pointer('down', 1, 144, 496)
    pointer('move', 1, 204, 496)
    pointer('down', 2, 1140, 496)
    pointer('move', 2, 1140, 435)
    pointer('down', 3, ui.dash.x, ui.dash.y)
    const c = input.sample()
    assert.ok(c.mx > 1 && Math.abs(c.my) < 1e-6 && c.dash && c.fire)
    assert.ok(Math.abs(c.aim + Math.PI / 2) < 0.3)
    game.tick(VIEW.step, c)
    assert.ok(game.player.x > 640 && game.shots.count === 1)
    pointer('cancel', 1, 0, 0)
    assert.equal(input.sample().mx, 0)
    assert.equal(input.sample().fire, true)
    pointer('up', 2, 0, 0)
    assert.equal(input.sample().fire, false)
    pointer('down', 4, 670, 660)
    assert.equal(game.player.load, 2)
    draw()
  }
})
test('keyboard, mouse, wheel, settings, blur and overlays are wired through the input adapter', () => {
  const { draw, win, game, pointer, prefs, canvas, input } = setup()
  assert.ok(draw().includes('WASD'))
  const key = (code: string) => win.send('keydown', { code })
  key('Digit3')
  assert.equal(game.player.load, 2)
  key('KeyE')
  assert.equal(game.player.load, 3)
  key('KeyQ')
  assert.equal(game.player.load, 2)
  canvas.send('wheel', { deltaY: 1, timeStamp: 185 })
  assert.equal(game.player.load, 3)
  pointer('down', 1, 350, 663)
  assert.equal(game.player.load, 0)
  key('KeyD')
  pointer('down', 1, 832, 251)
  game.tick(VIEW.step, input.sample())
  assert.equal(game.phase, 'play')
  assert.ok(game.player.x > 640)
  pointer('up', 1, 832, 251)
  win.send('keyup', { code: 'KeyD' })
  for (let i = 0; i < 121; i++) game.tick(VIEW.step, input.sample())
  assert.ok(draw().includes('CHAIN:'))
  key('KeyP')
  assert.ok(draw().includes('SYSTEM PAUSED'))
  pointer('down', 1, 744, 390)
  assert.equal(prefs.shake, false)
  pointer('down', 1, 744, 466)
  assert.equal(prefs.lowFlash, true)
  key('Escape')
  assert.equal(game.phase, 'play')
  win.send('blur', {})
  assert.equal(game.phase, 'pause')
  key('Enter')
  game.hurt(200)
  assert.ok(draw().includes('SIGNAL LOST'))
  pointer('down', 1, 793, 535)
  assert.ok(game.endless)
  game.enter(5)
  assert.ok(draw().some((t) => t.includes('WARDEN')))
  game.damage(game.enemies[0], 1e6)
  game.tick(VIEW.step, blankControls())
  assert.ok(draw().includes('SELECT UPGRADE'))
  key('Digit2')
  assert.equal(game.index, 6)
  game.restart(false)
  game.enter(5)
  game.damage(game.enemies[0], 1e6)
  game.tick(VIEW.step, blankControls())
  assert.ok(draw().includes('SYSTEM BREACHED'))
})
test('UI hit boxes stay aligned after scaling and portrait rotation', () => {
  const b = { left: 0, top: 0, width: 360, height: 640 }
  assert.equal(hit(toArena(25, 180, b, true), 'ready', true), 'load0')
  assert.equal(hit(toArena(25, 45, { ...b, width: 640, height: 360 }, false), 'play', false), '')
  for (let i = 0; i < 3; i++) {
    const r = ui.card(i)
    assert.equal(hit({ x: r.x + 50, y: r.y + 10 }, 'upgrade', true), 'card' + i)
  }
})
test('storage persists preferences and high score, rejects corrupt or inaccessible data', () => {
  let data = ''
  Object.assign(globalThis, {
    localStorage: {
      getItem: () => data,
      setItem: (_key: string, s: string) => {
        data = s
      },
    },
  })
  const p = { muted: true, shake: false, lowFlash: true, high: 58269 }
  savePrefs(p)
  assert.deepEqual(loadPrefs(), p)
  data = '{'
  assert.equal(loadPrefs().high, 0)
  Object.assign(globalThis, { localStorage: null })
  assert.doesNotThrow(() => savePrefs(p))
  assert.equal(loadPrefs().shake, true)
})
test('audio is silent until unlock, schedules notes for each effect and stops scheduling while muted', () => {
  let notes = 0
  const param = {
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    setTargetAtTime() {},
  }
  const node = () => ({
    gain: param,
    frequency: param,
    threshold: {},
    ratio: {},
    start() {
      notes++
    },
    stop() {},
    connect() {
      return this
    },
  })
  class FakeContext {
    state = 'running'
    currentTime = 1
    sampleRate = 8000
    createOscillator = node
    createBufferSource = node
    createBiquadFilter = node
    createDynamicsCompressor = node
    createGain = node
    createBuffer() {
      return { getChannelData: () => new Float32Array(4000) }
    }
  }
  Object.assign(globalThis, { AudioContext: FakeContext })
  const a = new Synth(false)
  a.play('fire')
  assert.equal(notes, 0)
  a.unlock()
  for (const id of [
    'fire',
    'blast',
    'turn',
    'drain',
    'hop',
    'freeze',
    'ice',
    'dash',
    'hurt',
    'upgrade',
    'alarm',
    'win',
    'dead',
    'swap',
    'enemy',
  ] as const) {
    const before = notes
    a.play(id)
    assert.ok(notes > before)
  }
  const n = notes
  a.music(true, false)
  assert.ok(notes > n)
  a.mute(true)
  const muted = notes
  a.music(true, true)
  assert.equal(notes, muted)
})
test('production HTML is self-contained and its actual bundle runs 270 frames with simulated Canvas events', async () => {
  const result = await build({ logLevel: 'silent', build: { write: false } })
  assert.ok('output' in result)
  const outputs = result.output
  assert.equal(outputs.length, 1)
  const html = outputs.find((file) => file.type === 'asset')
  assert.ok(html?.type === 'asset' && html.fileName === 'index.html')
  const page = String(html.source)
  assert.doesNotMatch(page, /<(?:img|audio|script)[^>]+\bsrc=/)
  const script = page.match(/<script type="module">([\s\S]+?)<\/script>/)
  assert.ok(script)
  for (const mobile of [false, true]) {
    let next: FrameRequestCallback = () => {},
      state = '',
      time = 0
    const win = new Events(),
      screen = Object.assign(new Screen(), {
        setAttribute: (key: string, value: string) => {
          if (key === 'aria-label') state = value
        },
      })
    const doc = Object.assign(new Events(), { querySelector: () => screen, createElement: () => new Screen() })
    const env = {
      window: win,
      document: doc,
      navigator: { maxTouchPoints: mobile ? 5 : 0 },
      matchMedia: () => ({ matches: mobile }),
      innerWidth: mobile ? 390 : 1280,
      innerHeight: mobile ? 844 : 720,
      devicePixelRatio: mobile ? 3 : 1,
      requestAnimationFrame: (cb: FrameRequestCallback) => {
        next = cb
      },
      performance: { now: () => time },
      localStorage: { getItem: () => '{"muted":true}' },
      console: { error: (...data: unknown[]) => assert.fail(data.join(' ')) },
    }
    runInNewContext(script[1], env, { timeout: 2000 })
    function run(frames: number) {
      for (let i = 0; i < frames; i++) {
        screen.labels = []
        time += 1000 / 60
        next(time)
        assert.equal(screen.depth, 0)
      }
    }
    run(2)
    assert.match(state, /menu/)
    assert.ok(screen.labels.includes('开始战役'))
    const b = screen.getBoundingClientRect()
    if (mobile) {
      const tap = {
        pointerId: 3,
        pointerType: 'touch',
        button: 0,
        clientX: b.left + b.width * (1 - 363 / 720),
        clientY: b.top + (b.height * 300) / 1280,
      }
      screen.send('pointerdown', tap)
      screen.send('pointerup', tap)
    } else win.send('keydown', { code: 'Enter' })
    const click = {
      pointerId: 1,
      pointerType: mobile ? 'touch' : 'mouse',
      button: 0,
      clientX: b.left + b.width * (mobile ? 1 - 496 / 720 : 832 / 1280),
      clientY: b.top + b.height * (mobile ? 1140 / 1280 : 251 / 720),
    }
    screen.send('pointerdown', click)
    run(59)
    assert.match(state, /play/)
    assert.ok(screen.labels.includes('CHAIN:'))
    screen.send('pointerup', click)
    win.send('keydown', { code: 'KeyP' })
    run(5)
    assert.match(state, /pause/)
    assert.ok(screen.labels.includes('SYSTEM PAUSED'))
    win.send('keydown', { code: 'Escape' })
    run(69)
    assert.match(state, /play/)
  }
})
test('menu ignores combat inputs, supports keyboard navigation, and resumes the exact suspended run', () => {
  const { game, win, draw, input, pointer, prefs } = setup()
  game.home()
  const key = (code: string) => win.send('keydown', { code })
  key('KeyD')
  pointer('down', 1, 940, 260)
  game.tick(VIEW.step, input.sample())
  assert.equal(game.phase, 'menu')
  assert.equal(game.elapsed, 0)
  key('ArrowDown')
  key('Enter')
  assert.equal(game.endless, true)
  key('KeyD')
  pointer('down', 1, 836, 253)
  for (let i = 0; i < 12; i++) game.tick(VIEW.step, input.sample())
  const snapshot = () => [game.elapsed, game.player.x, game.shots.count, game.player.cds[0], game.enemies[0].x]
  const saved = snapshot()
  key('Escape')
  assert.equal(game.phase, 'pause')
  key('ArrowRight')
  key('ArrowDown')
  key('Enter')
  assert.equal(prefs.shake, false)
  key('ArrowLeft')
  key('ArrowDown')
  key('Enter')
  assert.equal(game.phase, 'menu')
  assert.ok(draw().includes('继续游戏'))
  key('ArrowUp')
  key('Enter')
  assert.equal(game.phase, 'settings')
  assert.ok(draw().includes('操作指南   /   CONTROLS'))
  key('Escape')
  for (let i = 0; i < 240; i++) game.tick(VIEW.step, input.sample())
  assert.deepEqual(snapshot(), saved)
  key('Enter')
  assert.equal(game.phase, 'play')
  assert.deepEqual(snapshot(), saved)
  assert.equal(input.sample().mx, 0)
  assert.equal(input.sample().fire, false)
  key('KeyP')
  key('ArrowDown')
  key('Enter')
  assert.ok(game.endless)
  assert.equal(game.elapsed, 0)
  game.hurt(200)
  key('Escape')
  assert.equal(game.phase, 'menu')
  assert.ok(!draw().includes('继续游戏'))
  key('Enter')
  assert.equal(game.endless, false)
})
test('portrait touch and desktop pointer can open settings, resume, or replace a suspended run', () => {
  for (const touch of [true, false]) {
    const { game, input, pointer, draw, prefs } = setup(touch ? 390 : 1280, touch ? 844 : 720, touch)
    const tap = (x: number, y: number) => {
      pointer('down', 1, x, y)
      pointer('up', 1, x, y)
    }
    game.home()
    tap(260, 516)
    assert.equal(game.phase, 'settings')
    tap(820, 470)
    assert.equal(prefs.lowFlash, true)
    tap(352, 534)
    tap(280, 368)
    assert.equal(game.phase, 'play')
    assert.equal(input.sample().fire, false)
    game.enter(2)
    tap(1228, 34)
    assert.equal(game.phase, 'pause')
    assert.ok(draw().includes('返回主菜单'))
    tap(368, 327)
    assert.equal(game.phase, 'play')
    tap(1228, 34)
    tap(416, 466)
    assert.equal(game.phase, 'menu')
    tap(275, 329)
    assert.equal(game.index, 2)
    assert.equal(game.phase, 'play')
    tap(1228, 34)
    tap(416, 466)
    tap(274, 470)
    assert.ok(game.endless)
    assert.equal(game.index, 0)
    assert.equal(game.suspended, false)
    game.hurt(200)
    tap(602, 601)
    assert.equal(game.phase, 'menu')
  }
})
