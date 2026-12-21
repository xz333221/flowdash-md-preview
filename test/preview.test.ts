import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_THEME, THEME_ATTR, THEME_PRESETS, createPreview } from '../src/index'

let host: HTMLDivElement

beforeEach(() => {
  document.head.innerHTML = ''
  document.body.innerHTML = ''
  host = document.createElement('div')
  host.id = 'preview'
  document.body.appendChild(host)
})

describe('createPreview()', () => {
  it('导出完整的 23 个主题预设', () => {
    expect(Object.keys(THEME_PRESETS)).toHaveLength(23)
    expect(THEME_PRESETS['phycat-vampire']).toContain('.md-preview')
    expect(THEME_PRESETS['phycat-sky']).toContain('.hljs-number')
    expect(THEME_PRESETS['phycat-sky']).toContain('.hljs-title')
  })

  it('渐变标题内的行内代码、kbd、del 与链接有可读颜色', () => {
    const gradientThemes = Object.entries(THEME_PRESETS).filter(([, css]) =>
      css.includes('-webkit-background-clip: text')
    )
    expect(gradientThemes.length).toBeGreaterThan(0)
    for (const [name, css] of gradientThemes) {
      for (let level = 1; level <= 6; level += 1) {
        const codeRule = new RegExp(
          `\\.md-preview h${level} code[^{]*\\{[^}]*color:\\s*(?!transparent)(#[\\da-f]{3,8})[^}]*\\}`,
          'i'
        )
        const match = css.match(codeRule)
        expect(match, `${name} 缺少 h${level} code 的前景色`).not.toBeNull()
        expect(css).toMatch(
          new RegExp(`\\.md-preview h${level} code[^{]*\\{[^}]*-webkit-text-fill-color:\\s*${match?.[1]}`, 'i')
        )
        expect(css).toMatch(new RegExp(`\\.md-preview h${level} kbd[^{]*\\{[^}]*color:\\s*${match?.[1]}`, 'i'))
        expect(css).toMatch(new RegExp(`\\.md-preview h${level} del[^{]*\\{[^}]*color:\\s*${match?.[1]}`, 'i'))
        expect(css).toMatch(new RegExp(`\\.md-preview h${level} a[^{]*\\{[^}]*color:\\s*(?!transparent)#`, 'i'))
      }
    }
  })

  it('挂载到选择器指向的节点并渲染初始内容', () => {
    const preview = createPreview('#preview', { initialValue: '# hello' })
    expect(preview.element).toBe(host)
    expect(host.querySelector('h1')?.textContent).toBe('hello')
    expect(preview.getHTML()).toContain('<h1>hello</h1>')
  })

  it('可以直接传元素', () => {
    const preview = createPreview(host)
    preview.update('**bold**')
    expect(host.querySelector('strong')?.textContent).toBe('bold')
  })

  it('默认注入内置主题，setTheme(false) 可移除', () => {
    const preview = createPreview(host)
    expect(document.head.querySelector(`style[${THEME_ATTR}]`)?.textContent).toBe(DEFAULT_THEME)

    preview.setTheme(false)
    expect(document.head.querySelector(`style[${THEME_ATTR}]`)).toBeNull()
  })

  it('自定义主题会被注入', () => {
    createPreview(host, { theme: '.md-preview{color:red}' })
    expect(document.head.querySelector(`style[${THEME_ATTR}]`)?.textContent).toBe(
      '.md-preview{color:red}'
    )
  })

  it('支持主题预设名称，并为预设主题隔离实例作用域', () => {
    const first = createPreview(host, { theme: 'phycat-forest' })
    const secondHost = document.createElement('div')
    document.body.appendChild(secondHost)
    const second = createPreview(secondHost, { theme: 'phycat-abyss' })
    const styles = Array.from(document.head.querySelectorAll(`style[${THEME_ATTR}]`), (style) => style.textContent ?? '')
    expect(styles[0]).toContain(`[data-flowdash-md-preview="${first.content.dataset.flowdashMdPreview}"]`)
    expect(styles[1]).toContain(`[data-flowdash-md-preview="${second.content.dataset.flowdashMdPreview}"]`)
    expect(first.content.classList.contains('md-preview')).toBe(true)
  })

  it('内容没变化时不重建 DOM', () => {
    const preview = createPreview(host, { initialValue: 'a' })
    const node = preview.content.firstElementChild
    preview.update('a')
    expect(preview.content.firstElementChild).toBe(node)
  })

  it('destroy() 清掉内容与样式', () => {
    const preview = createPreview(host, { initialValue: 'a' })
    preview.destroy()
    expect(host.innerHTML).toBe('')
    expect(document.head.querySelector(`style[${THEME_ATTR}]`)).toBeNull()
    // destroy 之后的 update 是空操作
    preview.update('b')
    expect(host.innerHTML).toBe('')
  })

  it('找不到挂载点时报错', () => {
    expect(() => createPreview('#nope')).toThrow(/找不到挂载节点/)
  })
})
