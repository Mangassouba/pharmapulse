// Pagination des tableaux (voir components/Pager.vue)
import { ref, computed, watch, unref } from 'vue'

const SIZES = [10, 20, 50, 100]

/**
 * Taille de page d'un tableau, retenue dans ce navigateur sous `pharma_page_size:<key>`.
 * Simple confort : sans stockage (navigation privée…), on garde la valeur par défaut.
 */
export function usePageSize(key, fallback = 20) {
  const storageKey = `pharma_page_size:${key}`
  let initial = fallback
  try { const n = Number(localStorage.getItem(storageKey)); if (SIZES.includes(n)) initial = n } catch { /* indisponible */ }
  const size = ref(initial)
  watch(size, n => { try { localStorage.setItem(storageKey, String(n)) } catch { /* indisponible */ } })
  return size
}

/**
 * Pagination côté navigateur d'une liste déjà chargée (lots qui expirent, feuille d'inventaire…).
 * `rows` : la page affichée. La page revient dans les bornes quand la liste rétrécit (filtre, recherche).
 */
export function usePaged(list, key, fallback = 20) {
  const page     = ref(1)
  const pageSize = usePageSize(key, fallback)
  const total    = computed(() => (unref(list) || []).length)
  const pages    = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))
  watch(pages, n => { if (page.value > n) page.value = n })
  const rows = computed(() => (unref(list) || []).slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
  return { page, pageSize, total, rows }
}

/**
 * Après un rechargement côté API : si la page demandée n'existe plus (dernière ligne supprimée, filtre),
 * renvoie la dernière page existante pour recharger, sinon null.
 */
export const pageOverflow = (page, meta) => (page > 1 && meta && page > Math.max(1, meta.totalPages) ? Math.max(1, meta.totalPages) : null)
