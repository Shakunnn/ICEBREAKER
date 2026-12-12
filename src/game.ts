import { AI, COLOR, LEVEL, LIMIT, LOADS, PLAYER, SECTORS, TYPES, VIEW, VIRUS, type Kind, type Load } from './config'
import {
  Player,
  Enemy,
  Pool,
  Shot,
  confine,
  dist2,
  resolveWalls,
  TAU,
  type Infection,
  type Controls,
  type Phase,
  type Point,
  type Sound,
} from './entities'
import { Network } from './network'
import { applyVirus, detonate, shatter, shoot } from './payloads'
import { updateEnemy, separate } from './ai'
import { sector, group } from './levels'
import { Stats, offer } from './upgrades'
import { Effects } from './effects'

export class Game {
  player = new Player()
  enemies: Enemy[] = []
  shots = new Pool(LIMIT.shots, () => new Shot())
  net = new Network()
  stats = new Stats()
  fx = new Effects()
  phase: Phase = 'ready'
  suspended = false
  beforePause: Phase = 'ready'
  index = 0
  level = sector(0)
  endless = false
  kills = 0
  elapsed = 0
  score = 0
  credits = 0
  taken = 0
  bestChain = 0
  chainNow = 0
  chainLife = 0
  chainId = 0
  chainColor: string = COLOR.link
  nextTeam = 0
  lastID = 0
  waveCD = 0
  refresh = 0
  eventCD = 0
  surge = 0
  alert?: Point
  cards: ReturnType<typeof offer> = []
  ranks = new Map<string, number>()
  private fallen = new Set<Enemy>()
  sound: (event: Sound, n?: number) => void = () => {}
  onFinish: (score: number) => void = () => {}
  constructor(public rng = Math.random) {
    this.enter(0)
  }
  get remaining() {
    let n = this.enemies.length
    for (let i = this.nextTeam; i < this.level.squads.length; i++) n += this.level.squads[i].length
    return n
  }
  get speed() {
    return this.level.speed * (this.surge > 0 ? LEVEL.surgeSpeed : 1)
  }
  log(text: string, color: string = COLOR.ink) {
    this.fx.log(text, color, this.elapsed)
  }
  start() {
    if (this.phase !== 'ready') return
    this.phase = 'play'
    this.log('LINK ESTABLISHED', COLOR.ice)
    for (const e of this.enemies) if (e.id % 4 === 1) this.fx.wave(e, 'portal', COLOR.link, 52, 0.38)
  }
  pause() {
    if (this.phase === 'pause') this.phase = this.beforePause
    else if (this.phase === 'play' || this.phase === 'ready') {
      this.beforePause = this.phase
      this.phase = 'pause'
    }
  }
  home() {
    if (this.phase !== 'settings') this.suspended = this.phase === 'pause'
    this.phase = 'menu'
  }
  resumeRun() {
    if (this.phase !== 'menu' || !this.suspended) return
    this.suspended = false
    this.phase = this.beforePause
  }
  restart(endless = this.endless) {
    this.suspended = false
    this.endless = endless
    this.player = new Player()
    this.stats = new Stats()
    this.kills = this.score = this.credits = this.elapsed = this.taken = this.bestChain = this.lastID = 0
    this.ranks.clear()
    this.cards = []
    this.phase = 'ready'
    this.enter(0)
    this.start()
  }
  enter(index: number) {
    this.index = index
    this.level = sector(index)
    this.enemies = []
    this.net.clear()
    this.shots.clear()
    this.fx = new Effects()
    this.fallen.clear()
    this.nextTeam = this.surge = this.refresh = this.chainNow = this.chainLife = 0
    this.alert = undefined
    this.eventCD = LEVEL.pulseCD
    this.waveCD = LEVEL.spawnCD
    const p = this.player
    p.x = 640
    p.y = 349
    p.inv = p.dash = p.dashCD = p.locked = p.vx = p.vy = 0
    p.cds.fill(0)
    p.hp = Math.min(this.stats.hp, p.hp + (index ? PLAYER.healBetween : 0))
    const count = LEVEL.entryWaves[this.level.number]
    for (let i = 0; i < count; i++) this.deploy()
    this.rebuild()
    this.log('KERNEL ONLINE', COLOR.ice)
    this.log('SECTOR ' + String(index + 1).padStart(2, '0') + ' // ' + this.level.name)
    if (this.level.event) this.log(this.level.event, COLOR.red)
    else this.log('AWAITING INPUT', COLOR.muted)
    if (this.level.number === 5) {
      this.sound('alarm')
      this.log('WARDEN // DETECTED', COLOR.red)
    }
  }
  spawn(kind: Kind, team: number, pos: Point) {
    const u = new Enemy(++this.lastID, kind, team, pos, this.level.factor)
    this.enemies.push(u)
    this.refresh = 0
    return u
  }
  private deploy() {
    const team = this.nextTeam++
    const batch = group(this.level, team, this.player)
    for (const { kind, pos } of batch) {
      this.spawn(kind, team, pos)
      if (this.phase !== 'ready') this.fx.wave(pos, 'portal', COLOR.link, 45, 0.47)
    }
  }
  rebuild() {
    this.net.rebuild(this.enemies, this.level.range * this.stats.reach, this.level.maxLinks)
    this.refresh = LIMIT.nodeRefresh
  }
  select(load: Load) {
    if ((this.phase === 'play' || this.phase === 'ready') && load !== this.player.load) {
      this.player.load = load
      this.sound('swap', load)
      this.log(LOADS[load].name + ' // ARMED', LOADS[load].color)
    }
  }
  choose(i: number) {
    if (this.phase !== 'upgrade' || !this.cards[i]) return
    const card = this.cards[i],
      old = this.stats.hp
    card.apply(this.stats)
    this.player.hp += this.stats.hp - old
    this.ranks.set(card.title, (this.ranks.get(card.title) ?? 0) + 1)
    this.phase = 'play'
    this.cards = []
    this.sound('upgrade')
    this.enter(this.index + 1)
    this.log('PATCH // ' + card.title, COLOR.ice)
  }
  private finish(won: boolean) {
    this.phase = won ? 'win' : 'loss'
    this.sound(won ? 'win' : 'dead')
    this.onFinish(this.score)
  }
  chain(n: number, id: number, color: string) {
    if (this.chainLife <= 0 || n >= this.chainNow || id === this.chainId) {
      this.chainNow = n
      this.chainLife = VIRUS.chainLife
      this.chainId = id
      this.chainColor = color
    }
    this.bestChain = Math.max(n, this.bestChain)
    const pts = Math.round(VIRUS.scorePerHop * n * this.multiplier(n))
    this.score += pts
    this.sound('hop', n)
    if (n >= 3) {
      this.fx.impact(Math.min(7, 1 + n * 0.68), n === 5 || n % 8 === 0)
      if (n === 3 || n % 5 === 0) this.log('CHAIN: ' + n + 'x  //  +' + pts + ' PTS', color)
    }
  }
  multiplier(n: number) {
    return 1 + Math.min(VIRUS.maxChainBonus, VIRUS.growth * Math.max(0, n - 1))
  }
  warnCut(e: Enemy) {
    e.sever = AI.boss.cutTell
    this.sound('alarm')
    this.log('WARNING // LINK CUT', COLOR.red)
    this.fx.text(e, 'LINK CUT // !', COLOR.red, true)
  }
  damage(e: Enemy, amount: number) {
    if (!e.alive) return
    e.hp -= amount * (e.frozen > 0 ? VIRUS.brittle : 1)
    e.hit = 0.09
    if (!e.alive) this.fallen.add(e)
  }
  private resolveKills() {
    if (!this.fallen.size) return
    // Iterating a Set includes any additional casualties caused by ice and blast waves.
    for (const e of this.fallen) {
      if (e.fuse > 0) detonate(this, e)
      if (e.frozen > 0) shatter(this, e)
      const spec = TYPES[e.kind],
        points = Math.round(spec.score * this.multiplier(this.chainLife > 0 ? this.chainNow : 1))
      this.kills++
      this.score += points
      this.credits += spec.credits
      this.fx.burn(e, e.r * 1.6)
      this.fx.burst(e, COLOR.black, 18, e.r * 0.46, 325)
      this.fx.burst(e, COLOR.link, 13, 5, 300)
      this.fx.burst(e, COLOR.paper, 9, 4, 190)
      this.fx.text({ x: e.x, y: e.y - 15 }, '+' + points.toLocaleString('en-US') + ' PTS', COLOR.ink)
      this.fx.impact(e.kind === 'boss' ? 10 : 3, e.kind === 'boss')
      if (e.kind === 'boss') {
        this.log('WARDEN // TERMINATED', COLOR.red)
        for (const n of this.enemies) if (n !== e) this.damage(n, n.hp + 1)
        this.nextTeam = this.level.squads.length
      }
    }
    this.fallen.clear()
    this.enemies = this.enemies.filter((e) => e.alive)
    this.rebuild()
  }
  hurt(amount: number) {
    const p = this.player
    if (p.inv > 0 || p.hp <= 0) return
    this.taken += Math.min(p.hp, amount)
    p.hp = Math.max(0, p.hp - amount)
    p.inv = PLAYER.hurtSafe
    this.fx.hurt = 0.22
    this.fx.impact(7)
    this.fx.burst(p, COLOR.red, 12)
    this.sound('hurt')
    this.log('INTEGRITY  −' + amount, COLOR.red)
    if (!p.hp) this.finish(false)
  }
  project(o: Point, dir: number, speed: number, damage: number, friendly = false, virus?: Infection) {
    const b = this.shots.take()
    if (!b) return
    b.x = o.x
    b.y = o.y
    b.vx = Math.cos(dir) * speed
    b.vy = Math.sin(dir) * speed
    b.damage = damage
    b.life = friendly ? PLAYER.shotLife : AI.shotLife
    b.friendly = friendly
    b.virus = virus
    b.size = friendly ? PLAYER.shotRadius : damage === AI.tankDamage ? AI.shellRadius : AI.bulletRadius
  }
  private contact = (e: Enemy, v: Infection, from?: Enemy) => applyVirus(this, e, v, from)
  private fly(dt: number) {
    for (let i = this.shots.count - 1; i >= 0; i--) {
      const b = this.shots.items[i]
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.life -= dt
      if (b.life <= 0 || b.x < 0 || b.y < 72 || b.x > VIEW.w || b.y > 625) {
        this.shots.remove(i)
        continue
      }
      if (!b.friendly) {
        if (dist2(b, this.player) < (b.size + PLAYER.radius) ** 2) {
          this.hurt(b.damage)
          this.shots.remove(i)
          if (this.phase === 'loss') return
        }
        continue
      }
      for (const e of this.enemies) {
        if (!e.alive || e.ally || dist2(b, e) > (b.size + e.r) ** 2) continue
        if (b.virus) this.net.infect(e, b.virus, this.stats.hop, this.contact)
        else this.damage(e, b.damage)
        this.shots.remove(i)
        break
      }
    }
  }
  private motion(dt: number, c: Controls) {
    const p = this.player,
      len = Math.hypot(c.mx, c.my)
    p.angle = c.aim
    p.inv -= dt
    p.dashCD -= dt
    p.locked -= dt
    for (let i = 0; i < 4; i++) p.cds[i] = Math.max(0, p.cds[i] - dt)
    if (c.dash && p.dashCD <= 0) {
      p.dash = PLAYER.dashTime
      p.dashCD = this.stats.dash
      p.inv = Math.max(p.inv, PLAYER.dashSafe)
      p.dx = len ? c.mx / len : Math.cos(c.aim)
      p.dy = len ? c.my / len : Math.sin(c.aim)
      this.sound('dash')
      this.fx.impact(2)
      this.fx.burst(p, COLOR.cyan, 24, 5, 315)
    }
    if (p.dash > 0) {
      const d = (PLAYER.dashDistance * Math.min(dt, p.dash)) / PLAYER.dashTime
      p.x += p.dx * d
      p.y += p.dy * d
      p.dash -= dt
      this.fx.wave(p, 'trail', COLOR.cyan, 22, 0.18, p.angle)
    } else {
      p.vx = (this.stats.speed * c.mx) / Math.max(1, len)
      p.vy = (this.stats.speed * c.my) / Math.max(1, len)
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
    confine(p, PLAYER.radius)
    if (p.dash <= 0) resolveWalls(p, PLAYER.radius, this.level.walls)
    if (c.fire) shoot(this)
  }
  private anomaly(dt: number) {
    const n = this.level.number
    if (!n || n === 5) return
    this.surge -= dt
    this.eventCD -= dt
    if ((n === 2 || n === 4) && this.eventCD <= LEVEL.pulseTell && !this.alert) {
      this.alert = { x: this.player.x, y: this.player.y }
      this.log('TRACE // MOVE', COLOR.red)
      this.sound('alarm')
    }
    if (this.eventCD > 0) return
    this.eventCD = LEVEL.surgeCD
    if (this.alert) {
      this.fx.wave(this.alert, 'blast', COLOR.red, LEVEL.pulseRadius)
      if (dist2(this.player, this.alert) < LEVEL.pulseRadius ** 2) this.hurt(LEVEL.pulseDamage)
      this.alert = undefined
    }
    if (n === 1 || n === 4) {
      this.surge = LEVEL.surgeTime
      this.log('ENEMY OVERCLOCK', COLOR.red)
    }
    if (n === 3) {
      this.log('PACKET STORM', COLOR.red)
      this.sound('alarm')
      for (let i = 0; i < LEVEL.stormShots; i++) {
        const p = { x: (VIEW.w * (i + 0.5)) / LEVEL.stormShots, y: VIEW.top }
        this.project(p, TAU / 4, LEVEL.stormSpeed, LEVEL.stormDamage)
      }
    }
  }
  tick(dt: number, c: Controls) {
    if (this.phase === 'ready' && (c.mx || c.my || c.fire || c.dash)) this.start()
    if (this.phase !== 'play') return
    this.elapsed += dt
    this.chainLife -= dt
    this.fx.step(dt)
    this.motion(dt, c)
    this.anomaly(dt)
    if (this.player.hp <= 0) return
    if ((this.refresh -= dt) <= 0) this.rebuild()
    this.fly(dt)
    if (this.player.hp <= 0) return
    this.net.step(dt, this.stats.hop, this.contact)
    for (const e of this.enemies) {
      if (!e.alive) continue
      if (e.fuse > 0 && (e.fuse -= dt) <= 0) detonate(this, e)
      if (!e.alive) continue
      updateEnemy(this, e, dt)
      if (e.alive && !e.ally && e.frozen <= 0 && dist2(e, this.player) < (e.r + PLAYER.radius) ** 2) {
        this.hurt(TYPES[e.kind].contact)
        if (this.player.hp <= 0) return
      }
    }
    separate(this.enemies, dt)
    // A captured network is already clear. Do not wait for its reboot timer.
    if (this.nextTeam === this.level.squads.length && this.enemies.every((e) => !e.alive || e.ally)) {
      for (const e of this.enemies) if (e.alive) this.damage(e, e.hp + 1)
    }
    this.resolveKills()
    this.waveCD -= dt
    if (this.nextTeam < this.level.squads.length) {
      if (this.enemies.length < LEVEL.minimum || (this.waveCD <= 0 && this.enemies.length < LEVEL.fieldCap)) {
        this.deploy()
        this.waveCD = LEVEL.spawnCD
        this.rebuild()
      }
    } else if (!this.enemies.length) {
      if (!this.endless && this.index === SECTORS.length - 1) this.finish(true)
      else {
        this.phase = 'upgrade'
        this.cards = offer(this.stats, this.rng)
        this.sound('upgrade')
      }
    }
  }
}
