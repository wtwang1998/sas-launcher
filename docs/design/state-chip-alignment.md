# 状态药丸的对齐：盒子对称 + 光学居中，两步不是一回事

> Summary: a status pill needs two independent fixes to sit on a text line — its box has to be symmetric about its own label, and where it sits beside larger text it has to be raised onto that text's optical centre; both numbers below were measured on a real window, not derived.

## 结论先说

项目行的「运行中」药丸和会话诊断行的「运行中」药丸看着是一回事，其实是两个问题。改成今天这样由两条独立的规则负责：

```css
/* 项目行：标题行上的徽章 */
.project-status.running {
  line-height: 1; /* 盒子贴住自己那行字，不继承 1.55 */
  padding: 3px 7px; /* 上下相等 → 盒子对文字对称 */
  vertical-align: 0.17em; /* 12px × 0.17 ≈ 2px → 抬到标题的字面中心 */
}

/* 诊断页：坐在 11px 元数据行里的状态标签 */
.session-status {
  line-height: 1;
  padding: 3px 6px;
  /* 没有 vertical-align：它的邻居是同一字号的文字，共基线才是对的 */
}
```

## 为什么是两步

`inline-flex` 的元素按**基线**对齐到父元素。它内部的 `line-height` 决定盒子多高，而 `:root` 的 `1.55` 会让一行 12px 的字撑出约 18.6px 的行盒 —— 多出来的行距一半在字上、一半在字下，看起来就是药丸挂在文字下面。

1. **歪**（盒子不对称）：实测项目行的药丸底边在字下 6px、字上只有 4px。`line-height: 1` + 上下等距内边距把它变成 3/4，重心回到文字上。
2. **沉**（基线 vs 字面中心）：12px 的字和 15px 的标题共基线时，小字的墨迹中心天生比大字低约 1.5px，药丸跟着自己的字走。徽章要的是按**字面中心**对齐，所以还要抬 2px。

只做第一步会剩 +2.0px，只做第二步会留着不对称的盒子。

## 实测数字（100% 缩放、teal 配色、窗口 1072×762）

项目行首行，标题「验收项目」的墨迹始终在 214–227（中心 220.5）：

| 方案 | 药丸 y 范围 | 高度 | 药丸中心 | 与字面中心差 |
| --- | --- | --- | --- | --- |
| 基线对齐（原始） | 213–233 | 21px | 223.0 | **+2.5px** |
| + 盒子对称 | 214–231 | 18px | 222.5 | +2.0px |
| + `vertical-align: middle` | 213–230 | 18px | 221.5 | +1.0px |
| + `vertical-align: 0.17em` | 212–229 | 18px | **220.5** | **0.0px** |

`middle` 为什么不够：它参照的是 x-height 中线，不是字面（cap）中心，实测仍差 1px。

**没有选** flex 行 + `align-items: center`：理论上不用魔法数字，但项目名一长就换行，药丸会落到多行标题的**垂直居中**位置、飘在中间。这个风险没有实测（无法枚举长名字），是我们主动放弃的方案 —— 如果将来标题行真的改成 flex，这条规则要跟着重新量。

## 诊断页为什么会不同

同一行里，项目名墨迹 192–204，药丸底 190–208，药丸里的字 194–203，旁边「阶段：已启动」194–203：

- **字与邻居：0.0px** —— 两边都是 11px，共基线本来就是对的，这里**不能**抬；
- **药丸底**：字上 4px、字下 5px —— 1px 的不对称，是项目行 2px 的三分之一。

所以诊断页只做盒子对称，`style.test.ts` 里专门断言 `.session-status` **不允许**出现 `vertical-align`，防止以后有人"顺手统一"把它的字从邻居的线上抬走。

剩下那 1px 偏差来自中文字墨迹在基线以上的位置加整数像素取整，要做到 3.5/3.5 只能写小数内边距，不值得。

## 这条约束为什么必须写在文档里

`src/style.test.ts` 只能锁住声明（`line-height: 1`、上下内边距相等、`vertical-align` 为正），**锁不住像素**：jsdom 不做布局。上表所有数字来自真实窗口的截图分析（按颜色定位药丸底与文字墨迹的 y 范围）。

## 什么时候这条规则该失效

- 标题行改成 flex（`align-items: center`）→ 重新量，`vertical-align` 那 2px 应删掉；
- 徽章和标题改成同一字号 → 不再需要光学抬升，只留盒子对称；
- 换字体（不再是 Segoe UI Variable + 微软雅黑）→ 字面中心会动，0.17em 要重算。

改任何一条之前，先按上面的方法量一遍：截图、按颜色找药丸底和文字墨迹的 y 范围、比较中心。
