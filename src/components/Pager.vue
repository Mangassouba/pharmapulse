<template>
  <!-- Pagination commune à tous les tableaux : « 21–40 sur 57 », pages, nombre de lignes par page -->
  <div v-if="total > 0" class="pagination pager">
    <span class="pager-range">{{ $t('common.range', { from, to, total }) }}</span>
    <div v-if="pages > 1" class="pager-nav">
      <button class="page-btn" @click="go(1)" :disabled="page <= 1" :aria-label="$t('common.firstPage')">«</button>
      <button class="page-btn" @click="go(page - 1)" :disabled="page <= 1" :aria-label="$t('common.prevPage')">‹</button>
      <span class="pager-count">{{ page }} / {{ pages }}</span>
      <button class="page-btn" @click="go(page + 1)" :disabled="page >= pages" :aria-label="$t('common.nextPage')">›</button>
      <button class="page-btn" @click="go(pages)" :disabled="page >= pages" :aria-label="$t('common.lastPage')">»</button>
    </div>
    <label v-if="total > sizes[0]" class="pager-size">{{ $t('common.perPage') }}
      <select class="inp" :value="pageSize" @change="resize(Number($event.target.value))">
        <option v-for="n in sizes" :key="n" :value="n">{{ n }}</option>
      </select>
    </label>
  </div>
</template>

<script setup>
import { computed } from 'vue'

/**
 * v-model:page et v-model:page-size ; `change` est émis après la mise à jour des deux, pour recharger.
 * Pagination côté API : @change="fetchData". Côté navigateur : usePaged() (utils/paging.js), sans @change.
 */
const props = defineProps({
  page:     { type: Number, required: true },
  pageSize: { type: Number, required: true },
  total:    { type: Number, default: 0 },
  sizes:    { type: Array, default: () => [10, 20, 50, 100] },
})
const emit = defineEmits(['update:page', 'update:pageSize', 'change'])

const pages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))
const from  = computed(() => (props.total ? (props.page - 1) * props.pageSize + 1 : 0))
const to    = computed(() => Math.min(props.page * props.pageSize, props.total))

function go(n) {
  const p = Math.min(Math.max(1, n), pages.value)
  if (p === props.page) return
  emit('update:page', p)
  emit('change')
}
// Nouvelle taille : retour à la page 1
function resize(n) {
  emit('update:pageSize', n)
  emit('update:page', 1)
  emit('change')
}
</script>

<style scoped>
.pager { justify-content: space-between; flex-wrap: wrap; }
.pager-range { font-size: .8rem; color: #6b7280; }
.pager-nav { display: flex; align-items: center; gap: 8px; }
.pager-count { font-size: .85rem; color: #6b7280; white-space: nowrap; }
.pager-size { display: flex; align-items: center; gap: 6px; font-size: .8rem; color: #6b7280; white-space: nowrap; }
.pager-size .inp { width: 75px; }
</style>
