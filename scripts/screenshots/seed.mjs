import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

export const LOCALES = ['en', 'zh-Hans', 'zh-Hant', 'ja', 'ko', 'de', 'fr', 'es']
export const PAGES = ['projects', 'configurations', 'diagnostics', 'settings']
const CURRENT_VERSION = JSON.parse(
  readFileSync(join(import.meta.dirname, '..', '..', 'package.json'), 'utf8'),
).version

export const NAMES = {
  en: {
    config: 'User configuration (derived from es) #1',
    p1: 'Cardiovascular Outcomes Study (Phase III)',
    p2: 'CHANGGENG-2 · Diabetic Kidney Disease RWS',
    p3: 'BAIZE-1 · Biosimilar Phase I Bridging',
  },
  'zh-Hans': {
    config: '用户配置（衍生自 es）#1',
    p1: '心血管结局研究（III 期）',
    p2: 'CHANGGENG-2 · 糖尿病肾病真实世界研究',
    p3: 'BAIZE-1 · 生物类似药 I 期桥接研究',
  },
  'zh-Hant': {
    config: '使用者組態（衍生自 es）#1',
    p1: '心血管結局研究（III 期）',
    p2: 'CHANGGENG-2 · 糖尿病腎病真實世界研究',
    p3: 'BAIZE-1 · 生物相似藥 I 期橋接研究',
  },
  ja: {
    config: 'ユーザー構成（es から派生）#1',
    p1: '心血管アウトカム研究（第III相）',
    p2: 'CHANGGENG-2 · 糖尿病性腎臓病 RWS',
    p3: 'BAIZE-1 · バイオシミラー第I相ブリッジング',
  },
  ko: {
    config: '사용자 구성(es에서 파생) #1',
    p1: '심혈관 결과 연구 (3상)',
    p2: 'CHANGGENG-2 · 당뇨병성 신장 질환 RWS',
    p3: 'BAIZE-1 · 바이오시밀러 1상 브리징',
  },
  de: {
    config: 'Benutzerkonfiguration (abgeleitet von es) #1',
    p1: 'Kardiovaskuläre Outcomes-Studie (Phase III)',
    p2: 'CHANGGENG-2 · Diabetische Nierenerkrankung RWS',
    p3: 'BAIZE-1 · Biosimilar-Brückenstudie Phase I',
  },
  fr: {
    config: 'Configuration utilisateur (dérivée de es) #1',
    p1: 'Étude des résultats cardiovasculaires (phase III)',
    p2: 'CHANGGENG-2 · Néphropathie diabétique RWS',
    p3: 'BAIZE-1 · Étude de pontage phase I d’un biosimilaire',
  },
  es: {
    config: 'Configuración de usuario (derivada de es) #1',
    p1: 'Estudio de resultados cardiovasculares (fase III)',
    p2: 'CHANGGENG-2 · Enfermedad renal diabética RWS',
    p3: 'BAIZE-1 · Puente de fase I de biosimilar',
  },
}

const IDS = {
  p1: '11111111-1111-4111-8111-111111111111',
  p2: '22222222-2222-4222-8222-222222222222',
  p3: '33333333-3333-4333-8333-333333333333',
  config: '44444444-4444-4444-8444-444444444444',
  configRevision: '55555555-5555-4555-8555-555555555555',
  running: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  exited: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
}

const LOG = [
  'NOTE: Copyright (c) 2016 by SAS Institute Inc., Cary, NC, USA.',
  'NOTE: SAS (r) Proprietary Software 9.4 (TS1M7)',
  'NOTE: This session runs with its own SASUSER folder.',
  'NOTE: DATA statement used (Total process time):',
  '      real time           0.01 seconds',
  '      cpu time            0.01 seconds',
  'NOTE: The SAS System stopped processing this step because of missing CARDS data.',
  '',
].join('\r\n')

