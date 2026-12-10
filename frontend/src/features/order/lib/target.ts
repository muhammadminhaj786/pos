import { isFeatureEnabled } from '@pos/shared/config';
import type { OrderTarget } from '../types';

/** "5" → table 5, "takeaway" / "delivery" → that order type. Null if unknown or switched off in pos.config.ts. */
export function parseOrderTarget(param: string): OrderTarget | null {
  if (/^\d{1,3}$/.test(param) && Number(param) > 0) {
    return isFeatureEnabled('dineIn') ? { type: 'dine_in', tableNo: Number(param) } : null;
  }
  if (param === 'takeaway' && isFeatureEnabled('takeaway')) return { type: 'takeaway' };
  if (param === 'delivery' && isFeatureEnabled('delivery')) return { type: 'delivery' };
  return null;
}
