<template>
  <div style="display:flex;flex-direction:column;gap:16px;">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <select v-model="filterStatus" class="inp" style="width:150px;" @change="fetchData"><option value="">{{ $t('common.allStatuses') }}</option><option v-for="s in ['ACTIVE','EXPIRED','DEPLETED']" :key="s" :value="s">{{ $t('batchStatus.' + s) }}</option></select>
        <select v-model="filterProd" class="inp" style="width:200px;" @change="fetchData"><option value="">{{ $t('common.allProducts') }}</option><option v-for="p in store.products" :key="p.id" :value="p.id">{{ p.name }}</option></select>
        <label style="display:flex;align-items:center;gap:6px;font-size:.85rem;font-weight:500;cursor:pointer;"><input type="checkbox" v-model="filterExpiring" @change="fetchData"/> {{ $t('batches.expiring30') }}</label>
      </div>
      <button class="btn btn-primary" @click="openAdd">+ {{ $t('batches.new') }}</button>
    </div>
    <div v-if="expiringCount>0" class="alert alert-yellow"><CalendarClock size="1em" /> <strong>{{ $t('batches.countLots', { n: expiringCount }) }}</strong> {{ $t('batches.expireSoon') }}</div>
    <div class="card">
      <div v-if="loading" class="loading-box"><div class="spinner"></div></div>
      <div v-else class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>{{ $t('batches.number') }}</th><th>{{ $t('common.product') }}</th><th>{{ $t('batches.initialQty') }}</th><th>{{ $t('batches.remainingQty') }}</th><th style="text-align:end;">{{ $t('batches.unitCost') }}</th><th style="text-align:end;">{{ $t('batches.stockValue') }}</th><th>{{ $t('batches.manufacturing') }}</th><th>{{ $t('batches.expiry') }}</th><th>{{ $t('common.status') }}</th></tr></thead>
          <tbody>
            <tr v-for="b in batches" :key="b.id" :style="isExpiringSoon(b)?'background:#fefce8':b.status==='EXPIRED'?'background:#fef2f2;opacity:.7':''">
              <td style="font-family:'JetBrains Mono',monospace;font-weight:700;">{{ b.number }}</td>
              <td style="font-weight:500;">{{ b.product?.name }}</td>
              <td style="font-family:'JetBrains Mono',monospace;color:#6b7280;">{{ fmtQty(b.product, b.initial_quantity) }}</td>
              <td style="font-family:'JetBrains Mono',monospace;font-weight:700;" :style="{color:b.quantity===0?'#dc2626':'#111827'}">{{ fmtQty(b.product, b.quantity) }}</td>
              <!-- Coût du lot, affiché par unité principale (boîte) ; il est stocké par unité de base (comprimé) -->
              <td style="text-align:end;font-family:'JetBrains Mono',monospace;white-space:nowrap;">
                <template v-if="b.unit_cost != null">{{ fmtMoney(mainCost(b)) }} <span style="font-family:inherit;font-size:.7rem;color:#6b7280;">{{ $t('batches.perUnit', { unit: $te('unitTypes', mainUnitOf(b.product).unit) }) }}</span></template>
                <span v-else style="color:#9ca3af;">—</span>
              </td>
              <td style="text-align:end;font-family:'JetBrains Mono',monospace;font-weight:700;white-space:nowrap;">{{ b.unit_cost != null ? fmtMoney(b.quantity * Number(b.unit_cost)) : '—' }}</td>
              <td style="font-family:'JetBrains Mono',monospace;font-size:.8rem;color:#6b7280;">{{ b.manufacturing_date?store.fmt(b.manufacturing_date):'—' }}</td>
              <td style="font-family:'JetBrains Mono',monospace;font-size:.8rem;" :style="{color:isExpiringSoon(b)||b.status==='EXPIRED'?'#dc2626':'#111827',fontWeight:isExpiringSoon(b)?700:400}">
                {{ store.fmt(b.expiration_date) }}
                <span v-if="isExpiringSoon(b)" style="margin-inline-start:4px;font-size:.68rem;background:#fef2f2;color:#dc2626;padding:1px 6px;border-radius:99px;font-weight:700;">{{ $t('common.daysShort', { n: daysLeft(b.expiration_date) }) }}</span>
              </td>
              <td><span class="badge" :class="b.status==='ACTIVE'?'badge-green':b.status==='EXPIRED'?'badge-red':'badge-gray'">{{ $te('batchStatus', b.status) }}</span></td>
            </tr>
            <tr v-if="!batches.length"><td colspan="9" style="text-align:center;padding:28px;color:#6b7280;">{{ $t('batches.none') }}</td></tr>
          </tbody>
        </table>
      </div>
      <div v-if="meta.totalPages>1" class="pagination">
        <button class="page-btn" @click="page--;fetchData()" :disabled="page===1">‹</button>
        <span style="font-size:.85rem;color:#6b7280;">{{ page }} / {{ meta.totalPages }}</span>
        <button class="page-btn" @click="page++;fetchData()" :disabled="page>=meta.totalPages">›</button>
      </div>
    </div>
    <Teleport to="body">
      <div v-if="showModal" class="modal-bg" @click.self="showModal=false">
        <div class="modal">
          <div class="modal-hd"><h3>{{ $t('batches.new') }}</h3><button class="btn btn-icon" @click="showModal=false"><X size="1em" /></button></div>
          <div class="modal-bd">
            <div class="form-grid form-2col" style="gap:12px;">
              <div><label class="lbl">{{ $t('common.product') }} *</label><select v-model="form.productId" class="inp"><option value="">— {{ $t('common.choose') }} —</option><option v-for="p in store.products" :key="p.id" :value="p.id">{{ p.name }}</option></select></div>
              <div><label class="lbl">{{ $t('batches.number') }} *</label><input v-model="form.number" class="inp" placeholder="LOT-2024-XXX"/></div>
              <div><label class="lbl">{{ $t('common.quantity') }} *</label><div style="display:flex;gap:6px;"><input v-model.number="form.quantity" type="number" min="0" class="inp"/><select v-if="formUnits.length>1" v-model="form.unit" class="inp" style="width:130px;"><option v-for="u in formUnits" :key="u.unit" :value="u.unit">{{ $te('unitTypes', u.unit) }}</option></select></div></div>
              <!-- Prix payé pour une unité choisie (boîte…), prérempli avec le prix d'achat du produit -->
              <div><label class="lbl">{{ $t('batches.unitCostIn', { currency: currentCurrency(), unit: form.unit ? $te('unitTypes', form.unit) : '—' }) }}</label><input v-model.number="form.price" type="number" min="0" class="inp"/></div>
              <div><label class="lbl">{{ $t('batches.expiryDate') }} *</label><input v-model="form.expiration_date" type="date" class="inp"/></div>
              <div><label class="lbl">{{ $t('batches.manufacturingDate') }}</label><input v-model="form.manufacturing_date" type="date" class="inp"/></div>
            </div>
            <div v-if="formErr" class="alert alert-red" style="margin-top:12px;"><CircleX size="1em" /> {{ formErr }}</div>
          </div>
          <div class="modal-ft"><button class="btn btn-outline" @click="showModal=false">{{ $t('common.cancel') }}</button><button class="btn btn-primary" @click="save" :disabled="saving">{{ saving?'...':$t('batches.create') }}</button></div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
