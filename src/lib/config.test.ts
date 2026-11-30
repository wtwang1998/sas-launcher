import { describe, expect, it } from 'vitest'
import type { PresetStatus } from '../api'
import { type MessageKey, translate } from '../i18n'
import { builtIn, makeSession, userConfig } from '../test/fixtures'
import {
  chainLines,
  configLabel,
  configReady,
  defaultConfigName,
  localeLanguageName,
  optionSummary,
  optionsWarning,
  presetLabel,
  sortConfigs,
  usageCount,
} from './config'
import { formatStartedAt } from './format'

const zh = translate('zh-Hans')
const en = translate('en')

describe('default configuration names', () => {
  it('default_names_number_per_source', () => {
    expect(defaultConfigName('u8', [])).toBe('用户配置（衍生自 u8）#1')
    expect(defaultConfigName('u8', ['用户配置（衍生自 u8）#1'])).toBe('用户配置（衍生自 u8）#2')
    // The smallest free index wins, even when later numbers are taken.
    expect(defaultConfigName('u8', ['用户配置（衍生自 u8）#1', '用户配置（衍生自 u8）#3'])).toBe(
      '用户配置（衍生自 u8）#2',
    )
    // Numbering is per source and other sources do not influence it.
    expect(defaultConfigName('磐升瑞祥配置', ['用户配置（衍生自 u8）#1'])).toBe(
      '用户配置（衍生自 磐升瑞祥配置）#1',
    )
  })

  it('a_generated_name_follows_the_interface_language', () => {
    expect(defaultConfigName('u8', [], 'en')).toBe('User configuration (derived from u8) #1')
    expect(defaultConfigName('u8', [], 'zh-Hant')).toBe('使用者組態（衍生自 u8）#1')
    // A name created under another language still occupies its number.
    const existing = ['User configuration (derived from u8) #1']
    expect(defaultConfigName('u8', existing, 'zh-Hans')).toBe('用户配置（衍生自 u8）#2')
    expect(defaultConfigName('u8', ['用户配置（衍生自 u8）#1'], 'en')).toBe(
      'User configuration (derived from u8) #2',
    )
  })
})

describe('encoding/locale combination state', () => {
  it('unverified_combinations_are_flagged', () => {
    const cases: {
      encoding: string | null
      locale: string | null
      preset: PresetStatus
      status: PresetStatus
      warning: MessageKey | null
    }[] = [
      {
        encoding: 'EUC-CN',
        locale: 'zh_CN',
        preset: 'verified',
        status: 'verified',
        warning: null,
      },
      {
        encoding: 'UTF-8',
        locale: 'en_US',
        preset: 'unverified',
        status: 'unverified',
        warning: 'config.presetUnverifiedHint',
      },
      {
        encoding: 'UTF-8',
        locale: 'en_US',
        preset: 'failed',
        status: 'failed',
        warning: 'config.presetFailedHint',
      },
      {
        encoding: null,
        locale: 'zh_CN',
        preset: 'verified',
        status: 'unverified',
        warning: 'config.optionPairMissing',
      },
    ]
    for (const entry of cases) {
      const check = optionsWarning(entry.encoding, entry.locale, entry.preset)
      expect(check.status, `${entry.encoding}/${entry.locale}`).toBe(entry.status)
      expect(check.warning, `${entry.encoding}/${entry.locale}`).toBe(entry.warning)
      if (entry.warning) expect(zh(entry.warning).length).toBeGreaterThan(0)
    }
  })

  it('a factory combination is verified without a warning', () => {
    expect(optionsWarning('EUC-CN', 'zh_CN', 'verified')).toEqual({
      status: 'verified',
      warning: null,
    })
  })

  it('an unknown combination keeps its warning copy', () => {
    const check = optionsWarning('UTF-8', 'en_US', 'unverified')
    expect(check.status).toBe('unverified')
    expect(check.warning).not.toBeNull()
    expect(zh(check.warning!)).toContain('未经验证')
    expect(en(check.warning!)).toContain('unverified')
  })
})

