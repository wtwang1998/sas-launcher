/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest'
import css from './style.css?raw'

/**
 * 规则里的声明块，用来守住“只能靠手工验”的那几条样式契约。
 * jsdom 不做布局与命中测试，这类回归没有别的办法拦。
 */
function declarations(selector: string): string {
  const start = css.indexOf(`\n${selector} {`)
  if (start < 0) throw new Error(`style.css 缺少规则 ${selector}`)
  const end = css.indexOf('}', start)
  return css.slice(start, end)
}

describe('样式契约', () => {
  it('the_project_chevron_lets_the_click_through_to_the_row', () => {
    // 卡片整行可点靠一个覆盖摘要的伪元素；展开时箭头旋转，transform 新建了
    // 层叠上下文，把原本被伪元素盖住的箭头抬到上面，点击就再也落不到开关上。
    expect(declarations('.project-chevron')).toContain('pointer-events: none')
  })
})
