<template>
  <div style="display:flex;flex-direction:column;gap:16px;">
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;">
      <div class="card card-p"><div style="font-size:1.5rem;font-weight:800;font-family:'JetBrains Mono',monospace;color:#2563eb;">{{ store.recepMeta.total }}</div><div style="font-size:.78rem;color:#6b7280;">{{ $t('reception.total') }}</div></div>
      <div class="card card-p"><div style="font-size:1.5rem;font-weight:800;font-family:'JetBrains Mono',monospace;color:#16a34a;">{{ completed }}</div><div style="font-size:.78rem;color:#6b7280;">{{ $t('reception.completed') }}</div></div>
      <div class="card card-p"><div style="font-size:1.5rem;font-weight:800;font-family:'JetBrains Mono',monospace;color:#ca8a04;">{{ pending }}</div><div style="font-size:.78rem;color:#6b7280;">{{ $t('reception.pending') }}</div></div>
    </div>
    <!-- Form -->
    <div class="card card-p">
      <h3 style="font-weight:700;margin:0 0 16px;"><PackagePlus size="1em" /> {{ $t('reception.formTitle') }}</h3>
      <div class="form-grid form-2col" style="max-width:700px;gap:12px;margin-bottom:14px;">
        <div><label class="lbl">{{ $t('reception.supplier') }} *</label><input v-model="form.supplier" class="inp" :placeholder="$t('reception.supplierPh')" list="sup-list"/><datalist id="sup-list"><option v-for="s in suppliers" :key="s" :value="s"/></datalist></div>
        <div><label class="lbl">{{ $t('reception.invoiceNumber') }}</label><input v-model="form.invoice_number" class="inp" placeholder="FAC-2024-XXXX"/></div>
      </div>
      <!-- Items -->
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;"><span style="font-weight:600;font-size:.9rem;">{{ $t('common.items') }}</span><button class="btn btn-outline btn-sm" @click="addItem">+ {{ $t('common.add') }}</button></div>
      <div v-for="(item,i) in form.items" :key="i" style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;padding:12px;background:#f9fafb;border-radius:9px;border:1px solid #f3f4f6;margin-bottom:8px;">
        <div style="flex:2;min-width:180px;"><label class="lbl">{{ $t('common.product') }} *</label><select v-model="item.productId" class="inp" @change="onProduct(item)"><option value="">— {{ $t('common.choose') }} —</option><option v-for="p in store.products" :key="p.id" :value="p.id">{{ p.name }} ({{ productUnitsOf(p).length>1 ? fmtStock(p) : $t('common.units', { n: p.stock }) }})</option></select></div>
        <!-- Unité reçue (carton, boîte…), seulement pour un produit à plusieurs conditionnements ; principale par défaut -->
        <div v-if="unitsFor(item).length>1" style="width:120px;"><label class="lbl">{{ $t('common.unit') }}</label><select v-model="item.unit" class="inp"><option v-for="u in unitsFor(item)" :key="u.unit" :value="u.is_main ? '' : u.unit">{{ $te('unitTypes', u.unit) }}</option></select></div>
        <div style="width:80px;"><label class="lbl">{{ $t('common.qtyShort') }} *</label><input v-model.number="item.quantity" type="number" min="1" class="inp"/></div>
        <div style="width:110px;"><label class="lbl">{{ $t('reception.purchasePrice', { currency: currentCurrency() }) }}</label><input v-model.number="item.price" type="number" min="0" step="any" class="inp"/></div>
        <!-- Prix de vente de l'unité principale : pré-rempli avec le prix actuel, appliqué au produit à la validation -->
        <div style="width:130px;"><label class="lbl">{{ $t('reception.salePrice', { unit: mainUnitName(item) }) }}</label><input v-model.number="item.sale_price" type="number" min="0" step="any" class="inp" :disabled="!item.productId"/></div>
        <div style="width:120px;"><label class="lbl">{{ $t('batches.number') }}</label><input v-model="item.batchNumber" class="inp"/></div>
        <div style="width:140px;"><label class="lbl">{{ $t('batches.expiryDate') }}</label><input v-model="item.expirationDate" type="date" class="inp"/></div>
        <button class="btn btn-icon" @click="form.items.splice(i,1)" style="border-color:#fecaca;"><X size="1em" /></button>
        <!-- Alertes de prix : achat changé, prix de vente modifié, vente à perte / marge -->
        <div v-if="infos[i]" style="flex-basis:100%;display:flex;flex-direction:column;gap:6px;font-size:.8rem;">
          <div v-if="infos[i].purchaseChanged" class="alert alert-yellow" style="padding:7px 10px;"><TriangleAlert size="1em" /> {{ $t('reception.purchaseChanged', { old: fmtMoney(infos[i].oldPurchase), new: fmtMoney(infos[i].newPurchase), unit: infos[i].unit, pct: infos[i].pct }) }}</div>
          <div v-if="infos[i].saleChanged" class="alert alert-blue" style="padding:7px 10px;"><Info size="1em" /> {{ $t('reception.saleWillChange', { old: fmtMoney(infos[i].oldSale), new: fmtMoney(infos[i].sale), unit: infos[i].unit }) }}</div>
          <div v-if="infos[i].loss" class="alert alert-red" style="padding:7px 10px;"><CircleX size="1em" /> {{ $t('reception.sellingAtLoss', { sale: fmtMoney(infos[i].sale), cost: fmtMoney(infos[i].newPurchase), unit: infos[i].unit }) }}</div>
          <div v-else-if="infos[i].margin != null" style="color:#6b7280;">{{ $t('reception.margin', { margin: fmtMoney(infos[i].margin), rate: infos[i].rate, unit: infos[i].unit }) }}</div>
        </div>
      </div>
      <div v-if="formTotal>0" style="padding:12px;background:#f0fdf4;border-radius:8px;display:flex;justify-content:space-between;font-size:.875rem;"><span>{{ $t('reception.estimatedTotal') }}</span><strong style="color:#16a34a;font-family:'JetBrains Mono',monospace;">{{ fmtMoney(formTotal) }}</strong></div>
      <div v-if="formErr" class="alert alert-red" style="margin-top:12px;"><CircleX size="1em" /> {{ formErr }}</div>
      <button class="btn btn-primary" style="margin-top:14px;" @click="save" :disabled="saving">{{ saving?$t('common.saving'):$t('reception.save') }}</button>
    </div>
    <!-- History -->
    <div class="card">
      <div style="padding:14px 18px;border-bottom:1px solid #f3f4f6;display:flex;align-items:center;justify-content:space-between;"><h3 style="font-weight:700;margin:0;font-size:.95rem;">{{ $t('reception.history') }}</h3><select v-model="filterStatus" class="inp" style="width:150px;" @change="page=1;fetchData()"><option value="">{{ $t('common.all') }}</option><option value="PENDING">{{ $t('reception.pending') }}</option><option value="COMPLETED">{{ $t('reception.completed') }}</option><option value="CANCELLED">{{ $t('reception.cancelled') }}</option></select></div>
      <div v-if="store.isBusy('recep')" class="loading-box"><div class="spinner"></div></div>
      <div v-else class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>{{ $t('common.date') }}</th><th>{{ $t('reception.supplier') }}</th><th>{{ $t('common.items') }}</th><th>{{ $t('common.total') }}</th><th>{{ $t('common.status') }}</th><th>{{ $t('common.actions') }}</th></tr></thead>
          <tbody>
            <tr v-for="r in store.receptions" :key="r.id">
              <td style="font-family:'JetBrains Mono',monospace;font-size:.8rem;color:#6b7280;">{{ store.fmt(r.reception_date) }}</td>
              <td style="font-weight:600;">{{ r.supplier }}</td>
              <td style="font-size:.8rem;color:#6b7280;">{{ $t('categories.productCount', { n: r.details?.length ?? 0 }) }}</td>
              <td style="font-family:'JetBrains Mono',monospace;font-weight:700;color:#16a34a;">{{ fmtMoney(r.total_amount) }}</td>
              <td><span class="badge" :class="r.status==='COMPLETED'?'badge-green':r.status==='PENDING'?'badge-yellow':'badge-red'">{{ $te('receptionStatus', r.status) }}</span></td>
              <td>
                <div style="display:flex;gap:5px;">
                  <template v-if="r.status==='PENDING'">
                    <button class="btn btn-primary btn-sm" @click="complete(r,'COMPLETED')"><CircleCheck size="1em" /> {{ $t('reception.validate') }}</button>
                    <button class="btn btn-outline btn-sm" @click="complete(r,'PARTIAL')">{{ $t('reception.partial') }}</button>
                    <button class="btn btn-danger btn-sm" @click="complete(r,'CANCELLED')"><X size="1em" /></button>
                  </template>
                  <!-- Bon de réception : imprimable à tout moment (sauf annulée) -->
                  <button v-if="r.status!=='CANCELLED'" class="btn btn-outline btn-sm" :title="$t('reception.receiptTitle')" @click="openReceipt(r)"><ClipboardList size="1em" /> {{ $t('reception.receiptShort') }}</button>
                  <span v-else style="font-size:.8rem;color:#6b7280;">—</span>
                </div>
              </td>
            </tr>
            <tr v-if="!store.receptions.length"><td colspan="6" style="text-align:center;padding:28px;color:#6b7280;">{{ $t('reception.none') }}</td></tr>
          </tbody>
        </table>
      </div>
      <Pager v-model:page="page" v-model:page-size="pageSize" :total="store.recepMeta.total" @change="fetchData"/>
    </div>
    <ReceptionReceipt :reception="receipt" @close="receipt=null" />
  </div>
