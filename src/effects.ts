import { COLOR, LIMIT } from './config'
import { Pool, TAU, type Point } from './entities'
export type WaveKind = 'blast' | 'ice' | 'hack' | 'portal' | 'hit' | 'drain' | 'trail' | 'cut' | 'alert'
class Particle {
  x = 0
  y = 0
  vx = 0
  vy = 0
  life = 0
  total = 0
  size = 0
  angle = 0
  speed = 0
  color = ''
}
type Wave = Point & { kind: WaveKind; left: number; total: number; r: number; color: string; a: number }
type Label = Point & { text: string; color: string; big: boolean; left: number }
export class Effects {
  particles = new Pool(LIMIT.particles, () => new Particle())
  waves: Wave[] = []
  labels: Label[] = []
  beams: { start: Point; left: number }[] = []
  marks: (Point & { r: number; life: number; angle: number })[] = []
  logs: { text: string; color: string; time: number }[] = []
  shake = 0
  shift = 0
  invert = 0
  hurt = 0
  stop = 0
  wave(p: Point, kind: WaveKind, color: string, r: number, time = 0.38, a = 0) {
    if (this.waves.length >= LIMIT.waves) this.waves.shift()
    this.waves.push({ x: p.x, y: p.y, kind, color, r, left: time, total: time, a })
  }
  text(p: Point, text: string, color: string, big = false) {
    if (this.labels.length >= LIMIT.text) this.labels.shift()
    this.labels.push({ x: Math.min(1170, Math.max(105, p.x)), y: Math.max(160, p.y), text, color, big, left: 0.92 })
  }
  beam(p: Point) {
    if (this.beams.length >= LIMIT.beams) this.beams.shift()
    this.beams.push({ start: { x: p.x, y: p.y }, left: 0.38 })
  }
  log(text: string, color: string = COLOR.ink, time = 0) {
    if (this.logs[0]?.text === text && time - this.logs[0].time < 0.55) return
    this.logs.unshift({ text, color, time })
    if (this.logs.length > LIMIT.log) this.logs.pop()
  }
  burn(p: Point, r: number) {
    if (this.marks.length >= LIMIT.marks) this.marks.shift()
    this.marks.push({ x: p.x, y: p.y, r, life: 6, angle: Math.random() * TAU })
  }
  burst(o: Point, color: string, count: number, size = 5, speed = 240, dir?: number) {
    for (let i = 0; i < count; i++) {
      const p = this.particles.take()
      if (!p) break
      const a = dir === undefined ? Math.random() * TAU : dir + Math.random() * 0.7 - 0.35,
        v = (0.18 + Math.random()) * speed
      p.x = o.x
      p.y = o.y
      p.vx = Math.cos(a) * v
      p.vy = Math.sin(a) * v
      p.life = p.total = 0.16 + Math.random() * 0.44
      p.size = size * (0.35 + Math.random())
      p.angle = a
      p.speed = Math.random() * 11 - 5.5
      p.color = color
    }
  }
  impact(power: number, flash = false) {
    this.shake = Math.max(this.shake, power)
    this.shift = Math.max(this.shift, power * 0.022)
    if (flash) {
      this.invert = 0.038
      this.stop = 0.034
    }
  }
  step(dt: number) {
    const { particles } = this
    for (let i = particles.count - 1; i >= 0; i--) {
      const p = particles.items[i]
      if ((p.life -= dt) <= 0) {
        particles.remove(i)
        continue
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vx *= 1 - 3.6 * dt
      p.vy *= 1 - 3.6 * dt
      p.angle += p.speed * dt
    }
    for (const list of [this.waves, this.beams, this.labels]) {
      for (let i = list.length - 1; i >= 0; i--) if ((list[i].left -= dt) <= 0) list.splice(i, 1)
    }
    for (let i = this.marks.length - 1; i >= 0; i--) if ((this.marks[i].life -= dt) <= 0) this.marks.splice(i, 1)
    this.shake = Math.max(0, this.shake - dt * 38)
    this.shift -= dt
    this.invert -= dt
    this.hurt -= dt
  }
}
