import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { expect, it } from 'vitest'

// The shell draws the icon at 24 DIP times the display scale, so 24 at 100% and
// 48 at 200%; it takes the nearest frame in the .ico and stretches it when that
// size is missing. A resampled frame is what made the taskbar mark read as a
// blob: at 48 px the 3.5-unit gap is 1.68 px, and anti-aliasing turns it grey.
// These sizes therefore have to be drawn on the pixel grid, not resized.
const TASKBAR = [16, 20, 24, 30, 32, 36, 40, 42, 48, 60, 72]
// The window icon handed to Windows at run time; the shell halves it for a 200%
// taskbar, so it must be the 48 px frame doubled rather than a separate drawing.
const RUNTIME = 96
const SIZES = [...TASKBAR, RUNTIME, 64, 128, 256].sort((a, b) => a - b)
// The two inks the generator paints; a frame carrying a third is a resample.
const BACK = 0x8b949e
const FRONT = 0x006dcf

const icon = (() => {
  const data = readFileSync('src-tauri/icons/icon.ico')
  const frames = new Map()
  for (let index = 0; index < data.readUInt16LE(4); index += 1) {
    const at = 6 + index * 16
    const side = data[at] || 256
    const bytes = data.readUInt32LE(at + 8)
    const offset = data.readUInt32LE(at + 12)
    frames.set(side, decodePng(data.subarray(offset, offset + bytes)))
  }
  return frames
})()

function frame(size) {
  const found = icon.get(size)
  expect(found, `icon.ico has no ${size}px frame`).toBeDefined()
  return found
}

/** RGBA pixels of one 8-bit PNG, the only encoding the generator writes. */
function decodePng(bytes) {
  let at = 8
  let width = 0
  let height = 0
  const chunks = []
  while (at < bytes.length) {
    const length = bytes.readUInt32BE(at)
    const type = bytes.toString('ascii', at + 4, at + 8)
    const body = bytes.subarray(at + 8, at + 8 + length)
    at += 12 + length
    if (type === 'IHDR') {
      width = body.readUInt32BE(0)
      height = body.readUInt32BE(4)
      expect([body[8], body[9], body[12]], '8-bit RGBA, not interlaced').toEqual([8, 6, 0])
    } else if (type === 'IDAT') {
      chunks.push(body)
    } else if (type === 'IEND') {
      break
    }
  }

  const raw = inflateSync(Buffer.concat(chunks))
  const stride = width * 4
  const pixels = Buffer.alloc(height * stride)
  const blank = Buffer.alloc(stride)
  for (let y = 0; y < height; y += 1) {
    const start = y * (stride + 1)
    const line = raw.subarray(start + 1, start + 1 + stride)
    const previous = y === 0 ? blank : pixels.subarray((y - 1) * stride, y * stride)
    unfilter(raw[start], line, pixels.subarray(y * stride, (y + 1) * stride), previous)
  }
  return { width, height, pixels }
}

function unfilter(kind, line, target, previous) {
  const bpp = 4
  for (let index = 0; index < line.length; index += 1) {
    const left = index >= bpp ? target[index - bpp] : 0
    const up = previous[index]
    const corner = index >= bpp ? previous[index - bpp] : 0
    const byte = line[index]
    const value = [
      byte,
      byte + left,
      byte + up,
      byte + ((left + up) >> 1),
      byte + paeth(left, up, corner),
    ][kind]
    target[index] = kind === 0 ? byte : value & 0xff
  }
}

function paeth(left, up, corner) {
  const estimate = left + up - corner
  const [a, b, c] = [
    Math.abs(estimate - left),
    Math.abs(estimate - up),
    Math.abs(estimate - corner),
  ]
  if (a <= b && a <= c) return left
  return b <= c ? up : corner
}

function stats(frame) {
  const colours = new Set()
  let soft = 0
  for (let at = 0; at < frame.pixels.length; at += 4) {
    const alpha = frame.pixels[at + 3]
    if (alpha === 0) continue
    if (alpha < 255) soft += 1
    colours.add(frame.pixels.readUInt32LE(at) & 0xffffff)
  }
  return { soft, colours: colours.size }
}

it('the_app_icon_carries_a_frame_for_every_size_the_shell_asks_for', () => {
  expect([...icon.keys()].sort((a, b) => a - b)).toEqual(SIZES)
})

it('every_taskbar_frame_is_drawn_on_the_pixel_grid', () => {
  const resampled = [...TASKBAR, RUNTIME].flatMap((size) => {
    const { soft, colours } = stats(frame(size))
    return soft === 0 && colours <= 2 ? [] : [`${size}px: ${soft} soft pixels, ${colours} colours`]
  })
  expect(resampled, 'frames that still come from the master instead of the grid').toEqual([])
})

it('the_window_icon_is_the_200_percent_taskbar_frame_doubled', () => {
  const small = frame(48)
  const large = frame(RUNTIME)
  for (let y = 0; y < small.height; y += 1) {
    for (let x = 0; x < small.width; x += 1) {
      const at = (y * small.width + x) * 4
      const source = small.pixels.subarray(at, at + 4)
      for (const [dx, dy] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ]) {
        const to = ((y * 2 + dy) * large.width + x * 2 + dx) * 4
        expect([...large.pixels.subarray(to, to + 4)], `pixel ${x},${y}`).toEqual([...source])
      }
    }
  }
})

it('the_front_window_never_touches_a_rear_one', () => {
  const fused = [...TASKBAR, RUNTIME].filter((size) => touching(frame(size)) > 0)
  expect(fused, 'frames where the panes have run together').toEqual([])
})

/** Blue pixels with an opaque grey neighbour: the mark read as one shape. */
function touching(frame) {
  const pixel = (x, y) => {
    if (x < 0 || y < 0 || x >= frame.width || y >= frame.height) return null
    const at = (y * frame.width + x) * 4
    const [r, g, b, alpha] = frame.pixels.subarray(at, at + 4)
    return alpha === 255 ? (r << 16) | (g << 8) | b : null
  }
  let count = 0
  for (let y = 0; y < frame.height; y += 1) {
    for (let x = 0; x < frame.width; x += 1) {
      if (pixel(x, y) !== FRONT) continue
      for (const [dx, dy] of [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ]) {
        if (pixel(x + dx, y + dy) === BACK) count += 1
      }
    }
  }
  return count
}
