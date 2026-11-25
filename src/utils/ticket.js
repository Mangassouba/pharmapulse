import TICKET_CSS from '../assets/ticket.css?raw'
import { locale, isRtl } from '../i18n/index.js'

/**
 * Imprime uniquement un ticket (élément .ticket), dans une iframe isolée des styles de l'application,
 * au format 80 mm. Attend le logo de la pharmacie pour qu'il ne manque pas sur le papier.
 */
export function printTicket(el, title) {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;'
  document.body.appendChild(frame)
  const doc = frame.contentDocument
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  doc.open()
  doc.write(`<!doctype html><html lang="${locale.value}" dir="${isRtl() ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(title)}</title>
    <style>@page{size:80mm auto;margin:4mm}body{margin:0}${TICKET_CSS}.ticket{box-shadow:none}</style></head>
    <body>${el.outerHTML}</body></html>`)
  doc.close()
  frame.contentWindow.focus()
  const images = [...doc.images].map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r }))
  Promise.all(images).then(() => setTimeout(() => {
    frame.contentWindow.print()
    setTimeout(() => frame.remove(), 1000)
  }, 100))
}
