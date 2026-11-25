import { useAuthStore } from '../stores/auth.js'

/**
 * Bénéfice des ventes : réservé à l'administrateur et au gérant de la pharmacie.
 * Même règle que l'API (utils/profit.js), qui ne l'envoie pas aux autres rôles.
 */
export const canSeeProfit = () => ['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(useAuthStore().user?.role)