describe('labels', () => {
  it('config_label_prefers_the_name_and_falls_back_to_the_code', () => {
    expect(configLabel(zh, builtIn('u8', 'UTF-8', 'zh_CN'))).toBe('u8')
    expect(configLabel(zh, userConfig('cfg-1', '磐升瑞祥配置', 'EUC-CN', 'zh_CN'))).toBe(
      '磐升瑞祥配置',
    )
    expect(configLabel(zh, userConfig('cfg-2', '   ', 'EUC-CN', 'zh_CN'))).toBe('未命名配置')
  })

  it('preset_labels_cover_every_status', () => {
    expect(presetLabel(zh, 'verified')).toBe('已验证')
    expect(presetLabel(zh, 'unverified')).toBe('未验证')
    expect(presetLabel(zh, 'failed')).toBe('上次启动失败')
  })

  it('region_chips_render_a_language_name', () => {
    expect(localeLanguageName('zh-Hans', 'zh_CN')).toBe('简体中文')
    expect(localeLanguageName('zh-Hans', 'zh-TW')).toBe('繁体中文')
    expect(localeLanguageName('zh-Hans', 'en_US')).toBe('英语')
    expect(localeLanguageName('en', 'zh_CN')).toBe('Simplified Chinese')
    expect(localeLanguageName('zh-Hans', null)).toBeNull()
    expect(localeLanguageName('zh-Hans', 'not a locale')).toBe('not a locale')
  })

  it('bare_sas_language_names_render_in_the_app_language', () => {
    // 15 factory configurations carry a language name instead of a code.
    expect(localeLanguageName('zh-Hans', 'German')).toBe('德语')
    expect(localeLanguageName('zh-Hans', 'Spanish')).toBe('西班牙语')
    expect(localeLanguageName('en', 'Spanish')).toBe('Spanish')
    expect(localeLanguageName('zh-Hans', 'Russian')).toBe('俄语')
    // Unknown values are shown verbatim instead of being swallowed.
    expect(localeLanguageName('zh-Hans', 'Klingon')).toBe('Klingon')
  })

  it('option_summary_joins_region_and_encoding', () => {
    expect(optionSummary('zh-Hans', builtIn('zh', 'EUC-CN', 'zh_CN'))).toBe('简体中文 · EUC-CN')
    expect(optionSummary('zh-Hans', null)).toBe('')
  })
})

describe('ordering and lookups', () => {
  it('user_configurations_come_before_built_ins_and_are_sorted_by_name', () => {
    const configs = [
      builtIn('u8', 'UTF-8', 'zh_CN'),
      userConfig('cfg-2', '乙配置', 'EUC-CN', 'zh_CN'),
      builtIn('en', 'wlatin1', 'en_US'),
      userConfig('cfg-1', '甲配置', 'EUC-CN', 'zh_CN'),
    ]
    expect(sortConfigs(configs, 'zh-Hans').map((config) => config.name)).toEqual([
      '甲配置',
      '乙配置',
      'en',
      'u8',
    ])
  })

  it('ordering_follows_the_interface_language', () => {
    const configs = [
      userConfig('a', '张', 'UTF-8', 'zh_CN'),
      userConfig('b', '阿', 'UTF-8', 'zh_CN'),
    ]
    // Pinyin: 阿 (a) before 张 (zhang); the English collator keeps its own order.
    expect(sortConfigs(configs, 'zh-Hans').map((config) => config.name)).toEqual(['阿', '张'])
    expect(sortConfigs(configs, 'en').map((config) => config.name)).toEqual(['张', '阿'])
  })

  it('usage_count_counts_projects_referencing_the_configuration', () => {
    const projects = [
      {
        id: 'p1',
        name: 'A',
        note: null,
        config: { kind: 'user' as const, id: 'cfg-1' },
        profile: null,
        folder: null,
        startupFile: null,
        startupExposesPath: false,
        startupNeedsMigration: false,
      },
      {
        id: 'p2',
        name: 'B',
        note: null,
        config: { kind: 'user' as const, id: 'cfg-2' },
        profile: null,
        folder: null,
        startupFile: null,
        startupExposesPath: false,
        startupNeedsMigration: false,
      },
      {
        id: 'p3',
        name: 'C',
        note: null,
        config: { kind: 'user' as const, id: 'cfg-1' },
        profile: null,
        folder: null,
        startupFile: null,
        startupExposesPath: false,
        startupNeedsMigration: false,
      },
    ]
    expect(usageCount(projects, { kind: 'user', id: 'cfg-1' })).toBe(2)
    expect(usageCount(projects, { kind: 'builtIn', code: 'u8' })).toBe(0)
  })

  it('config_ready_rejects_the_unpicked_user_state', () => {
    expect(configReady(null)).toBe(true)
    expect(configReady({ kind: 'user', id: '' })).toBe(false)
    expect(configReady({ kind: 'user', id: 'cfg-1' })).toBe(true)
    expect(configReady({ kind: 'builtIn', code: 'u8' })).toBe(true)
  })
})

