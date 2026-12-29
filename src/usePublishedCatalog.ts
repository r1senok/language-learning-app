import { useCallback, useEffect, useState } from 'react'
import { loadPublishedCatalog } from './services/publishedCatalog'
import { readCatalogCache } from './services/catalogBackup'
import { catalogErrorReason } from './domain/catalogError'
import type { CatalogErrorReason } from './domain/catalogError'
import { legacyCatalogIds } from './domain/wordId'
import { createPublicCatalogClient } from './services/supabase'
import type { Word } from './types'

declare const __TAKKU_GLOSSARY__: Word[]
const url = import.meta.env.VITE_SUPABASE_URL
const cacheKey = 'takku-catalog-v1:' + (url ?? 'local')
const client = createPublicCatalogClient(url, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)

export type CatalogState = {
  status: 'loading' | 'ready' | 'offline'
  words: Word[]
  reason?: CatalogErrorReason
}

export function usePublishedCatalog() {
  const [catalog, setCatalog] = useState<CatalogState>(() => ({
    status: 'loading', words: readCatalogCache(() => localStorage.getItem(cacheKey), __TAKKU_GLOSSARY__),
  }))
  const [attempt, setAttempt] = useState(0)
  const reload = useCallback(() => {
    setCatalog(previous => ({ ...previous, status: 'loading' }))
    setAttempt(value => value + 1)
  }, [])

  useEffect(() => {
    const request = new AbortController()
    // The local dictionary is usable immediately, including while a slow server is reconnecting.
    const timer = window.setTimeout(() => {
      request.abort()
      setCatalog(previous => ({ ...previous, status: 'offline', reason: 'network' }))
    }, 18000)
    void client.then(supabase => loadPublishedCatalog(supabase, legacyCatalogIds, request.signal))
      .then(words => {
        if (request.signal.aborted) return
        setCatalog({ status: 'ready', words })
        try { localStorage.setItem(cacheKey, JSON.stringify(words)) } catch { /* Ephemeral storage. */ }
      })
      .catch((error: unknown) => {
        if (!request.signal.aborted) setCatalog(previous => ({
          ...previous, status: 'offline', reason: catalogErrorReason(error),
        }))
      }).finally(() => window.clearTimeout(timer))
    window.addEventListener('online', reload)
    return () => {
      window.clearTimeout(timer)
      request.abort()
      window.removeEventListener('online', reload)
    }
  }, [attempt, reload])

  useEffect(() => {
    if (catalog.status !== 'offline' || catalog.reason !== 'network') return
    const retry = () => { if (document.visibilityState === 'visible' && navigator.onLine) reload() }
    const timer = window.setTimeout(retry, 60000)
    document.addEventListener('visibilitychange', retry)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', retry)
    }
  }, [catalog.status, catalog.reason, reload])

  return { catalog, reload }
}
