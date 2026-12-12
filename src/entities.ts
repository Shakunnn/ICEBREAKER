import { AI, PLAYER, TYPES, VIEW, type Kind, type Load, type Wall } from './config'

export type Point = { x: number; y: number }
export const dist2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2
export const angle = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x)
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
export const TAU = Math.PI * 2
export const offset = (p: Point, a: number, d: number) => ({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d })
export function confine(p: Point, r: number) {
  p.x = clamp(p.x, VIEW.left + r, VIEW.right - r)
  p.y = clamp(p.y, VIEW.top + r, VIEW.bottom - r)
}
export function resolveWalls(p: Point, r: number, walls: Wall[]) {
  for (const w of walls) {
    const d = [p.x - w.x + r, w.x + w.w - p.x + r, p.y - w.y + r, w.y + w.h - p.y + r]
    const near = Math.min(...d)
    if (near <= 0) continue
    switch (d.indexOf(near)) {
      case 0:
        p.x -= near
        break
      case 1:
        p.x += near
        break
      case 2:
        p.y -= near
        break
      case 3:
        p.y += near
    }
  }
}
export class Player {
  x = 640
  y = 349
  angle = -0.52
  hp = PLAYER.hp
  inv = 0
  dash = 0
  dx = 0
  dy = 0
  dashCD = 0
  load: Load = 0
  cds = [0, 0, 0, 0]
  locked = 0
  vx = 0
  vy = 0
}
export class Enemy {
  x: number
  y: number
  hp: number
  maxHP: number
  r: number
  a = 0
  fire = 0
  hit = 0
  frozen = 0
  hacked = 0
  fuse = 0
  blast = 0
  tint: Load = 0
  infection = 0
  warning = 0
  rush = 0
  lock = 0
  phase = 0
  sever = 0
  offline = 0
  cutCD = 0
  swarm = AI.boss.initialSwarm
  charge = AI.boss.initialCharge
  age = 0
  stun = 0
  constructor(
    public id: number,
    public kind: Kind,
    public team: number,
    pos: Point,
    health = 1,
  ) {
    this.x = pos.x
    this.y = pos.y
    this.hp = this.maxHP = Math.round(TYPES[kind].hp * health)
    this.r = TYPES[kind].r
    this.fire = AI.firstShot + (id % 7) * AI.stagger
    this.a = angle(this, { x: 640, y: 349 })
  }
  get ally() {
    return this.hacked > 0
  }
  get alive() {
    return this.hp > 0
  }
}
export type Infection = { load: Load; visited: Set<number>; mult: number; id: number }
export class Shot {
  x = 0
  y = 0
  vx = 0
  vy = 0
  damage = 0
  life = 0
  size = 0
  friendly = false
  virus?: Infection
}
export type Sound =
  | 'fire'
  | 'hop'
  | 'blast'
  | 'turn'
  | 'freeze'
  | 'ice'
  | 'drain'
  | 'dash'
  | 'hurt'
  | 'upgrade'
  | 'alarm'
  | 'swap'
  | 'dead'
  | 'win'
  | 'enemy'
export interface Controls {
  mx: number
  my: number
  aim: number
  fire: boolean
  dash: boolean
}
export type Phase = 'menu' | 'settings' | 'ready' | 'play' | 'pause' | 'upgrade' | 'loss' | 'win'
export const blankControls = (): Controls => ({ mx: 0, my: 0, aim: -0.52, fire: false, dash: false })

// Dense active prefix, swap removal, no allocation during particle/projectile bursts.
export class Pool<T> {
  items: T[]
  count = 0
  constructor(size: number, make: () => T) {
    this.items = Array.from({ length: size }, make)
  }
  take() {
    return this.count < this.items.length ? this.items[this.count++] : undefined
  }
  remove(i: number) {
    const previous = this.items[i]
    this.items[i] = this.items[--this.count]
    this.items[this.count] = previous
  }
  clear() {
    this.count = 0
  }
}