export function buildSeed(tag, { root, sasExe }) {
  const names = NAMES[tag]
  if (!names) throw new Error(`unknown locale ${tag}`)
  if (!root) throw new Error('root is required')
  if (!sasExe) throw new Error('sasExe is required')

  const sasFoundation = dirname(sasExe)
  const factoryCfg = (code) => join(sasFoundation, 'nls', code, 'sasv9.cfg')
  const appData = join(root, tag)
  const appRoot = join(appData, 'com.saslauncher.desktop')
  const data = join(appRoot, 'v4')

  const settings = {
    exe: sasExe,
    language: tag,
    theme: 'light',
    palette: 'indigo',
    zoom: '100',
    close_to_tray: true,
    start_minimized: true,
    check_updates_on_start: true,
    last_seen_version: CURRENT_VERSION,
    hotkey: null,
    hotkey_enabled: true,
    presets: [],
  }

  const projects = [
    { id: IDS.p1, name: names.p1, note: null, config: { kind: 'builtIn', code: 'zh' } },
    { id: IDS.p2, name: names.p2, note: null, config: { kind: 'builtIn', code: 'de' } },
    { id: IDS.p3, name: names.p3, note: null, config: { kind: 'builtIn', code: 'es' } },
  ].map((project) => ({
    ...project,
    profile: null,
    startup_file: null,
    startup_exposes_path: false,
    folder: null,
  }))

  const configurations = [
    {
      id: IDS.config,
      name: names.config,
      base: { kind: 'builtIn', code: 'es' },
      encoding: 'WLATIN1',
      locale: 'Spanish',
      revision: IDS.configRevision,
      profile_revision: null,
      factory: factoryCfg('es'),
    },
  ]

  const thinCfg = [
    `-CONFIG "${factoryCfg('es')}"`,
    '-ENCODING wlatin1',
    '-LOCALE Spanish',
    '',
  ].join('\r\n')

  const startedAt = Date.UTC(2026, 11, 17, 1, 30, 0)
  const sessionRecord = ({
    id,
    name,
    purposeProject,
    status,
    exitCode,
    code,
    encoding,
    locale,
    at,
  }) => ({
    id,
    name,
    title: `${name} · ${encoding}`,
    purpose: { kind: 'project', id: purposeProject },
    stage: 'started',
    status,
    exitCode,
    startedAt: at,
    argv: [
      sasExe,
      '-CONFIG',
      factoryCfg(code),
      '-SASUSER',
      `C:\\data\\sessions\\${id.slice(0, 8)}\\win\\sasuser`,
      '-ALTLOG',
      `C:\\data\\sessions\\${id.slice(0, 8)}\\SAS.LOG`,
    ],
    sasuser: `C:\\data\\sessions\\${id.slice(0, 8)}\\win\\sasuser`,
    sasuserWritable: true,
    profileFiles: [],
    profileLayers: null,
    thinCfg: null,
    factoryCfg: factoryCfg(code),
    encoding,
    locale,
    folder: null,
    folderUnavailable: null,
    failure: null,
  })

  const records = [
    sessionRecord({
      id: IDS.running,
      name: names.p1,
      purposeProject: IDS.p1,
      status: 'running',
      exitCode: null,
      code: 'zh',
      encoding: 'EUC-CN',
      locale: 'zh_CN',
      at: startedAt,
    }),
    sessionRecord({
      id: IDS.exited,
      name: names.p2,
      purposeProject: IDS.p2,
      status: 'exited',
      exitCode: 0,
      code: 'de',
      encoding: 'WLATIN1',
      locale: 'German',
      at: startedAt - 3_600_000,
    }),
  ]

  const files = {
    'v4/settings.json': JSON.stringify(settings, null, 2),
    'v4/projects.json': JSON.stringify(projects, null, 2),
    'v4/configurations.json': JSON.stringify(configurations, null, 2),
    [`v4/configurations/${IDS.config}/${IDS.configRevision}/sasv9.cfg`]: thinCfg,
  }
  for (const record of records) {
    files[`v4/sessions/${record.id}/manifest.json`] = JSON.stringify(
      { ...record, identity: null, exit_recorded: true },
      null,
      2,
    )
    files[`v4/sessions/${record.id}/SAS.LOG`] = LOG
  }

  return { appData, root: appRoot, data, files }
}

export function writeSeed(tag, options) {
  const plan = buildSeed(tag, options)
  rmSync(plan.appData, { recursive: true, force: true })
  for (const [relativePath, content] of Object.entries(plan.files)) {
    const absolutePath = join(plan.root, ...relativePath.split('/'))
    mkdirSync(dirname(absolutePath), { recursive: true })
    writeFileSync(absolutePath, content)
  }
  return plan
}