describe('resolution chain', () => {
  it('chain_lists_thin_factory_and_effective_options', () => {
    const session = makeSession({ id: 's1', status: 'running', stage: 'started' })
    const lines = chainLines(session.chain, 'zh-Hans', zh)
    expect(lines.map((line) => line.key)).toEqual([
      'session.chainThinCfg',
      'session.chainFactoryCfg',
      'session.chainEncoding',
      'session.chainLocale',
      'session.chainSasuser',
      'session.chainProfile',
      'session.chainLog',
    ])
    expect(lines.map((line) => line.value)).toEqual([
      session.chain.thinCfg,
      session.chain.factoryCfg,
      'UTF-8',
      'zh_CN',
      session.chain.sasuser,
      null,
      session.chain.log,
    ])
    expect(lines[0].value).toBe('C:\\data\\configurations\\cfg-1\\sasv9.cfg')
    expect(lines[1].value).toBe('C:\\SAS\\nls\\u8\\sasv9.cfg')
  })

  it('chain_names_the_project_folder_the_session_started_in', () => {
    const session = makeSession({ id: 's1' })
    const lines = chainLines({ ...session.chain, folder: 'D:/项目/分析' }, 'zh-Hans', zh)
    expect(lines.map((line) => line.key)).toEqual([
      'session.chainThinCfg',
      'session.chainFactoryCfg',
      'session.chainEncoding',
      'session.chainLocale',
      'session.chainSasuser',
      'session.chainFolder',
      'session.chainProfile',
      'session.chainLog',
    ])
    expect(lines.find((line) => line.key === 'session.chainFolder')?.value).toBe('D:/项目/分析')
  })

  it('a missing thin config stays a null line for the chainNone copy', () => {
    const session = makeSession({ id: 's2' })
    session.chain = { ...session.chain, thinCfg: null, log: null }
    expect(chainLines(session.chain, 'zh-Hans', zh)[0].value).toBeNull()
    expect(zh('session.chainNone')).toBe('未使用')
  })

  it('the chain names the preference layers this launch was seeded with', () => {
    const session = makeSession({ id: 's3' })
    const seeded = chainLines(
      {
        ...session.chain,
        profile: { files: 3, layers: { interface: true, environment: true, templates: false } },
      },
      'zh-Hans',
      zh,
    )
    expect(seeded.find((line) => line.key === 'session.chainProfile')?.value).toBe(
      '界面设置、环境设置 · 3 个文件',
    )

    // An untouched, fresh session says so instead of pretending.
    expect(
      chainLines(session.chain, 'en', en).find((line) => line.key === 'session.chainProfile')
        ?.value,
    ).toBeNull()
  })
})

describe('timestamps', () => {
  it('format_started_at_renders_a_local_date_and_time', () => {
    const stamp = new Date(2026, 10, 23, 12, 30).getTime()
    expect(formatStartedAt(stamp, 'zh-Hans')).toContain('2026')
    expect(formatStartedAt(stamp, 'en')).toContain('2026')
    expect(formatStartedAt(0, 'zh-Hans')).toBe('—')
  })
})
