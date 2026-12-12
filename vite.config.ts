import { defineConfig } from 'vite'

// Inline the sole JS chunk so the production build also works from file://.
export default defineConfig({
  base: './',
  build: { emptyOutDir: false, target: 'es2022', modulePreload: false },
  plugins: [
    {
      name: 'icebreaker-offline',
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        const html = bundle['index.html']
        const entry = Object.values(bundle).find((a) => a.type === 'chunk' && a.isEntry)
        if (html?.type !== 'asset' || entry?.type !== 'chunk') throw new Error('Missing game entry')
        const code = entry.code.replace(/<\/script/gi, '<\\/script')
        html.source = String(html.source).replace(
          /<script[^>]* src="[^"]+"[^>]*><\/script>/,
          () => '<script type="module">' + code + '</script>',
        )
        delete bundle[entry.fileName]
      },
    },
  ],
})
