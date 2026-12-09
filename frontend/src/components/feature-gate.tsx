import type { ReactNode } from 'react';
import { isFeatureEnabled, type FeatureKey } from '@pos/shared/config';

/**
 * Shows children only when the feature is ON in pos.config.ts.
 *   <FeatureGate feature="discounts"><DiscountButton /></FeatureGate>
 * For a whole page: `if (!isFeatureEnabled('kitchenDisplay')) notFound();`
 */
export function FeatureGate({ feature, children, fallback = null }: { feature: FeatureKey; children: ReactNode; fallback?: ReactNode }) {
  return isFeatureEnabled(feature) ? children : fallback;
}
