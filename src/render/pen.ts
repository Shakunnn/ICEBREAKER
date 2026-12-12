import { COLOR as C } from '../config'
import { TAU } from '../entities'

export type Ctx = CanvasRenderingContext2D
const font = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, "Liberation Mono", monospace'
export function label(
  c: Ctx,
  s: string,
  x: number,
  y: number,
  size = 12,
  color: string = C.ink,
  weight = 600,
  align: CanvasTextAlign = 'left',
  spacing = 0,
) {
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.font = weight + ' ' + size + 'px ' + font
  if (spacing) c.letterSpacing = spacing + 'px'
  c.fillText(s, x, y)
  if (spacing) c.letterSpacing = '0px'
}
export function line(c: Ctx, points: number[], color: string, w = 1, fill?: string) {
  c.beginPath()
  c.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  if (fill) {
    c.closePath()
    c.fillStyle = fill
    c.fill()
  }
  if (w) {
    c.strokeStyle = color
    c.lineWidth = w
    c.stroke()
  }
}
export function poly(c: Ctx, p: number[], color: string, edge?: string, w = 1) {
  line(c, p, edge ?? color, edge ? w : 0, color)
}
export function box(c: Ctx, x: number, y: number, w: number, h: number, fill: string, border?: string, lw = 1) {
  c.fillStyle = fill
  c.fillRect(x, y, w, h)
  if (border) {
    c.strokeStyle = border
    c.lineWidth = lw
    c.strokeRect(x, y, w, h)
  }
}
export function panel(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  stroke?: string,
  lw = 1,
  k = 8,
) {
  poly(c, [x, y, x + w - k, y, x + w, y + k, x + w, y + h, x + k, y + h, x, y + h - k], fill, stroke, lw)
}
export function arc(c: Ctx, x: number, y: number, r: number, col: string, w = 1, a = 0, b = TAU) {
  c.beginPath()
  c.arc(x, y, r, a, b)
  if (w) {
    c.strokeStyle = col
    c.lineWidth = w
    c.stroke()
  } else {
    c.fillStyle = col
    c.fill()
  }
}
export function ngon(
  c: Ctx,
  x: number,
  y: number,
  r: number,
  n: number,
  a: number,
  fill: string,
  stroke?: string,
  lw = 1,
) {
  c.beginPath()
  for (let i = 0; i < n; i++) c.lineTo(x + r * Math.cos(a + (TAU * i) / n), y + r * Math.sin(a + (TAU * i) / n))
  c.closePath()
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = lw
    c.stroke()
  }
}
export function local(c: Ctx, x: number, y: number, a = 0, s = 1) {
  c.save()
  c.translate(x, y)
  if (a) c.rotate(a)
  if (s !== 1) c.scale(s, s)
}
export function ticks(c: Ctx, r: number, n: number, color: string, len = 3, w = 1) {
  c.save()
  for (let i = 0; i < n; i++) {
    box(c, r, -w / 2, len, w, color)
    c.rotate(TAU / n)
  }
  c.restore()
}
export function brackets(c: Ctx, x: number, y: number, r: number, color: string, w = 1, k = 7) {
  local(c, x, y)
  for (let i = 0; i < 4; i++) {
    line(c, [-r + k, -r, -r, -r, -r, -r + k], color, w)
    c.rotate(Math.PI / 2)
  }
  c.restore()
}
export const pad = (n: number, s = 2) => String(n).padStart(s, '0')
export const clock = (n: number) => pad(Math.floor(n / 60)) + ':' + pad(Math.floor(n % 60))
export function stripe(c: Ctx, x: number, y: number, w: number, h: number, col: string, step = 7) {
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  for (let i = 0; i < w + h; i += step) line(c, [x + i - h, y + h, x + i, y], col, step * 0.38)
  c.restore()
}
