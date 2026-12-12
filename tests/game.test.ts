import test from 'node:test'
import assert from 'node:assert/strict'
import { AI, LOADS, PLAYER, VIEW, VIRUS, LIMIT, type Load } from '../src/config'
import { angle, blankControls, dist2, type Controls } from '../src/entities'
import { Game } from '../src/game'
import { applyVirus } from '../src/payloads'
import { UPGRADES, Stats, offer } from '../src/upgrades'
import { updateEnemy } from '../src/ai'

function step(g: Game, seconds: number, input: Partial<Controls> = {}) {
  const c = { ...blankControls(), ...input }
  for (let i = 0; i < Math.round(seconds / VIEW.step); i++) g.tick(VIEW.step, c)
}
function arena() {
  const g = new Game(() => 0.85)
  g.start()
  g.enemies = []
  g.net.clear()
  return g
}
test('immediate movement, initial single shot infects all 4 nodes in its squad', () => {
  const g = new Game(() => 0.5),
    p = g.player
  g.tick(VIEW.step, { ...blankControls(), my: 1, aim: angle(p, g.enemies[7]), fire: true })
  assert.equal(g.phase, 'play')
  assert.ok(p.y > 349)
  assert.equal(g.shots.count, 1)
  step(g, 0.92)
  assert.equal(g.bestChain, 4)
  assert.ok(g.score > 0 && g.kills >= 2)
  assert.ok(g.fx.marks.length)
  assert.equal(g.chainNow, 4)
  assert.ok(g.multiplier(4) > g.multiplier(1))
})
test('overload charges, then damages nearby units outside the squad', () => {
  const g = arena(),
    a = g.spawn('drone', 1, { x: 260, y: 300 }),
    b = g.spawn('sniper', 2, { x: 290, y: 300 })
  applyVirus(g, a, g.net.packet(0))
  assert.equal(a.hp, a.maxHP - LOADS[0].damage)
  assert.equal(b.hp, b.maxHP)
  step(g, VIRUS.fuse + 0.02)
  assert.equal(a.alive, false)
  assert.ok(b.hp < b.maxHP)
})
test('turncoat attacks former enemies and self-destructs after timeout', () => {
  const g = arena(),
    a = g.spawn('drone', 1, { x: 260, y: 300 })
  g.spawn('tank', 2, { x: 440, y: 300 })
  applyVirus(g, a, g.net.packet(1))
  assert.equal(a.ally, true)
  step(g, 0.13)
  assert.ok(g.shots.items.slice(0, g.shots.count).some((b) => b.friendly))
  a.hacked = VIEW.step
  step(g, 0.02)
  assert.ok(!a.alive)
})
test('freeze immobilizes, amplifies damage, then shatters into adjacent enemies', () => {
  const g = arena(),
    a = g.spawn('sniper', 1, { x: 220, y: 331 }),
    b = g.spawn('tank', 2, { x: 310, y: 331 })
  applyVirus(g, a, g.net.packet(2))
  step(g, 0.22)
  assert.equal(a.x, 220)
  assert.equal(a.y, 331)
  const hp = a.hp
  g.damage(a, 10)
  assert.equal(hp - a.hp, 10 * VIRUS.brittle)
  g.damage(a, 100)
  step(g, 0.02)
  assert.equal(b.hp, b.maxHP - VIRUS.shatter)
})
test('siphon rewards credits and health once per node, and creates return beams', () => {
  const g = arena(),
    a = g.spawn('drone', 1, { x: 200, y: 330 })
  g.spawn('drone', 1, { x: 330, y: 330 })
  g.rebuild()
  g.player.hp = 60
  const v = g.net.packet(3)
  g.net.infect(a, v, VIRUS.hop, (e, v) => applyVirus(g, e, v))
  step(g, 0.2)
  assert.equal(g.credits, 2 * VIRUS.credit)
  assert.equal(g.player.hp, 60 + 2 * VIRUS.leech)
  assert.equal(g.fx.beams.length, 2)
})
test('all four loadouts have independent cooldowns and share a visited set per fork', () => {
  const g = new Game(() => 0.6)
  g.stats.shots = 2
  for (const n of [0, 1, 2, 3] as Load[]) {
    g.select(n)
    step(g, 0.1, { fire: true, aim: Math.PI / 2 })
    assert.ok(g.player.cds[n] > 0)
    const pair = g.shots.items.slice(0, g.shots.count).filter((b) => b.virus?.load === n)
    assert.equal(pair.length, 2)
    assert.equal(pair[0].virus, pair[1].virus)
    assert.equal(pair[1].virus?.load, n)
  }
  assert.ok(g.player.cds.slice(1).every((t) => t > 0))
})
test('each virus hacks a turret, which fires friendly rounds and eventually reboots', () => {
  for (const l of [0, 1, 2, 3] as Load[]) {
    const g = arena(),
      u = g.spawn('turret', 0, { x: 160, y: 260 })
    g.spawn('tank', 1, { x: 410, y: 230 })
    applyVirus(g, u, g.net.packet(l))
    assert.equal(u.ally, true)
    updateEnemy(g, u, 0.1)
    assert.equal(g.shots.items[0].friendly, true)
    assert.equal(g.shots.count, 1)
    updateEnemy(g, u, VIRUS.hack)
    assert.equal(u.ally, false)
    assert.ok(u.alive)
  }
})
test('tank shield attenuates frontal damage, a network hop bypasses it', () => {
  const g = arena(),
    t = g.spawn('tank', 0, { x: 260, y: 349 }),
    n = g.spawn('drone', 0, { x: 270, y: 300 })
  applyVirus(g, t, g.net.packet(3))
  const reduced = t.maxHP - t.hp
  applyVirus(g, t, g.net.packet(3), n)
  const full = t.maxHP - t.hp - reduced
  assert.ok(Math.abs(reduced / full - VIRUS.shield) < 1e-8)
})
test('walking stops at the firewall, phase dash crosses it with invincibility', () => {
  const g = new Game(),
    p = g.player,
    w = g.level.walls[0]
  p.x = w.x + w.w / 2
  p.y = w.y + w.h + PLAYER.radius + 7
  step(g, 0.13, { my: -1 })
  assert.equal(p.y, w.y + w.h + PLAYER.radius)
  step(g, 0.15, { my: -1, dash: true })
  assert.ok(p.y < w.y - PLAYER.radius)
  g.hurt(30)
  assert.equal(p.hp, PLAYER.hp)
  assert.ok(p.dashCD > 0)
  step(g, 0.12)
  g.hurt(30)
  g.hurt(30)
  assert.equal(p.hp, 70)
})
test('stackable upgrades, unique choices and deterministic sector transition', () => {
  const s = new Stats()
  assert.ok(UPGRADES.length >= 12)
  for (const u of UPGRADES) {
    const before = JSON.stringify(s)
    u.apply(s)
    const after = JSON.stringify(s)
    u.apply(s)
    assert.notEqual(before, after)
    assert.notEqual(JSON.stringify(s), after)
  }
  assert.equal(new Set(offer(s, () => 0.2)).size, 3)
  const g = arena()
  g.spawn('turret', 1, { x: 120, y: 245 }).hacked = 2
  step(g, VIEW.step)
  assert.equal(g.phase, 'upgrade')
  assert.equal(g.cards.length, 3)
  g.choose(0)
  assert.equal(g.index, 1)
  assert.equal(g.phase, 'play')
  assert.ok(g.remaining > 0)
})
test('WARDEN telegraphs a cut, cancels packets, goes offline, and reconnects', () => {
  const g = arena(),
    w = g.spawn('boss', 0, { x: 160, y: 300 })
  g.spawn('drone', 0, { x: 240, y: 300 })
  g.rebuild()
  applyVirus(g, w, g.net.packet(3))
  assert.equal(w.sever, AI.boss.cutTell)
  step(g, 0.32)
  assert.equal(g.net.links.length, 1)
  g.net.infect(w, g.net.packet(2), VIRUS.hop, () => {})
  assert.ok(g.net.pulses.length)
  step(g, 0.13)
  assert.equal(g.net.links.length, 0)
  assert.equal(g.net.pulses.length, 0)
  assert.ok(w.offline > 0)
  step(g, AI.boss.cutTime + 0.1)
  assert.ok(g.net.links.length)
})
test('pause, death, retry, endless rollover, capped effects and projectile pools', () => {
  const g = new Game()
  g.start()
  g.pause()
  step(g, 1)
  assert.equal(g.elapsed, 0)
  g.pause()
  g.hurt(120)
  assert.equal(g.phase, 'loss')
  assert.equal(g.taken, 100)
  g.restart()
  assert.equal(g.player.hp, 100)
  assert.equal(g.taken, 0)
  assert.equal(g.phase, 'play')
  g.restart(true)
  g.enter(5)
  g.damage(g.enemies[0], 1e6)
  step(g, 0.02)
  assert.equal(g.phase, 'upgrade')
  g.choose(1)
  assert.equal(g.index, 6)
  assert.ok(g.level.factor > 1)
  g.fx.burst(g.player, 'red', 9999)
  for (let i = 0; i < 999; i++) {
    g.fx.burn(g.player, 15)
    g.project(g.player, 0, 1, 1)
  }
  assert.equal(g.fx.particles.count, LIMIT.particles)
  assert.equal(g.fx.marks.length, LIMIT.marks)
  assert.equal(g.shots.count, LIMIT.shots)
})

