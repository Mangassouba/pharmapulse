<template>
  <Teleport to="body">
    <div v-if="reception" class="modal-bg" @click.self="$emit('close')">
      <div class="modal" style="max-width:420px;">
        <div class="modal-hd">
          <h3><ClipboardList size="1em" /> {{ $t('reception.receiptTitle') }}</h3>
          <button class="btn btn-icon" @click="$emit('close')"><X size="1em" /></button>
        </div>
        <div class="modal-bd" style="background:#f3f4f6;display:flex;justify-content:center;">
          <div ref="ticket" class="ticket">
            <div class="t-center">
              <img v-if="logoUrl" :src="logoUrl" alt="" class="t-logo"/>
              <div class="t-shop">{{ pharmacy?.name || $t('receipt.pharmacy') }}</div>
              <div v-if="pharmacyLine" class="t-muted">{{ pharmacyLine }}</div>
              <div v-if="pharmacy?.phone" class="t-muted">{{ $t('receipt.phone') }} {{ pharmacy.phone }}</div>
            </div>
            <div class="t-sep"></div>
            <div class="t-center" style="font-weight:700;margin-bottom:4px;text-transform:uppercase;">{{ $t('reception.receiptTitle') }}</div>
            <div class="t-row"><span>{{ $t('reception.receiptNumber') }}</span><span class="t-mono">{{ number }}</span></div>
            <div class="t-row"><span>{{ $t('common.date') }}</span><span>{{ fmtDate(reception.reception_date) }}</span></div>
            <div class="t-row"><span>{{ $t('reception.supplier') }}</span><span>{{ reception.supplier }}</span></div>
            <div v-if="reception.invoice_number" class="t-row"><span>{{ $t('reception.supplierInvoice') }}</span><span class="t-mono">{{ reception.invoice_number }}</span></div>
            <div class="t-row"><span>{{ $t('common.status') }}</span><span>{{ $te('receptionStatus', reception.status) }}</span></div>
            <div v-if="reception.user?.name" class="t-row"><span>{{ $t('reception.receivedBy') }}</span><span>{{ reception.user.name }}</span></div>
            <div class="t-sep"></div>
            <table class="t-items">
              <thead><tr><th style="text-align:start;">{{ $t('receipt.item') }}</th><th></th><th style="text-align:end;">{{ $t('common.total') }}</th></tr></thead>
              <tbody>
                <template v-for="d in reception.details" :key="d.id">
                  <tr><td colspan="3" class="t-item-name">{{ d.product?.name || $t('common.product') }}</td></tr>
                  <tr>
                    <td class="t-muted">{{ money(d.price) }} × {{ Number(d.quantity) }}<template v-if="d.unit_type"> {{ $te('unitTypes', d.unit_type) }}</template></td>
                    <td></td>
                    <td style="text-align:end;" class="t-mono">{{ money(d.total ?? d.price * d.quantity) }}</td>
                  </tr>
                  <tr v-if="d.batch"><td colspan="3" class="t-muted">{{ $t('reception.receiptBatch', { number: d.batch.number, date: fmtDay(d.batch.expiration_date) }) }}</td></tr>
                </template>
              </tbody>
            </table>
            <div class="t-sep"></div>
            <div class="t-row"><span>{{ $t('reception.receiptLines') }}</span><span>{{ reception.details?.length ?? 0 }}</span></div>
            <div class="t-row t-total"><span>{{ $t('receipt.totalCaps') }}</span><span class="t-mono">{{ money(reception.total_amount) }}</span></div>
            <div class="t-sep"></div>
            <!-- Signatures : la pharmacie et le livreur confirment ce qui a été remis -->
            <div class="t-sign">
              <div><div class="t-sign-box"></div>{{ $t('reception.signReceiver') }}</div>
              <div><div class="t-sign-box"></div>{{ $t('reception.signSupplier') }}</div>
            </div>
            <div class="t-sep"></div>
            <div class="t-center t-muted">{{ $t('reception.receiptFooter') }}</div>
          </div>
        </div>
        <div class="modal-ft">
          <button class="btn btn-outline" @click="$emit('close')">{{ $t('common.close') }}</button>
          <button class="btn btn-primary" @click="print"><Printer size="1em" /> {{ $t('common.print') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ClipboardList, Printer, X } from 'lucide-vue-next'
import { ref, computed } from 'vue'
import { useAuthStore } from '../stores/auth.js'
import { pharmacyLogoUrl } from '../utils/logo.js'
import { t, fmtDateTime, fmtDate as fmtD } from '../i18n/index.js'
import { fmtMoney } from '../utils/money.js'
import { printTicket } from '../utils/ticket.js'
import '../assets/ticket.css'

// `reception` : une réception chargée avec ses lignes (produit, lot) et son auteur — GET /receptions/:id
const props = defineProps({ reception: { type: Object, default: null } })
defineEmits(['close'])

const auth     = useAuthStore()
const ticket   = ref(null)
const pharmacy = computed(() => auth.user?.pharmacy)
const logoUrl  = computed(() => pharmacyLogoUrl(pharmacy.value))
const pharmacyLine = computed(() => [pharmacy.value?.address, pharmacy.value?.city].filter(Boolean).join(', '))
// Numéro du bon : l'identifiant de la réception, sur 6 chiffres (comme CMD-000012 pour les commandes)
const number   = computed(() => `REC-${String(props.reception?.id ?? '').padStart(6, '0')}`)

const money   = v => fmtMoney(v, { fixed: true })
const fmtDate = d => fmtDateTime(d || new Date(), { dateStyle: 'short', timeStyle: 'short' })
const fmtDay  = d => (d ? fmtD(d, { dateStyle: 'short' }) : '—')

const print = () => printTicket(ticket.value, `${t('reception.receiptShort')} ${number.value}`)
</script>
