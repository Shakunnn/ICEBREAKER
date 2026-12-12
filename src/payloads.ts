import { AI, COLOR, LOADS, PLAYER, VIRUS } from './config'
import { angle, dist2, type Enemy, type Infection } from './entities'
import type { Game } from './game'

export function applyVirus(g: Game, e: Enemy, v: Infection, from?: Enemy) {
  const { load, visited } = v,
    count = visited.size,
    def = LOADS[load],
    s = g.stats
  const face = angle(e, g.player)
  const blocked = !from && e.kind === 'tank' && Math.cos(face - e.a) > Math.cos(VIRUS.shieldArc)
  const power = v.mult * s.power * (from ? 1 + s.chain : 1) * (blocked ? VIRUS.shield : 1)
  e.infection = 0.42
  e.tint = load
  g.chain(count, v.id, def.color)
  g.fx.wave(e, 'hit', def.color, e.r + 17, 0.22)
  g.fx.burst(e, def.color, 7)
  if (blocked) g.fx.text(e, 'DEFLECT', COLOR.red)
  if (e.kind === 'boss' && e.cutCD <= 0 && e.sever <= 0 && e.offline <= 0) g.warnCut(e)
  if (e.kind === 'turret') {
    if (!e.ally) {
      g.fx.wave(e, 'hack', COLOR.cyan, 63)
      g.log('TURRET  //  OVERRIDE', COLOR.ice)
      g.sound('turn')
      e.hacked = (VIRUS.hack * s.turn) / VIRUS.conversion
      e.fire = AI.turretBoot
    }
  }
  switch (load) {
    case 0:
      if (!e.fuse || e.fuse < 0) e.fuse = VIRUS.fuse
      e.blast = Math.max(e.blast, power)
      break
    case 1:
      if (!blocked && e.kind !== 'turret' && e.kind !== 'boss') {
        e.hacked = s.turn
        e.fire = AI.convertedBoot
        e.warning = 0
        e.rush = 0
      }
      if (e.kind === 'boss') {
        e.stun = VIRUS.bossFreeze
        g.damage(e, VIRUS.bossFeedback * power)
      }
      g.fx.wave(e, 'hack', COLOR.purple, 56)
      g.sound('turn')
      break
    case 2:
      if (!blocked && !e.ally) {
        e.frozen = e.kind === 'boss' ? VIRUS.bossFreeze : VIRUS.ice
        e.rush = 0
        e.warning = 0
      }
      g.fx.wave(e, 'ice', COLOR.ice, e.r * 2.4)
      g.sound('freeze')
      break
    case 3:
      g.credits += VIRUS.credit
      g.player.hp = Math.min(s.hp, g.player.hp + s.drain)
      g.fx.beam(e)
      g.fx.text(e, '+' + VIRUS.credit + ' CR', COLOR.gold)
      g.sound('drain')
  }
  g.damage(e, def.damage * power)
}

export function detonate(g: Game, e: Enemy) {
  const power = e.blast
  e.fuse = 0
  e.blast = 0
  g.fx.wave(e, 'blast', COLOR.red, g.stats.blast)
  g.fx.burst(e, COLOR.black, 12, 7, 340)
  g.fx.burst(e, COLOR.link, 10, 4, 310)
  g.fx.impact(2.5)
  g.sound('blast')
  g.log('OVERLOAD DETONATION', COLOR.link)
  g.damage(e, VIRUS.blast * power)
  for (const n of g.enemies) {
    if (n !== e && n.alive && dist2(n, e) < (g.stats.blast + n.r) ** 2) g.damage(n, VIRUS.splash * power)
  }
}
export function shatter(g: Game, e: Enemy) {
  g.fx.wave(e, 'ice', COLOR.ice, g.stats.shatter)
  g.fx.burst(e, COLOR.cyan, 24, 8, 390)
  g.sound('ice')
  for (const n of g.enemies) {
    if (n !== e && n.alive && dist2(n, e) < (g.stats.shatter + n.r) ** 2) g.damage(n, VIRUS.shatter * g.stats.power)
  }
}
export function shoot(g: Game) {
  const p = g.player,
    l = p.load,
    def = LOADS[l],
    s = g.stats
  if (p.locked > 0 || p.cds[l] > 0) return
  p.cds[l] = def.cd * s.cd
  p.locked = PLAYER.fireLock
  const v = g.net.packet(l, g.rng() < s.crit ? PLAYER.critScale : 1)
  // A fork shares the shot's visited set across all of its projectiles.
  for (let i = 0; i < s.shots; i++) {
    const lane = i === 0 ? 0 : Math.ceil(i / 2) * (i % 2 ? 1 : -1)
    g.project(p, p.angle + lane * PLAYER.spread, def.speed, 0, true, v)
  }
  g.fx.burst({ x: p.x + Math.cos(p.angle) * 28, y: p.y + Math.sin(p.angle) * 28 }, def.color, 5, 3, 210, p.angle)
  g.sound('fire', l)
  g.log(def.name + '  //  INJECT', def.color)
}
