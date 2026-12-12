import { dist2, type Enemy, type Infection } from './entities'
import type { Load } from './config'

export type Link = { a: Enemy; b: Enemy; d: number }
type Pulse = { from: Enemy; to: Enemy; virus: Infection; left: number; total: number }
type Contact = (enemy: Enemy, virus: Infection, from?: Enemy) => void
// Build a short spanning forest first. Spare ports then form local redundant loops.
export class Network {
  links: Link[] = []
  pulses: Pulse[] = []
  private graph = new Map<number, Enemy[]>()
  private serial = 0
  range = 0
  packet(load: Load, mult = 1): Infection {
    return { load, mult, visited: new Set(), id: ++this.serial }
  }
  clear() {
    this.links = []
    this.pulses = []
    this.graph.clear()
  }
  rebuild(units: Enemy[], range: number, degree: number) {
    this.range = range
    const candidates: Link[] = [],
      parent = new Map<number, number>()
    this.links = []
    this.graph.clear()
    for (let i = 0; i < units.length; i++) {
      const a = units[i]
      if (!a.alive || a.offline > 0) continue
      parent.set(a.id, a.id)
      this.graph.set(a.id, [])
      for (let j = 0; j < i; j++) {
        const b = units[j]
        if (a.team !== b.team || !b.alive || b.offline > 0) continue
        const d = dist2(a, b)
        if (d <= range * range) candidates.push({ a, b, d })
      }
    }
    const root = (x: number) => {
      while (parent.get(x) !== x) x = parent.get(x)!
      return x
    }
    candidates.sort((a, b) => a.d - b.d)
    const redundant: Link[] = []
    const add = (edge: Link) => {
      const { a, b } = edge,
        aa = this.graph.get(a.id)!,
        bb = this.graph.get(b.id)!
      if (aa.length >= degree || bb.length >= degree) return false
      aa.push(b)
      bb.push(a)
      this.links.push(edge)
      return true
    }
    for (const edge of candidates) {
      const u = root(edge.a.id),
        v = root(edge.b.id)
      if (u === v) redundant.push(edge)
      else if (add(edge)) parent.set(u, v)
    }
    for (const edge of redundant) add(edge)
  }
  cut(unit: Enemy) {
    this.links = this.links.filter((l) => l.a !== unit && l.b !== unit)
    for (const n of this.graph.get(unit.id) ?? []) {
      this.graph.set(
        n.id,
        (this.graph.get(n.id) ?? []).filter((e) => e !== unit),
      )
    }
    this.graph.delete(unit.id)
    // Already emitted packets survive source destruction. A WARDEN cut cancels even those.
    this.pulses = this.pulses.filter((p) => p.from !== unit && p.to !== unit)
  }
  infect(unit: Enemy, virus: Infection, hop: number, onContact: Contact, from?: Enemy) {
    if (!unit.alive || virus.visited.has(unit.id)) return false
    virus.visited.add(unit.id)
    for (const to of this.graph.get(unit.id) ?? []) {
      if (
        !to.alive ||
        virus.visited.has(to.id) ||
        unit.offline > 0 ||
        to.offline > 0 ||
        dist2(unit, to) > this.range ** 2
      )
        continue
      this.pulses.push({ from: unit, to, virus, left: hop, total: hop })
    }
    onContact(unit, virus, from)
    return true
  }
  step(dt: number, hop: number, contact: Contact) {
    // Only advance the pulses present at the start of this tick.
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i]
      if ((p.left -= dt) > 1e-8) continue
      this.pulses.splice(i, 1)
      if (p.from.offline > 0 || p.to.offline > 0 || dist2(p.from, p.to) > this.range ** 2) continue
      this.infect(p.to, p.virus, hop, contact, p.from)
    }
  }
}