</template>
<script setup>
import { PackagePlus, X, CircleX, CircleCheck, TriangleAlert, Info, ClipboardList } from 'lucide-vue-next'
import { ref, computed, onMounted } from 'vue'
import ReceptionReceipt from '../components/ReceptionReceipt.vue'
import Pager from '../components/Pager.vue'
import { usePageSize, pageOverflow } from '../utils/paging.js'
import { receptionApi } from '../services/api.js'
import { usePharmaStore } from '../stores/pharma.js'
import { useToastStore }  from '../stores/toast.js'
import { t, te, fmtNum } from '../i18n/index.js'
import { fmtMoney, currentCurrency, roundMoney } from '../utils/money.js'
import { fmtStock, productUnitsOf, mainUnitOf } from '../utils/units.js'
const store=usePharmaStore(); const toast=useToastStore()
const saving=ref(false); const formErr=ref(''); const filterStatus=ref('')
const suppliers=['CAMEC','Pharmagroupe Mauritanie','MedDist Nouakchott','SanofiDist','LABOREX']
const emptyItem = () => ({ productId:'',unit:'',quantity:1,price:0,sale_price:null,batchNumber:'',expirationDate:'' })
const form = ref({ supplier:'', invoice_number:'', items:[emptyItem()] })
const completed = computed(() => store.receptions.filter(r=>r.status==='COMPLETED').length)
const pending   = computed(() => store.receptions.filter(r=>r.status==='PENDING').length)
const formTotal = computed(() => form.value.items.reduce((s,i)=>s+(i.quantity||0)*(i.price||0),0))
function addItem() { form.value.items.push(emptyItem()) }
const productOf = item => store.products.find(p => p.id === item.productId)
const unitsFor = item => { const p = productOf(item); return p ? productUnitsOf(p) : [] }
const mainUnitName = item => { const p = productOf(item); return p ? te('unitTypes', mainUnitOf(p).unit) : '—' }
// New product on the line: received in its main unit, at its current sale price
function onProduct(item) { const p = productOf(item); item.unit = ''; item.sale_price = p ? Number(p.sale_price) : null }

