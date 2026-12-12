import type { Sound } from './entities'

export class Synth {
  private ctx?: AudioContext
  private bus?: GainNode
  private noise?: AudioBuffer
  private next = 0
  private beat = 0
  private last = new Map<Sound, number>()
  constructor(private muted: boolean) {}
  unlock() {
    if (this.muted) return
    try {
      if (!this.ctx) {
        const ac = (this.ctx = new AudioContext())
        this.bus = ac.createGain()
        this.bus.gain.value = 0.42
        const limit = ac.createDynamicsCompressor()
        limit.threshold.value = -12
        limit.ratio.value = 12
        this.bus.connect(limit).connect(ac.destination)
        this.noise = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate)
        const samples = this.noise.getChannelData(0)
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
    } catch {
      /* Audio unavailable, simulation remains playable. */
    }
  }
  mute(value: boolean) {
    this.muted = value
    if (!value) this.unlock()
    if (this.bus && this.ctx) this.bus.gain.setTargetAtTime(value ? 0 : 0.42, this.ctx.currentTime, 0.012)
  }
  private tone(type: OscillatorType | 'noise', hz: number, end: number, len: number, vol: number, delay = 0) {
    const ac = this.ctx!,
      at = ac.currentTime + delay
    const amp = ac.createGain()
    amp.gain.setValueAtTime(0.0001, at)
    amp.gain.linearRampToValueAtTime(vol, at + 0.004)
    amp.gain.exponentialRampToValueAtTime(0.0001, at + len)
    amp.connect(this.bus!)
    if (type === 'noise') {
      const src = ac.createBufferSource(),
        filter = ac.createBiquadFilter()
      src.buffer = this.noise!
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(hz, at)
      filter.frequency.exponentialRampToValueAtTime(end, at + len)
      src.connect(filter).connect(amp)
      src.start(at)
      src.stop(at + len)
    } else {
      const osc = ac.createOscillator()
      osc.type = type
      osc.frequency.setValueAtTime(hz, at)
      osc.frequency.exponentialRampToValueAtTime(end, at + len)
      osc.connect(amp)
      osc.start(at)
      osc.stop(at + len)
    }
  }
  play = (event: Sound, n = 0) => {
    if (this.muted || !this.ctx || !this.bus) return
    const now = this.ctx.currentTime
    if (now - (this.last.get(event) ?? -1) < (event === 'hop' ? 0.01 : 0.04)) return
    this.last.set(event, now)
    const t = this.tone.bind(this)
    switch (event) {
      case 'fire':
        t('sawtooth', 610 + n * 110, 85, 0.093, 0.16)
        t('noise', 5500, 800, 0.065, 0.23)
        break
      case 'hop': {
        const f = 330 * 2 ** (Math.min(n, 18) / 12)
        t('sine', f, f * 1.5, 0.14, 0.21)
        break
      }
      case 'blast':
        t('noise', 1100, 85, 0.32, 0.52)
        t('sine', 142, 33, 0.33, 0.68)
        break
      case 'turn':
        t('square', 190, 610, 0.19, 0.09)
        t('triangle', 605, 245, 0.21, 0.18, 0.085)
        break
      case 'freeze':
        t('triangle', 1320, 2110, 0.26, 0.12)
        t('noise', 6500, 2400, 0.22, 0.12)
        break
      case 'ice':
        for (let i = 0; i < 3; i++) t('sine', 1350 + i * 450, 510, 0.18, 0.13, i * 0.025)
        break
      case 'drain':
        t('sine', 255, 940, 0.19, 0.23)
        t('sine', 780, 1160, 0.11, 0.13, 0.07)
        break
      case 'dash':
        t('noise', 390, 4100, 0.22, 0.55)
        t('triangle', 270, 52, 0.18, 0.25)
        break
      case 'hurt':
        t('square', 116, 44, 0.25, 0.28)
        t('noise', 3300, 285, 0.17, 0.52)
        break
      case 'alarm':
        for (let i = 0; i < 2; i++) t('sawtooth', 275, 440, 0.19, 0.14, i * 0.2)
        break
      case 'upgrade':
      case 'win':
        for (const [i, f] of [330, 440, 660, 880, 1320].entries())
          t('triangle', f, f, 0.38, 0.24, i * (event === 'win' ? 0.12 : 0.052))
        break
      case 'swap':
        t('square', 405 + 85 * n, 663 + 85 * n, 0.064, 0.09)
        break
      case 'dead':
        t('sawtooth', 246, 27, 1.2, 0.32)
        t('noise', 3100, 160, 0.47, 0.27)
        break
      case 'enemy':
        t('triangle', 275, 120, 0.16, 0.15)
    }
  }
  music(playing: boolean, boss: boolean) {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted || !playing) return
    const now = this.ctx.currentTime
    this.next = Math.max(this.next, now)
    while (this.next < now + 0.09) {
      const delay = this.next - now,
        i = this.beat % 16,
        root = [55, 55, 41.2, 49][Math.floor(this.beat / 16) % 4]
      if (i % 4 === 0) this.tone('sine', 155, 38, 0.28, 0.55, delay)
      if (i === 4 || i === 12) this.tone('noise', 2200, 620, 0.16, 0.22, delay)
      if (i % 2 === 0 || boss) this.tone('noise', 9800, 5400, 0.058, i % 4 === 2 ? 0.095 : 0.048, delay)
      if ([0, 3, 6, 7, 10, 12, 14].includes(i)) {
        const bass = root * (i === 7 || i === 14 ? 2 : 1)
        this.tone('triangle', bass * 1.05, bass, 0.28, 0.39, delay)
        this.tone('sawtooth', bass, bass, 0.135, 0.069, delay)
      }
      if (i % 4 === 3) this.tone('sine', root * 12, root * 12, 0.33, 0.043, delay)
      this.beat++
      this.next += 60 / (boss ? 152 : 134) / 4
    }
  }
}
