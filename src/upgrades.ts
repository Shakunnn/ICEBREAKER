import { BOOST as B, PLAYER, VIRUS } from './config'
export class Stats {
  hp = PLAYER.hp
  speed = PLAYER.speed
  hop = VIRUS.hop
  chain = 0
  shots = 1
  dash = PLAYER.dashCD
  turn = VIRUS.conversion
  shatter = VIRUS.shards
  drain = VIRUS.leech
  reach = 1
  crit = PLAYER.crit
  cd = 1
  blast = VIRUS.radius
  power = 1
}
export const RARITY = ['COMMON', 'RARE', 'EPIC']
type Upgrade = {
  title: string
  name: string
  desc: string
  rank: number
  apply: (s: Stats) => void
  ok?: (s: Stats) => boolean
}
export const UPGRADES: Upgrade[] = [
  {
    title: 'FAST ROUTE',
    name: '极速路由',
    desc: '传染跳跃间隔 −22%',
    rank: 0,
    apply: (s) => (s.hop = Math.max(B.minHop, s.hop * B.hop)),
    ok: (s) => s.hop > B.minHop,
  },
  {
    title: 'CHAIN REACTION',
    name: '连锁反应',
    desc: '链路传染伤害 +24%',
    rank: 1,
    apply: (s) => (s.chain += B.power),
  },
  {
    title: 'FORK BOMB',
    name: '分裂协议',
    desc: '每次发射额外 1 枚弹体',
    rank: 2,
    apply: (s) => (s.shots += B.multi),
    ok: (s) => s.shots < B.maxMulti,
  },
  {
    title: 'GHOST WALK',
    name: '相位穿梭',
    desc: '冲刺冷却 −22%',
    rank: 0,
    apply: (s) => (s.dash = Math.max(B.minDash, s.dash * B.dash)),
    ok: (s) => s.dash > B.minDash,
  },
  {
    title: 'OVERCLOCK',
    name: '超频引擎',
    desc: '移动速度 +13%',
    rank: 0,
    apply: (s) => (s.speed = Math.min(B.maxSpeed, s.speed * B.move)),
    ok: (s) => s.speed < B.maxSpeed,
  },
  { title: 'BUFFER', name: '冗余缓存', desc: '生命上限与当前生命 +28', rank: 1, apply: (s) => (s.hp += B.hp) },
  {
    title: 'BACKDOOR',
    name: '永久后门',
    desc: '策反和炮塔控制时间 +39%',
    rank: 0,
    apply: (s) => (s.turn *= B.convert),
  },
  {
    title: 'COLD FRONT',
    name: '绝对零度',
    desc: '冻结碎裂半径 +32%',
    rank: 0,
    apply: (s) => (s.shatter *= B.shatter),
  },
  {
    title: 'LIFE TAP',
    name: '生命虹吸',
    desc: '每个窃取目标额外回复 1 HP',
    rank: 1,
    apply: (s) => (s.drain += B.drain),
  },
  {
    title: 'MESH NET',
    name: '网状互联',
    desc: '小队最大连接距离 +24%',
    rank: 0,
    apply: (s) => (s.reach *= B.reach),
  },
  {
    title: 'ZERO DAY',
    name: '零日漏洞',
    desc: '暴击概率 +14 个百分点',
    rank: 1,
    apply: (s) => (s.crit = Math.min(B.maxCrit, s.crit + B.crit)),
    ok: (s) => s.crit < B.maxCrit,
  },
  {
    title: 'QUICK LOAD',
    name: '并行加载',
    desc: '所有载荷冷却 −16%',
    rank: 2,
    apply: (s) => (s.cd = Math.max(B.minCooldown, s.cd * B.cooldown)),
    ok: (s) => s.cd > B.minCooldown,
  },
  { title: 'BLAST WAVE', name: '震荡扩容', desc: '过载爆炸半径 +24%', rank: 1, apply: (s) => (s.blast *= B.blast) },
  { title: 'KERNEL PANIC', name: '内核崩溃', desc: '全部病毒伤害 +22%', rank: 2, apply: (s) => (s.power += B.hit) },
]
export function offer(stats: Stats, rng: () => number) {
  const bag = UPGRADES.filter((u) => !u.ok || u.ok(stats))
  const cards: Upgrade[] = []
  while (cards.length < 3) {
    const pick = rng(),
      rank = pick < B.epicChance ? 2 : pick < B.epicChance + B.rareChance ? 1 : 0
    const choices = bag.filter((u) => u.rank === rank)
    const list = choices.length ? choices : bag
    const card = list[Math.floor(rng() * list.length)]
    cards.push(card)
    bag.splice(bag.indexOf(card), 1)
  }
  return cards
}
