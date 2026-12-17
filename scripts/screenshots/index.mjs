import { execFileSync, spawn } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { homedir, tmpdir } from 'node:os'
import { basename, dirname, join, resolve, win32 } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateSync } from 'node:zlib'
import { connect, sleep, waitForApp } from './cdp.mjs'
import { LOCALES, PAGES, writeSeed } from './seed.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '..', '..')
const exePath = join(repo, 'src-tauri', 'target', 'debug', 'sas-launcher.exe')
const captureScript = join(here, 'capture.ps1')
const WIDTH = 2144
const HEIGHT = 1520

const USAGE = `Usage: npm run screenshots -- [locale ...] [--sas-exe <path>]

Captures the README screenshots into docs/images/<locale>/ (2144x1520).
Locales: ${LOCALES.join(' ')} (default: all).
The SAS executable defaults to SASHome\\SASFoundation\\9.4\\sas.exe under
ProgramW6432, ProgramFiles or ProgramFiles(x86); pass --sas-exe to override.
Needs Windows, SAS 9.4, WebView2 and a built src-tauri/target/debug/sas-launcher.exe.`

export function parseArgs(argv) {
  const locales = []
  let sasExe = null
  let help = false
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--help' || arg === '-h') {
      help = true
    } else if (arg === '--sas-exe') {
      const value = argv[index + 1]
      if (!value || value.startsWith('-')) throw new Error('--sas-exe needs a path')
      sasExe = value
      index += 1
    } else if (arg.startsWith('--sas-exe=')) {
      const value = arg.slice('--sas-exe='.length)
      if (!value) throw new Error('--sas-exe needs a path')
      sasExe = value
    } else if (arg.startsWith('-')) {
      throw new Error(`unknown option ${arg}`)
    } else if (!LOCALES.includes(arg)) {
      throw new Error(`unknown locale ${arg}; expected one of ${LOCALES.join(', ')}`)
    } else if (!locales.includes(arg)) {
      locales.push(arg)
    }
  }
  return { help, locales: locales.length > 0 ? locales : help ? [] : [...LOCALES], sasExe }
}

export function findSasExe(env = process.env, exists = existsSync) {
  const roots = [env.ProgramW6432, env.ProgramFiles, env['ProgramFiles(x86)']].filter(Boolean)
  for (const root of roots) {
    const exe = win32.join(root, 'SASHome', 'SASFoundation', '9.4', 'sas.exe')
    if (exists(exe)) return exe
  }
  return null
}

function isInside(child, parent) {
  const relativePath = win32.relative(
    win32.resolve(parent).toLowerCase(),
    win32.resolve(child).toLowerCase(),
  )
  return relativePath !== '' && !relativePath.startsWith('..') && !win32.isAbsolute(relativePath)
}

export function resolveSasExe({
  explicit = null,
  env = process.env,
  exists = existsSync,
  homeDir = homedir(),
} = {}) {
  const exe = explicit ?? findSasExe(env, exists)
  if (!exe) throw new Error('SAS executable not found; pass --sas-exe <path>')
  if (!exists(exe)) throw new Error(`SAS executable not found: ${exe}`)
  if (basename(exe).toLowerCase() !== 'sas.exe') {
    throw new Error('the SAS executable must be named sas.exe')
  }
  if (homeDir && isInside(exe, homeDir)) {
    throw new Error(
      'refusing a SAS path inside the user profile: it would appear in the screenshots',
    )
  }
  return exe
}

