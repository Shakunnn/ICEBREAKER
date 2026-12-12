import { AI, COLOR, TYPES, VIRUS } from './config'
import { angle, confine, dist2, offset, TAU, type Enemy, type Point } from './entities'
import type { Game } from './game'

function move(e: Enemy, dir: number, d: number) {
  e.x += Math.cos(dir) * d
  e.y += Math.sin(dir) * d
  confine(e, e.r)
}

function support(g: Game, e: Enemy, dt: number) {
  let nearest: Enemy | undefined,
    d = Infinity
  for (const u of g.enemies) {
    if (u === e || u.ally || !u.alive) continue
    const gap = dist2(e, u)
    if (gap < d) {
      d = gap
      nearest = u
    }
  }
  if (!nearest) return
  e.a = angle(e, nearest)
  if (d > AI.allyRange ** 2) move(e, e.a, TYPES[e.kind].speed * dt)
  if (e.fire <= 0) {
    g.project(e, e.a, AI.allySpeed, AI.allyDamage, true)
    e.fire = AI.allyCooldown
  }
}

function rush(e: Enemy, dt: number, speed: number, duration: number) {
  if (e.warning > 0) {
    e.warning -= dt
    if (e.warning <= 0) e.rush = duration
  } else {
    e.rush = Math.max(0, e.rush - dt)
    move(e, e.lock, dt * speed)
  }
  e.a = e.lock
}

function warden(g: Game, e: Enemy, dt: number, aim: number) {
  const b = AI.boss
  const phase = b.thresholds.filter((t) => e.hp <= e.maxHP * t).length
  if (phase > e.phase) {
    e.phase = phase
    e.swarm = 0
    e.fire = b.phaseRing
    e.charge = b.phaseCharge
    g.fx.burst(e, COLOR.red, 46, 12, 410)
    g.fx.impact(7, true)
    g.log('WARDEN // PHASE 0' + (phase + 1), COLOR.red)
    g.sound('alarm')
    g.player.hp = Math.min(g.stats.hp, g.player.hp + b.rewardHeal)
  }
  if (e.sever > 0) {
    e.sever -= dt
    if (e.sever <= 0) {
      g.net.cut(e)
      e.offline = b.cutTime
      e.cutCD = b.cutCD
      g.fx.wave(e, 'cut', COLOR.red, 190, 0.42)
      g.fx.impact(5)
      g.log('WARDEN // LINK SEVERED', COLOR.red)
      g.sound('alarm')
    }
  }
  if (e.frozen > 0 || e.stun > 0) return
  e.charge -= dt
  e.swarm -= dt
  if (e.warning > 0 || e.rush > 0) rush(e, dt, b.dashSpeed, b.dashTime)
  else if (e.charge <= 0) {
    e.warning = b.dashTell
    e.lock = aim
    e.charge = b.dashCD[phase]
    g.log('WARDEN // CHARGE', COLOR.red)
    g.sound('alarm')
  } else {
    e.a = aim
    move(e, aim, dt * (TYPES.boss.speed + phase * b.phaseSpeed))
  }
  if (e.fire <= 0) {
    const n = b.ringSize[phase]
    for (let i = 0; i < n; i++) g.project(e, aim + (TAU * i) / n, b.bulletSpeed[phase], b.bulletDamage)
    g.fx.wave(e, 'alert', COLOR.red, 102)
    e.fire = b.ringCD[phase]
    g.sound('enemy')
  }
  if (e.swarm <= 0 && g.enemies.length < b.swarmCap) {
    e.swarm = b.swarmCD[phase]
    const n = b.swarmSize[phase]
    for (let i = 0; i < n; i++) {
      const pos = offset(e, (TAU * i) / n, b.swarmRadius)
      confine(pos, TYPES.drone.r)
      g.spawn('drone', e.team, pos)
    }
    g.log('WARDEN // SWARM +' + n, COLOR.red)
    g.fx.wave(e, 'portal', COLOR.red, 135, 0.55)
  }
}

