import { describe, expect, it } from 'vitest'
import { placeTip, type TipRect } from './tooltip'

/**
 * why: 气泡的落点只算矩形：锚点（带圈问号或色块）、气泡尺寸、可落点的容器。
 * 数字全部手算写死，不复用被测公式——否则断言只是把实现抄一遍。
 */
const viewport: TipRect = { left: 0, top: 0, width: 1000, height: 800 }
const anchor = (left: number, top: number): TipRect => ({ left, top, width: 16, height: 16 })

describe('placeTip', () => {
  it('hangs under the anchor and lines its right edge up with it', () => {
    // 100 + 16 + 6 = 122；600 + 16 - 320 = 296，仍在 [8, 672] 内。
    expect(placeTip(anchor(600, 100), { width: 320, height: 60 }, viewport)).toEqual({
      left: 296,
      top: 122,
      side: 'below',
    })
  })

  it('flips above when the container bottom is too close', () => {
    // 容器下沿 700-8=692，下方要到 722；上方 640-6-60=574。
    const card: TipRect = { left: 0, top: 0, width: 1000, height: 700 }
    expect(placeTip(anchor(600, 640), { width: 320, height: 60 }, card)).toEqual({
      left: 296,
      top: 574,
      side: 'above',
    })
  })

  it('takes the roomier side when neither side fits, and stays inside', () => {
    // 下方剩 192-82=110，上方剩 60-6-8=46，选下方；上端被压到 192-120=72。
    const card: TipRect = { left: 0, top: 0, width: 1000, height: 200 }
    expect(placeTip(anchor(600, 60), { width: 320, height: 120 }, card)).toEqual({
      left: 296,
      top: 72,
      side: 'below',
    })
  })

  it('pushes the bubble right when it would hang past the left edge', () => {
    // 276 - 320 = -44，贴着容器左内沿 8。
    expect(placeTip(anchor(260, 100), { width: 320, height: 60 }, viewport)).toEqual({
      left: 8,
      top: 122,
      side: 'below',
    })
  })

  it('pulls the bubble left when it would hang past the right edge', () => {
    // 996 - 320 = 676，超过上限 1000-8-320=672。
    expect(placeTip(anchor(980, 100), { width: 320, height: 60 }, viewport)).toEqual({
      left: 672,
      top: 122,
      side: 'below',
    })
  })

  it('left-aligns when the container is narrower than the bubble', () => {
    // 容器只有 200 宽：左右都放不下，退回左内沿 308。
    const card: TipRect = { left: 300, top: 0, width: 200, height: 800 }
    expect(placeTip(anchor(380, 100), { width: 320, height: 60 }, card)).toEqual({
      left: 308,
      top: 122,
      side: 'below',
    })
  })

  it('stays inside when the anchor itself sits above the container', () => {
    // 滚动后锚点跑到容器上方：下方 110+16+6=132 已越过容器上内沿 138，压回 138。
    const card: TipRect = { left: 0, top: 130, width: 1000, height: 400 }
    expect(placeTip(anchor(600, 110), { width: 320, height: 60 }, card)).toEqual({
      left: 296,
      top: 138,
      side: 'below',
    })
  })
})
