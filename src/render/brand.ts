import { COLOR as C } from '../config'
import { local, poly, type Ctx } from './pen'
const K = C.ink,
  W = C.paper
export function brand(c: Ctx) {
  local(c, 25, 17)
  for (let i = 0; i < 3; i++) {
    const x = i * 12
    poly(c, [x, 32, x + 14, 2, x + 24, 2, x + 10, 32], i === 2 ? C.cyan : K)
  }
  wordmark(c, 62, 6, 1)
  c.restore()
}
export function wordmark(c: Ctx, x: number, y: number, size: number) {
  local(c, x, y, 0, size)
  c.transform(1, 0, -0.17, 1, 0, 0)
  // Hand-lettered, stencil-cut wordmark.
  const paths: Record<string, number[][]> = {
    I: [[0, 0, 5, 0, 5, 20, 0, 20]],
    C: [[16, 0, 16, 4, 5, 4, 5, 16, 16, 16, 16, 20, 3, 20, 0, 17, 0, 3, 3, 0]],
    E: [[0, 0, 16, 0, 16, 4, 5, 4, 5, 8, 14, 8, 14, 12, 5, 12, 5, 16, 16, 16, 16, 20, 0, 20]],
    B: [
      [0, 0, 14, 0, 17, 3, 17, 8, 15, 10, 17, 12, 17, 17, 14, 20, 0, 20],
      [5, 4, 12, 4, 12, 8, 5, 8],
      [5, 12, 12, 12, 12, 16, 5, 16],
    ],
    R: [
      [0, 0, 14, 0, 17, 3, 17, 10, 13, 13, 18, 20, 12, 20, 7, 13, 5, 13, 5, 20, 0, 20],
      [5, 4, 12, 4, 12, 9, 5, 9],
    ],
    A: [
      [0, 20, 0, 4, 4, 0, 14, 0, 17, 3, 17, 20, 12, 20, 12, 14, 5, 14, 5, 20],
      [5, 4, 12, 4, 12, 10, 5, 10],
    ],
    K: [[0, 0, 5, 0, 5, 8, 11, 0, 17, 0, 10, 10, 18, 20, 11, 20, 5, 12, 5, 20, 0, 20]],
  }
  for (const ch of 'ICEBREAKER') {
    paths[ch].forEach((p, i) => poly(c, p, i ? W : K))
    c.translate(ch === 'I' ? 7.5 : 19, 0)
  }
  c.restore()
}
