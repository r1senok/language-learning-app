import { readFileSync } from 'node:fs'
import { buildGlossary } from './src/services/catalogBackup'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { isPublishableKey } from './src/services/supabase'

export default defineConfig(({ mode }) => {
  const { VITE_SUPABASE_PUBLISHABLE_KEY: key } = loadEnv(mode, process.cwd(), 'VITE_SUPABASE_')
  if (key?.trim() && !isPublishableKey(key)) {
    throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY must contain a Supabase publishable key (sb_publishable_...).')
  }

  return {
    define: { __TAKKU_GLOSSARY__: JSON.stringify(buildGlossary(JSON.parse(
      readFileSync(new URL('./supabase/grammar/review/working-647.json', import.meta.url), 'utf8'),
    ))) },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: { groups: [{ name: 'react', test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/ }] },
        },
      },
    },
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
