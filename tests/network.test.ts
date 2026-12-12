import test from 'node:test'
import assert from 'node:assert/strict'
import { Enemy } from '../src/entities'
import { Network } from '../src/network'
import { VIRUS } from '../src/config'
const make = (id: number, x: number, y = 0, team = 0) => new Enemy(id, 'drone', team, { x, y })
const delay = VIRUS.hop

test('links respect squad, degree and distance, and disconnect on death / separation', () => {
  const n = new Network(),
    a = make(1, 0),
    b = make(2, 60),
    c = make(3, 110),
    outsider = make(4, 45, 0, 1)
  const all = [a, b, c, outsider]
  n.rebuild(all, 80, 1)
  assert.equal(n.links.length, 1)
  n.rebuild(all, 80, 2)
  assert.equal(n.links.length, 2)
  assert.ok(n.links.every((l) => l.a.team === l.b.team && l.d <= 80 ** 2))
  c.x = 200
  n.rebuild(all, 80, 2)
  assert.equal(n.links.length, 1)
  a.hp = 0
  n.rebuild(all, 80, 2)
  assert.equal(n.links.length, 0)
})
test('cyclic mesh terminates with one contact per ID, even when two branches arrive together', () => {
  const n = new Network(),
    units = [make(1, 0), make(2, 80), make(3, 80, 80), make(4, 0, 80)]
  n.rebuild(units, 90, 2)
  assert.equal(n.links.length, 4)
  const v = n.packet(0),
    contacts: number[] = []
  const apply = (e: Enemy) => contacts.push(e.id)
  n.infect(units[0], v, delay, apply)
  assert.equal(n.infect(units[0], v, delay, apply), false)
  n.step(delay - 0.01, delay, apply)
  assert.deepEqual(contacts, [1])
  n.step(0.01, delay, apply)
  assert.equal(contacts.length, 3)
  n.step(delay, delay, apply)
  assert.equal(contacts.length, 4)
  for (let i = 0; i < 100; i++) n.step(delay, delay, apply)
  assert.deepEqual(contacts.sort(), [1, 2, 3, 4])
  assert.equal(n.pulses.length, 0)
  assert.equal(n.infect(units[0], n.packet(1), delay, apply), true)
})
test('a pulse is dropped when target dies, leaves range or is actively severed', () => {
  for (const mode of ['dead', 'range', 'cut']) {
    const n = new Network(),
      a = make(1, 0),
      b = make(2, 70)
    n.rebuild([a, b], 100, 2)
    const v = n.packet(3),
      contact = () => {}
    n.infect(a, v, delay, contact)
    if (mode === 'dead') b.hp = 0
    if (mode === 'range') b.x = 105
    if (mode === 'cut') n.cut(a)
    n.step(delay, delay, contact)
    assert.equal(v.visited.size, 1)
    assert.equal(n.pulses.length, 0)
  }
})
test('the last packet emitted before source destruction can finish a multi-hop chain', () => {
  const n = new Network(),
    units = Array.from({ length: 42 }, (_, i) => make(i, 60 * i))
  n.rebuild(units, 61, 2)
  const v = n.packet(0),
    apply = (u: Enemy) => {
      u.hp = 0
    }
  n.infect(units[0], v, delay, apply)
  for (let i = 0; i < 44; i++) {
    n.rebuild(units, 61, 2)
    n.step(delay, delay, apply)
  }
  assert.equal(v.visited.size, 42)
  assert.equal(n.pulses.length, 0)
})
