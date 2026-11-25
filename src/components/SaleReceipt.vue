<template>
  <Teleport to="body">
    <div v-if="sale" class="modal-bg" @click.self="$emit('close')">
      <div class="modal" style="max-width:420px;">
        <div class="modal-hd">
          <h3><Receipt size="1em" /> {{ title || $t('receipt.title') }}</h3>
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
            <div v-if="subtitle" class="t-center" style="font-weight:700;margin-bottom:4px;">{{ subtitle }}</div>
            <div class="t-row"><span>{{ $t('receipt.number') }}</span><span class="t-mono">{{ sale.invoice_number }}</span></div>
            <div v-if="sale.pickup_code" class="t-row"><span>{{ $t('receipt.pickupCode') }}</span><span class="t-mono">{{ sale.pickup_code }}</span></div>
            <div v-if="sale.order_date" class="t-row"><span>{{ $t('receipt.orderedOn') }}</span><span>{{ fmtDate(sale.order_date) }}</span></div>
            <div class="t-row"><span>{{ sale.order_date ? $t('receipt.pickedUpOn') : $t('common.date') }}</span><span>{{ fmtDate(sale.sale_date) }}</span></div>
            <div class="t-row"><span>{{ $t('common.customer') }}</span><span>{{ sale.customer || $t('receipt.walkIn') }}</span></div>
            <div v-if="sale.user?.name" class="t-row"><span>{{ $t('receipt.seller') }}</span><span>{{ sale.user.name }}</span></div>
            <div class="t-sep"></div>
            <table class="t-items">
              <thead><tr><th style="text-align:start;">{{ $t('receipt.item') }}</th><th>{{ $t('common.qtyShort') }}</th><th style="text-align:end;">{{ $t('common.total') }}</th></tr></thead>
              <tbody>
                <template v-for="d in sale.details" :key="d.id">
                  <tr><td colspan="3" class="t-item-name">{{ d.product?.name || $t('common.product') }}</td></tr>
                  <tr class="t-item-line">
                    <td class="t-muted">{{ money(d.price) }} × {{ Number(d.quantity) }}<template v-if="d.unit_type"> {{ $te('unitTypes', d.unit_type) }}</template></td>
                    <td></td>
                    <td style="text-align:end;" class="t-mono">{{ money(d.total ?? d.price * d.quantity) }}</td>
                  </tr>
                </template>
              </tbody>
            </table>
            <div class="t-sep"></div>
            <div class="t-row"><span>{{ $t('receipt.subtotal') }}</span><span class="t-mono">{{ money(subtotal) }}</span></div>
            <div v-if="Number(sale.discount) > 0" class="t-row"><span>{{ $t('receipt.discount') }}</span><span class="t-mono">−{{ money(sale.discount) }}</span></div>
            <div v-if="Number(sale.tax) > 0" class="t-row"><span>{{ $t('receipt.tax') }}</span><span class="t-mono">{{ money(sale.tax) }}</span></div>
            <div class="t-row t-total"><span>{{ $t('receipt.totalCaps') }}</span><span class="t-mono">{{ money(sale.total_amount) }}</span></div>
            <div v-if="sale.payment_method" class="t-row"><span>{{ $t('receipt.payment') }}</span><span>{{ $te('paymentMethods', sale.payment_method) }}</span></div>
            <div class="t-sep"></div>
            <div class="t-center t-muted">{{ $t('receipt.thanks') }}<br/>{{ $t('receipt.keep') }}</div>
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
import { Receipt, Printer, X } from 'lucide-vue-next'
import { ref, computed } from 'vue'
import { useAuthStore } from '../stores/auth.js'
import { pharmacyLogoUrl } from '../utils/logo.js'
import { t, fmtDateTime } from '../i18n/index.js'
import { fmtMoney } from '../utils/money.js'
import { printTicket } from '../utils/ticket.js'
import '../assets/ticket.css'

// `sale` : une vente, ou une commande en ligne ramenée au même format (voir CommandesEnLigne.vue)
const props = defineProps({
  sale:     { type: Object, default: null },
  title:    { type: String, default: '' }, // défaut : t('receipt.title')
  subtitle: { type: String, default: '' },
})
defineEmits(['close'])

const auth     = useAuthStore()
const ticket   = ref(null)
const pharmacy = computed(() => auth.user?.pharmacy)
const logoUrl  = computed(() => pharmacyLogoUrl(pharmacy.value))
const pharmacyLine = computed(() => [pharmacy.value?.address, pharmacy.value?.city].filter(Boolean).join(', '))
const subtotal = computed(() => (props.sale?.details || []).reduce((s, d) => s + Number(d.total ?? d.price * d.quantity), 0))

const money   = v => fmtMoney(v, { fixed: true })
const fmtDate = d => fmtDateTime(d || new Date(), { dateStyle: 'short', timeStyle: 'short' })

const print = () => printTicket(ticket.value, `${t('receipt.short')} ${props.sale.invoice_number}`)
</script>