<script setup>
import { CalendarClock, X, CircleX } from 'lucide-vue-next'
import { ref, computed, watch, onMounted } from 'vue'
import { usePharmaStore } from '../stores/pharma.js'
import { useToastStore }  from '../stores/toast.js'
import { batchApi } from '../services/api.js'
import { t } from '../i18n/index.js'
import { fmtQty, productUnitsOf, mainUnitOf } from '../utils/units.js'
import { fmtMoney, currentCurrency, roundMoney } from '../utils/money.js'
const store=usePharmaStore(); const toast=useToastStore()
const batches=ref([]); const meta=ref({totalPages:1}); const loading=ref(false)
const filterStatus=ref(''); const filterProd=ref(''); const filterExpiring=ref(false); const page=ref(1)
const showModal=ref(false); const saving=ref(false); const formErr=ref('')
const form=ref({productId:'',number:'',quantity:0,expiration_date:'',manufacturing_date:''})
const expiringCount=computed(()=>batches.value.filter(b=>isExpiringSoon(b)).length)
const daysLeft=d=>Math.max(0,Math.floor((new Date(d)-new Date())/86400000))
const isExpiringSoon=b=>b.status==='ACTIVE'&&daysLeft(b.expiration_date)<=30&&daysLeft(b.expiration_date)>0
async function fetchData(){
  loading.value=true
  try{const p={page:page.value,pageSize:20,status:filterStatus.value||undefined,productId:filterProd.value||undefined};if(filterExpiring.value)p.expiringSoon='true';const r=await batchApi.list(p);batches.value=r.data;meta.value=r.meta}catch(e){toast.error(e.message)}finally{loading.value=false}
}
function openAdd(){form.value={productId:'',number:'',quantity:0,unit:'',price:null,expiration_date:'',manufacturing_date:''};formErr.value='';showModal.value=true}
// Coût d'une unité principale (boîte) du lot, à partir du coût par unité de base
const mainCost = b => Number(b.unit_cost) * mainUnitOf(b.product).base_quantity
const unitSize = () => formUnits.value.find(u=>u.unit===form.value.unit)?.base_quantity ?? 1
// Prix d'achat du produit (par unité principale) converti dans l'unité choisie
function prefillPrice(){
  const p=formProduct.value
  form.value.price = p && Number(p.purchase_price)>0 ? roundMoney(Number(p.purchase_price)*unitSize()/mainUnitOf(p).base_quantity) : null
}
// Quantité saisie dans une unité du produit (boîte par défaut) ; le lot est compté en unités de base
const formProduct=computed(()=>store.products.find(p=>p.id===form.value.productId))
const formUnits=computed(()=>formProduct.value?productUnitsOf(formProduct.value):[])
watch(formProduct,p=>{form.value.unit=p?productUnitsOf(p).find(u=>u.is_main)?.unit:'';prefillPrice()})
watch(()=>form.value.unit,prefillPrice)
async function save(){
  formErr.value='';if(!form.value.productId){formErr.value=t('common.productRequired');return}if(!form.value.number){formErr.value=t('batches.numberRequired');return}if(!form.value.expiration_date){formErr.value=t('batches.expiryRequired');return}
  const { unit, price, ...fields } = form.value
  const quantity = fields.quantity * unitSize()
  // Le lot garde le coût d'une unité de base : prix de l'unité choisie / unités de base qu'elle contient
  const unit_cost = price > 0 ? price / unitSize() : undefined
  saving.value=true;try{await batchApi.create({...fields,quantity,initial_quantity:quantity,unit_cost,manufacturing_date:fields.manufacturing_date||undefined});toast.success(t('batches.created'));showModal.value=false;fetchData()}catch(e){formErr.value=e.message}finally{saving.value=false}
}
onMounted(async()=>{await store.fetchProducts({pageSize:100});fetchData()})
</script>