test('six-sector campaign using control inputs only, all three boss phases, victory and restart', () => {
  let seed = 1
  const g = new Game(() => (seed = (seed * 48271) % 2147483647) / 2147483647)
  const phases = new Set<number>(),
    cleared: number[] = [],
    used = new Set<Load>()
  const priority = [
    'FORK BOMB',
    'KERNEL PANIC',
    'QUICK LOAD',
    'LIFE TAP',
    'BUFFER',
    'ZERO DAY',
    'BLAST WAVE',
    'CHAIN REACTION',
  ]
  for (let i = 0; i < 180 / VIEW.step; i++) {
    if (g.phase === 'upgrade') {
      cleared.push(g.index)
      assert.equal(new Set(g.cards).size, 3)
      const ranks = g.cards.map((u) => {
        const k = priority.indexOf(u.title)
        return k < 0 ? 99 : k
      })
      g.choose(ranks.indexOf(Math.min(...ranks)))
    }
    if (g.phase === 'win' || g.phase === 'loss') break
    const p = g.player,
      targets = g.enemies.filter((e) => !e.ally).sort((a, b) => dist2(a, p) - dist2(b, p))
    const near = targets[0],
      boss = targets.find((e) => e.kind === 'boss')
    if (boss) phases.add(boss.phase)
    const target = boss && (!near || dist2(near, p) > 150 ** 2) ? boss : near
    const f = i * VIEW.step,
      dx = 640 + 360 * Math.cos(f * 0.66) - p.x,
      dy = 350 + 188 * Math.sin(f * 0.97) - p.y
    const dir = Math.atan2(dy, dx)
    const load = ([0, 3, 2, 1] as Load[]).find((l) => p.cds[l] === 0)
    if (load !== undefined && p.locked <= 0) {
      g.select(load)
      used.add(load)
    }
    g.tick(VIEW.step, {
      mx: Math.cos(dir),
      my: Math.sin(dir),
      aim: target ? angle(p, target) : 0,
      fire: !!target,
      dash: !!near && dist2(near, p) < 92 ** 2,
    })
  }
  assert.deepEqual(cleared, [0, 1, 2, 3, 4])
  assert.deepEqual([...phases], [0, 1, 2])
  assert.equal(used.size, 4)
  assert.equal(g.phase, 'win')
  assert.ok(g.kills > 140 && g.bestChain >= 6)
  g.restart()
  assert.equal(g.index, 0)
  assert.equal(g.kills, 0)
  assert.equal(g.phase, 'play')
})
test('boss fires ring, deploys reinforcement team, warns then charges and changes speed by phase', () => {
  const g = arena(),
    boss = g.spawn('boss', 0, { x: 240, y: 320 })
  boss.swarm = boss.charge = boss.fire = 0
  updateEnemy(g, boss, VIEW.step)
  assert.equal(g.shots.count, AI.boss.ringSize[0])
  assert.equal(g.enemies.length, 1 + AI.boss.swarmSize[0])
  assert.ok(g.enemies.every((e) => e.team === boss.team))
  assert.ok(boss.warning > 0)
  const origin = boss.x
  step(g, AI.boss.dashTell + 0.12)
  assert.ok(boss.x > origin + 50)
  g.damage(boss, boss.maxHP * 0.4)
  updateEnemy(g, boss, VIEW.step)
  assert.equal(boss.phase, 1)
  g.damage(boss, boss.maxHP * 0.3)
  updateEnemy(g, boss, VIEW.step)
  assert.equal(boss.phase, 2)
})
test('sector anomalies trigger tracing, enemy speed boosts and downward packet rain', () => {
  for (const index of [1, 2, 3, 4]) {
    const g = new Game()
    g.start()
    g.enter(index)
    g.eventCD = VIEW.step * 2
    step(g, VIEW.step)
    if (index === 2 || index === 4) assert.ok(g.alert)
    step(g, VIEW.step)
    if (index === 1 || index === 4) assert.ok(g.speed > g.level.speed)
    if (index === 2 || index === 4) assert.ok(g.taken > 0)
    if (index === 3) assert.ok(g.shots.count > 0 && g.shots.items[0].vy > 0)
  }
})
