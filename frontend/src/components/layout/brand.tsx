import Image from 'next/image';
import { useLocale } from 'next-intl';
import { posConfig, restaurantName } from '@pos/shared/config';

/** Logo + restaurant name from pos.config.ts. No logo → first letter of the name. Name hides on phones. */
export function Brand() {
  const name = restaurantName(useLocale());
  const { logo } = posConfig.restaurant;
  return (
    <div className="flex shrink-0 items-center gap-2 text-lg font-bold">
      {logo ? (
        <Image src={logo} alt={name} width={44} height={44} unoptimized className="size-11 rounded-lg object-contain" />
      ) : (
        <span className="grid size-10 place-items-center rounded-lg bg-warn text-ink">{name.charAt(0)}</span>
      )}
      <span className="hidden md:inline">{name}</span>
    </div>
  );
}