export function childEnv({ appData, cdpPort, baseEnv = process.env }) {
  return {
    ...baseEnv,
    LOCALAPPDATA: appData,
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${cdpPort} --remote-allow-origins=*`,
  }
}

export function decodePng(buffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(signature)) {
    throw new Error('not a PNG file')
  }
  let header = null
  const chunks = []
  let offset = 8
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    const start = offset + 8
    const end = start + length
    if (end + 4 > buffer.length) throw new Error('truncated PNG chunk')
    if (type === 'IHDR') {
      header = {
        width: buffer.readUInt32BE(start),
        height: buffer.readUInt32BE(start + 4),
        bitDepth: buffer[start + 8],
        colorType: buffer[start + 9],
        interlace: buffer[start + 12],
      }
    } else if (type === 'IDAT') {
      chunks.push(buffer.subarray(start, end))
    } else if (type === 'IEND') {
      break
    }
    offset = end + 4
  }
  if (!header) throw new Error('PNG has no IHDR')
  if (
    header.bitDepth !== 8 ||
    (header.colorType !== 2 && header.colorType !== 6) ||
    header.interlace !== 0
  ) {
    throw new Error('unsupported PNG format')
  }
  const channels = header.colorType === 6 ? 4 : 3
  const raw = inflateSync(Buffer.concat(chunks))
  const stride = header.width * channels
  if (raw.length < (stride + 1) * header.height) throw new Error('truncated PNG pixel data')
  const pixels = Buffer.alloc(stride * header.height)
  const paeth = (left, up, upLeft) => {
    const estimate = left + up - upLeft
    const distanceLeft = Math.abs(estimate - left)
    const distanceUp = Math.abs(estimate - up)
    const distanceUpLeft = Math.abs(estimate - upLeft)
    if (distanceLeft <= distanceUp && distanceLeft <= distanceUpLeft) return left
    return distanceUp <= distanceUpLeft ? up : upLeft
  }
  for (let y = 0; y < header.height; y += 1) {
    const filter = raw[y * (stride + 1)]
    const source = y * (stride + 1) + 1
    const target = y * stride
    for (let index = 0; index < stride; index += 1) {
      const value = raw[source + index]
      const left = index >= channels ? pixels[target + index - channels] : 0
      const up = y > 0 ? pixels[target - stride + index] : 0
      const upLeft = y > 0 && index >= channels ? pixels[target - stride + index - channels] : 0
      let result
      if (filter === 0) result = value
      else if (filter === 1) result = value + left
      else if (filter === 2) result = value + up
      else if (filter === 3) result = value + ((left + up) >> 1)
      else if (filter === 4) result = value + paeth(left, up, upLeft)
      else throw new Error(`unsupported PNG filter ${filter}`)
      pixels[target + index] = result & 0xff
    }
  }
  return { width: header.width, height: header.height, channels, pixels }
}

export function screenshotProblems({ width, height, pixel }) {
  const problems = []
  if (width !== WIDTH || height !== HEIGHT) {
    problems.push(`expected ${WIDTH}x${HEIGHT}, got ${width}x${height}`)
  }
  const isBlack = (color) => color[0] === 0 && color[1] === 0 && color[2] === 0
  let blackBorder = 0
  for (let x = 0; x < width; x += 1) {
    if (isBlack(pixel(x, 0))) blackBorder += 1
    if (isBlack(pixel(x, height - 1))) blackBorder += 1
  }
  for (let y = 0; y < height; y += 1) {
    if (isBlack(pixel(0, y))) blackBorder += 1
    if (isBlack(pixel(width - 1, y))) blackBorder += 1
  }
  if (blackBorder > 0) problems.push(`black border: ${blackBorder} pure black edge pixels`)

  let scrollbar = false
  for (let x = Math.max(0, width - 12); x < width && !scrollbar; x += 1) {
    let run = 0
    let best = 0
    let previous = null
    for (let y = 60; y < height - 10; y += 1) {
      const color = pixel(x, y)
      const dark = Math.max(color[0], color[1], color[2]) < 140
      if (!dark) {
        run = 0
        previous = null
        continue
      }
      if (
        previous &&
        color[0] === previous[0] &&
        color[1] === previous[1] &&
        color[2] === previous[2]
      ) {
        run += 1
      } else {
        run = 1
        previous = color
      }
      if (run > best) best = run
    }
    if (best >= 400) scrollbar = true
  }
  if (scrollbar) problems.push('overlay scrollbar visible at the right edge')
  return problems
}

export function inspectScreenshot(buffer) {
  const image = decodePng(buffer)
  const { width, height, channels, pixels } = image
  const pixel = (x, y) => {
    const index = (y * width + x) * channels
    return [pixels[index], pixels[index + 1], pixels[index + 2]]
  }
  return { width, height, problems: screenshotProblems({ width, height, pixel }) }
}

function freePort() {
  return new Promise((resolvePort, reject) => {
    const server = createServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : null
      server.close((error) => (error ? reject(error) : resolvePort(port)))
    })
  })
}

function stopTree(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return Promise.resolve()
  return new Promise((resolveExit) => {
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolveExit()
    }
    const timer = setTimeout(() => {
      try {
        execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
      } catch {
        // the process tree has already exited
      }
      done()
    }, 4000)
    child.once('exit', done)
    try {
      child.kill()
    } catch {
      done()
    }
  })
}

function assertNoRunningApp() {
  const output = execFileSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-Command',
      'Get-Process sas-launcher -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Id; exit 0',
    ],
    { encoding: 'utf8' },
  ).trim()
  if (output) {
    throw new Error(
      `sas-launcher is already running (pid ${output.replace(/\s+/g, ', ')}); close it first`,
    )
  }
}

async function startVite() {
  const vite = join(repo, 'node_modules', 'vite', 'bin', 'vite.js')
  if (!existsSync(vite)) throw new Error('vite is not installed; run npm ci first')
  let stderr = ''
  const child = spawn(
    process.execPath,
    [vite, '--host', '127.0.0.1', '--port', '1420', '--strictPort'],
    { cwd: repo, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true },
  )
  child.stderr.on('data', (chunk) => {
    stderr = `${stderr}${chunk}`.slice(-4000)
  })
  const started = Date.now()
  while (Date.now() - started < 25000) {
    if (child.exitCode !== null) {
      throw new Error(`vite exited before serving (${child.exitCode}): ${stderr.trim()}`)
    }
    try {
      const response = await fetch('http://127.0.0.1:1420/', {
        signal: AbortSignal.timeout(1000),
      })
      if (response.ok) return child
    } catch {
      // keep waiting until Vite answers or the timeout expires
    }
    await sleep(250)
  }
  await stopTree(child)
  throw new Error(`vite did not start on 127.0.0.1:1420: ${stderr.trim()}`)
}

async function connectRetry(port, child, readStderr) {
  const started = Date.now()
  let lastError
  while (Date.now() - started < 40000) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error(`app exited before CDP was ready: ${readStderr().trim()}`)
    }
    let candidate
    try {
      candidate = await connect(port)
      if (await candidate.evaluate('Boolean(document.querySelector("aside.sidebar"))')) {
        return candidate
      }
      candidate.close()
    } catch (error) {
      candidate?.close()
      lastError = error
    }
    await sleep(350)
  }
  throw lastError ?? new Error('CDP did not come up')
}

async function captureLocale({ tag, sasExe, tempRoot, outRoot, cdpPort }) {
  const plan = writeSeed(tag, { root: tempRoot, sasExe })
  const outDir = join(outRoot, tag)
  mkdirSync(outDir, { recursive: true })
  let stderr = ''
  const child = spawn(exePath, [], {
    cwd: repo,
    env: childEnv({ appData: plan.appData, cdpPort, baseEnv: process.env }),
    stdio: ['ignore', 'ignore', 'pipe'],
    windowsHide: true,
  })
  child.stderr.on('data', (chunk) => {
    stderr = `${stderr}${chunk}`.slice(-4000)
  })
  let cdp
  try {
    await sleep(700)
    cdp = await connectRetry(cdpPort, child, () => stderr)
    await waitForApp(cdp)
    await sleep(1200)
    for (const [index, page] of PAGES.entries()) {
      await cdp.evaluate(`document.querySelectorAll('aside.sidebar nav button')[${index}].click()`)
      await sleep(1100)
      await cdp.evaluate(`(() => {
        document.querySelector('main').scrollTo(0, 0)
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      })()`)
      await sleep(800)
      const out = join(outDir, `overview-${page}.png`)
      execFileSync(
        'powershell.exe',
        [
          '-NoProfile',
          '-ExecutionPolicy',
          'Bypass',
          '-File',
          captureScript,
          '-Out',
          out,
          '-ProcId',
          String(child.pid),
        ],
        { encoding: 'utf8' },
      )
    }
  } finally {
    cdp?.close()
    await stopTree(child)
    await sleep(1200)
  }
}

function validateStaged(stagedRoot, locales) {
  const failures = []
  for (const tag of locales) {
    for (const page of PAGES) {
      const path = join(stagedRoot, tag, `overview-${page}.png`)
      try {
        const result = inspectScreenshot(readFileSync(path))
        for (const problem of result.problems) failures.push(`${tag}/${page}: ${problem}`)
      } catch (error) {
        failures.push(`${tag}/${page}: ${error.message}`)
      }
    }
  }
  if (failures.length > 0) throw new Error(`screenshot validation failed:\n${failures.join('\n')}`)
}

function publish(stagedRoot, locales) {
  for (const tag of locales) {
    const target = join(repo, 'docs', 'images', tag)
    mkdirSync(target, { recursive: true })
    for (const page of PAGES) {
      copyFileSync(
        join(stagedRoot, tag, `overview-${page}.png`),
        join(target, `overview-${page}.png`),
      )
    }
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (args.help) {
    process.stdout.write(`${USAGE}\n`)
    return
  }
  if (process.platform !== 'win32') throw new Error('the screenshot shoot must run on Windows')
  const sasExe = resolveSasExe({ explicit: args.sasExe })
  if (!existsSync(exePath)) {
    throw new Error(
      'missing src-tauri/target/debug/sas-launcher.exe; build it first with: cargo build --manifest-path src-tauri/Cargo.toml',
    )
  }
  assertNoRunningApp()

  const tempRoot = mkdtempSync(join(tmpdir(), 'sas-launcher-screenshots-'))
  const stagedRoot = join(tempRoot, 'out')
  let vite = null
  try {
    vite = await startVite()
    const cdpPort = await freePort()
    for (const tag of args.locales) {
      process.stdout.write(`shooting ${tag}\n`)
      await captureLocale({ tag, sasExe, tempRoot, outRoot: stagedRoot, cdpPort })
    }
    validateStaged(stagedRoot, args.locales)
    publish(stagedRoot, args.locales)
    process.stdout.write(`updated docs/images for ${args.locales.join(', ')}\n`)
  } finally {
    await stopTree(vite)
    try {
      rmSync(tempRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 })
    } catch (error) {
      process.stderr.write(`warning: could not remove ${tempRoot}: ${error.message}\n`)
    }
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()
) {
  main().catch((error) => {
    process.stderr.write(`${error.message ?? error}\n`)
    process.exitCode = 1
  })
}