export function updateEnemy(g: Game, e: Enemy, dt: number) {
  e.age += dt
  e.hit -= dt
  e.infection -= dt
  e.offline -= dt
  e.cutCD -= dt
  e.stun -= dt
  if (e.hacked > 0) {
    e.hacked -= dt
    if (e.hacked <= 0) {
      if (e.kind !== 'turret') {
        g.damage(e, e.hp + 1)
        return
      }
      g.log('TURRET // REBOOT', COLOR.red)
      e.fire = AI.firstShot
    }
  }
  e.frozen -= dt
  if (e.frozen <= 0 || e.ally) e.fire -= dt
  const aim = angle(e, g.player)
  if (e.kind === 'boss') {
    warden(g, e, dt, aim)
    return
  }
  if (e.frozen > 0 && !e.ally) return
  if (e.ally) {
    support(g, e, dt)
    return
  }
  const speed = TYPES[e.kind].speed * g.speed * dt
  if (e.kind !== 'tank') e.a = aim
  switch (e.kind) {
    case 'drone':
      move(e, aim + AI.weave * Math.sin(e.id + e.age * 3), speed)
      break
    case 'tank': {
      const delta = Math.atan2(Math.sin(aim - e.a), Math.cos(aim - e.a))
      e.a += Math.sign(delta) * Math.min(Math.abs(delta), AI.tankTurn * dt)
      move(e, e.a, speed)
      if (e.fire <= 0) {
        g.project(e, e.a, AI.tankSpeed, AI.tankDamage)
        e.fire = AI.tankCD
      }
      break
    }
    case 'sniper': {
      if (e.warning > 0) {
        e.a = e.lock
        e.warning -= dt
        if (e.warning <= 0) {
          g.project(e, e.lock, AI.sniperSpeed, AI.sniperDamage)
          g.sound('enemy')
          e.fire = AI.sniperCD
        }
      } else if (e.fire <= 0) {
        e.warning = AI.lock
        e.lock = aim
      } else {
        const distance = Math.sqrt(dist2(e, g.player))
        move(e, aim + (distance < AI.sniperRange ? Math.PI : 0) + (e.id % 2 ? AI.strafe : -AI.strafe), speed)
      }
      break
    }
    case 'dart':
      if (e.warning > 0 || e.rush > 0) rush(e, dt, AI.ramSpeed, AI.ramTime)
      else if (e.fire <= 0) {
        e.warning = AI.ramTell
        e.lock = aim
        e.fire = AI.ramCD
      } else move(e, aim + Math.sin(e.age * 4 + e.id) * AI.dartWeave, speed)
      break
    case 'turret':
      if (e.fire <= 0) {
        for (let i = -1; i <= 1; i++) g.project(e, aim + i * AI.turretSpread, AI.turretSpeed, AI.turretDamage)
        e.fire = AI.turretCD
        g.sound('enemy')
      }
  }
}

export function separate(units: Enemy[], dt: number) {
  for (let i = 0; i < units.length; i++) {
    const a = units[i]
    if (!a.alive) continue
    for (let j = 0; j < i; j++) {
      const b = units[j],
        dx = a.x - b.x,
        dy = a.y - b.y
      const d2 = dx * dx + dy * dy,
        r = a.r + b.r + AI.spacing
      if (!b.alive || d2 >= r * r) continue
      const d = Math.sqrt(d2) || 1,
        scale = ((r - d) * AI.repel * dt) / d
      if (a.kind !== 'turret' && a.frozen <= 0) {
        a.x += dx * scale
        a.y += dy * scale
      }
      if (b.kind !== 'turret' && b.frozen <= 0) {
        b.x -= dx * scale
        b.y -= dy * scale
      }
    }
  }
  for (const e of units) confine(e, e.r)
}
export function assistedAim(p: Point, aim: number, units: Enemy[], cone: number) {
  let best = Infinity,
    result = aim
  for (const u of units) {
    if (u.ally || !u.alive) continue
    const a = angle(p, u),
      delta = Math.acos(Math.min(1, Math.cos(a - aim))),
      d = Math.sqrt(dist2(p, u))
    const cost = delta + d * 0.00014
    if (delta <= cone + u.r / Math.max(1, d) && cost < best) {
      best = cost
      result = a
    }
  }
  return result
}
export function hackTime(e: Enemy, turn: number) {
  return e.kind === 'turret' ? (VIRUS.hack * turn) / VIRUS.conversion : turn
}
