import { VIEW, LOADS } from './config'
import { Game } from './game'
import { Input } from './input'
import { Renderer } from './render'
import { Synth } from './audio'
import { loadPrefs, savePrefs } from './storage'

const canvas = document.querySelector('canvas')!
const prefs = loadPrefs(),
  game = new Game(),
  audio = new Synth(prefs.muted)
game.home()
const render = new Renderer(canvas),
  input = new Input(canvas, game, audio, prefs)
game.sound = audio.play
game.onFinish = (score) => {
  prefs.high = Math.max(score, prefs.high)
  savePrefs(prefs)
}
let status = ''
let previous = performance.now(),
  accumulator = 0
function frame(now: number) {
  const dt = Math.max(0, Math.min(0.1, (now - previous) / 1000))
  previous = now
  accumulator += dt
  while (accumulator >= VIEW.step) {
    if (game.fx.stop > 0 && game.phase === 'play') game.fx.stop -= VIEW.step
    else {
      const control = input.sample()
      if (game.phase === 'ready') game.player.angle = control.aim
      game.tick(VIEW.step, control)
    }
    accumulator -= VIEW.step
  }
  audio.music(game.phase === 'play', game.level.number === 5)
  render.frame(game, input, prefs, dt)
  const current =
    game.phase === 'menu' || game.phase === 'pause' || game.phase === 'settings'
      ? game.phase + ' / ' + input.focus()
      : [game.phase, game.index + 1, game.player.hp, LOADS[game.player.load].name, game.score, game.bestChain].join(
          ' / ',
        )
  if (status !== current) {
    status = current
    canvas.setAttribute('aria-label', 'ICEBREAKER / ' + current)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