/**
 * What the pharmacist should see about the prices of a line, all per main unit (the product's purchase and sale
 * prices are): the purchase price entered vs the current one, the sale price change, and the margin left.
 * The line price is per received unit: a carton of 10 boxes at 400 → 40 a box.
 */
function lineInfo(item) {
  const p = productOf(item)
  if (!p) return null
  const main = mainUnitOf(p)
  const recv = unitsFor(item).find(u => item.unit ? u.unit === item.unit : u.is_main) || main
  const unit = te('unitTypes', main.unit)
  const oldPurchase = Number(p.purchase_price) || 0
  const newPurchase = item.price > 0 ? roundMoney(item.price * main.base_quantity / recv.base_quantity) : null
  const oldSale = Number(p.sale_price) || 0
  const sale    = item.sale_price > 0 ? item.sale_price : oldSale
  const info = {
    unit, oldPurchase, newPurchase, oldSale, sale,
    purchaseChanged: newPurchase != null && oldPurchase > 0 && newPurchase !== oldPurchase,
    pct:             oldPurchase > 0 && newPurchase != null ? fmtPct((newPurchase - oldPurchase) / oldPurchase * 100, true) : '',
    saleChanged:     item.sale_price > 0 && item.sale_price !== oldSale,
    loss:            newPurchase != null && sale <= newPurchase,
    margin:          newPurchase != null ? roundMoney(sale - newPurchase) : null,
    rate:            newPurchase != null && sale > 0 ? fmtPct((sale - newPurchase) / sale * 100) : '',
  }
  return info.purchaseChanged || info.saleChanged || info.margin != null ? info : null
}
const fmtPct = (v, signed = false) => (signed && v > 0 ? '+' : '') + fmtNum(v, { maximumFractionDigits: 1 }) + ' %'
const infos = computed(() => form.value.items.map(lineInfo))
// Historique paginé par l'API ; une page devenue vide renvoie à la dernière page existante
const page = ref(1); const pageSize = usePageSize('receptions')
async function fetchData() {
  await store.fetchReceptions({ status:filterStatus.value||undefined, page:page.value, pageSize:pageSize.value })
  const last = pageOverflow(page.value, store.recepMeta); if (last) { page.value = last; return fetchData() }
}
async function save() {
  formErr.value=''
  if (!form.value.supplier.trim()) { formErr.value=t('reception.supplierRequired'); return }
  const items=form.value.items.filter(i=>i.productId&&i.quantity>0)
  if (!items.length) { formErr.value=t('reception.addOneProduct'); return }
  if (items.some(i=>i.batchNumber?.trim()&&!i.expirationDate)) { formErr.value=t('reception.expiryRequired'); return }
  saving.value=true
  // Unit left empty (single-unit product, or not changed) = main unit, chosen by the API
  // New sale price only sent when it differs from the current one (applied to the product on validation)
  const payload = { ...form.value, items: items.map(({ unit, sale_price, ...i }) => {
    const changed = sale_price > 0 && sale_price !== Number(productOf(i)?.sale_price)
    return { ...i, ...(unit && { unit }), ...(changed && { new_sale_price: sale_price }) }
  }) }
  try { await store.createReception(payload); toast.success(t('reception.saved')); form.value={supplier:'',invoice_number:'',items:[emptyItem()]}; fetchData() } catch(e) { formErr.value=e.message } finally { saving.value=false }
}
async function complete(r,status) {
  try {
    await store.completeReception(r.id,status)
    toast.success(status==='COMPLETED'?t('reception.stocksUpdated'):status==='CANCELLED'?t('reception.cancelledToast'):t('reception.partialSaved'))
    fetchData()
    if (status!=='CANCELLED') openReceipt(r) // le bon de réception s'ouvre après validation, prêt à imprimer
  } catch(e) { toast.error(e.message) }
}

// Bon de réception : la réception complète (lots, auteur) est rechargée, la liste n'a pas tout
const receipt = ref(null)
async function openReceipt(r) {
  try { const res = await receptionApi.get(r.id); receipt.value = res.data ?? res } catch(e) { toast.error(e.message) }
}
onMounted(async () => { await store.fetchProducts({pageSize:100}); fetchData() })
</script>
