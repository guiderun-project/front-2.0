/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'

// 링크 미리보기(카카오톡 등)는 JS 를 실행하지 않는다. 공유 문구가 다른 경로는 메타 태그를 바꾼 HTML 을 따로 만든다.
const SITE_URL = 'https://guiderun.org'
const SHARE_PAGES = [
  {
    path: 'recap/2026',
    // ResultStep 의 SHARE_QUERY 와 같은 값이어야 한다.
    query: '?share=recap2026',
    title: '2026 가이드런 돌아보기',
    description: '2026년 함께 달린 순간을 돌아보고 나만의 러너 카드를 만나보세요',
    image: 'og-recap-2026.jpg',
  },
]

const sharePageMeta = (): Plugin => ({
  name: 'share-page-meta',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const index = bundle['index.html']
    if (index?.type !== 'asset') return this.error('index.html 을 찾지 못했어요.')

    for (const page of SHARE_PAGES) {
      let html = String(index.source)
      const replace = (pattern: RegExp, value: string) => {
        if (!pattern.test(html)) this.error(`index.html 에 ${pattern} 태그가 없어요.`)
        html = html.replace(pattern, value)
      }
      replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${page.title}" />`)
      replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${page.description}" />`)
      replace(
        /<meta property="og:image"[^>]*>/,
        [
          `<meta property="og:image" content="${SITE_URL}/${page.image}" />`,
          '<meta property="og:image:width" content="1200" />',
          '<meta property="og:image:height" content="600" />',
          `<meta property="og:url" content="${SITE_URL}/${page.path}${page.query}" />`,
        ].join('\n    '),
      )
      this.emitFile({ type: 'asset', fileName: `${page.path}/index.html`, source: html })
    }
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), svgr(), sharePageMeta()],
  test: {
    include: ['src/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
