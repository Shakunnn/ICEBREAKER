import { ENTRY as entry, PORTS as ports, LEVEL, SECTORS, TYPES, type Kind } from './config'
import { confine, dist2, offset, resolveWalls, TAU, type Point } from './entities'
const names: Record<string, Kind> = { d: 'drone', r: 'dart', s: 'sniper', u: 'turret', t: 'tank', b: 'boss' }
export function sector(index: number) {
  const round = Math.floor(index / SECTORS.length)
  const number = index % SECTORS.length,
    cfg = SECTORS[number]
  const extra = Math.min(LEVEL.endlessSquads, round)
  return {
    ...cfg,
    number,
    round,
    squads: [
      ...cfg.squads,
      ...Array.from({ length: extra }, (_, i) => LEVEL.endlessCodes[i % LEVEL.endlessCodes.length]),
    ],
    factor: 1 + round * LEVEL.endlessHealth,
    speed: Math.min(LEVEL.speedCap, cfg.speed + round * LEVEL.endlessSpeed),
  }
}
export type Sector = ReturnType<typeof sector>
export type Spawn = { kind: Kind; pos: Point }
export function group(level: Sector, idx: number, player: Point): Spawn[] {
  let port = idx % ports.length
  while (dist2(ports[port], player) < LEVEL.spawnSafe ** 2) port = (port + 1) % ports.length
  const code = level.squads[idx]
  return Array.from(code, (type, i) => {
    const kind = names[type],
      r = TYPES[kind].r
    if (level.number === 0 && entry[idx]) {
      const [x, y] = entry[idx][i]
      return { kind, pos: { x, y } }
    }
    const pos =
      kind === 'boss'
        ? { x: 215, y: 225 }
        : offset(ports[port], (TAU * i) / code.length + idx * 0.48, LEVEL.portalRadius)
    confine(pos, r)
    resolveWalls(pos, r, level.walls)
    return { kind, pos }
  })
}
