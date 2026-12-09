import Image from 'next/image';
import { useLocale } from 'next-intl';
import { posConfig, restaurantName } from '@pos/shared/config';

/** Logo + restaurant name from pos.config.ts. No logo → first letter of the name. */
export function Brand() {
  const name = restaurantName(useLocale());
  const { logo } = posConfig.restaurant;
  return (
    <div className="flex items-center gap-2 text-xl font-extrabold">
      {logo ? (
        <Image src={logo} alt="" width={40} height={40} unoptimized className="size-10 rounded-xl object-contain" />
      ) : (
        <span className="grid size-10 place-items-center rounded-xl bg-warn text-ink">{name.charAt(0)}</span>
      )}
      {name}
    </div>
  );
}
